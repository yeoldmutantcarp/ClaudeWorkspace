'use strict';

const { app, BrowserWindow, dialog, ipcMain, shell } = require('electron');
const { spawn, execFile } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const http = require('node:http');

const APP_URL = 'http://127.0.0.1:7865/';
const iconFile = () => app.isPackaged
  ? path.join(process.resourcesPath, 'fooocus.ico')
  : path.join(__dirname, 'assets', 'fooocus.ico');
const pngFile = () => app.isPackaged
  ? path.join(process.resourcesPath, 'fooocus-icon.png')
  : path.join(__dirname, 'assets', 'fooocus-icon.png');

const DEFAULT_FOOOCUS = path.join(
  os.homedir(), 'Downloads', 'Fooocus_win64_2-5-0', 'Fooocus_win64_2-5-0'
);

let win = null;
let child = null;
let launchedByApp = false;
let quitting = false;
let config = { fooocusPath: DEFAULT_FOOOCUS };
let logs = '';

app.setAppUserModelId('com.fooocus.desktop');

function configPath() {
  return path.join(app.getPath('userData'), 'config.json');
}

function loadConfig() {
  try {
    const saved = JSON.parse(fs.readFileSync(configPath(), 'utf8'));
    if (saved && typeof saved.fooocusPath === 'string') config.fooocusPath = saved.fooocusPath;
  } catch {}
}

function saveConfig() {
  try {
    fs.mkdirSync(path.dirname(configPath()), { recursive: true });
    fs.writeFileSync(configPath(), JSON.stringify(config, null, 2), 'utf8');
  } catch (error) {
    status('warning', 'Could not save settings: ' + error.message);
  }
}

function validateFolder(folder) {
  if (!folder || !fs.existsSync(folder)) {
    return { ok: false, message: 'Folder not found. Browse to your extracted Fooocus folder.' };
  }
  const python = path.join(folder, 'python_embeded', 'python.exe');
  const entry = path.join(folder, 'Fooocus', 'entry_with_update.py');
  if (!fs.existsSync(python) || !fs.existsSync(entry)) {
    return {
      ok: false,
      message: 'Select the Fooocus folder containing both python_embeded and Fooocus subfolders.'
    };
  }
  return { ok: true, python };
}

function status(kind, message) {
  if (win && !win.isDestroyed()) win.webContents.send('app-status', { kind, message });
}

function log(text) {
  logs = (logs + text).slice(-20000);
  if (win && !win.isDestroyed()) win.webContents.send('app-log', text);
}

function isReady() {
  return new Promise((resolve) => {
    const req = http.get(APP_URL, (res) => {
      res.resume();
      resolve(res.statusCode >= 200 && res.statusCode < 500);
    });
    req.setTimeout(1200, () => { req.destroy(); resolve(false); });
    req.on('error', () => resolve(false));
  });
}

function openWorkspace() {
  if (!win || win.isDestroyed()) return;
  win.setTitle('Fooocus Desktop');
  win.loadURL(APP_URL);
  win.webContents.once('did-finish-load', async () => {
    try {
      const png = fs.readFileSync(pngFile()).toString('base64');
      const dataUrl = 'data:image/png;base64,' + png;
      await win.webContents.executeJavaScript(
        'document.title = "Fooocus Desktop";' +
        'let i=document.querySelector(\'link[rel~="icon"]\');' +
        'if(!i){i=document.createElement("link");i.rel="icon";document.head.appendChild(i);}' +
        'i.href=' + JSON.stringify(dataUrl) + ';'
      );
    } catch {}
  });
}

function stopProcess() {
  if (!launchedByApp || !child || child.killed) return;
  const pid = child.pid;
  if (process.platform === 'win32' && pid) {
    execFile('taskkill', ['/pid', String(pid), '/T', '/F'], { windowsHide: true }, () => {});
  } else {
    try { child.kill('SIGTERM'); } catch {}
  }
  child = null;
  launchedByApp = false;
}

async function waitUntilReady(proc, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await isReady()) return true;
    if (!proc || proc.exitCode !== null) return false;
    await new Promise((resolve) => setTimeout(resolve, 850));
  }
  return false;
}

async function launchFooocus() {
  if (await isReady()) {
    status('success', 'Fooocus is already running. Opening your workspace…');
    openWorkspace();
    return { ok: true };
  }

  const check = validateFolder(config.fooocusPath);
  if (!check.ok) {
    status('error', check.message);
    return check;
  }

  logs = '';
  status('working', 'Starting Fooocus with AMD DirectML. Initial startup may take several minutes…');
  log('Starting Fooocus with AMD DirectML…\nFolder: ' + config.fooocusPath + '\n\n');

  try {
    child = spawn(
      check.python,
      ['-s', path.join('Fooocus', 'entry_with_update.py'), '--directml'],
      { cwd: config.fooocusPath, windowsHide: true, shell: false, stdio: ['ignore', 'pipe', 'pipe'] }
    );
  } catch (error) {
    status('error', 'Could not start Fooocus: ' + error.message);
    return { ok: false, message: error.message };
  }

  launchedByApp = true;
  const proc = child;
  proc.stdout.on('data', (chunk) => log(chunk.toString()));
  proc.stderr.on('data', (chunk) => log(chunk.toString()));
  proc.on('error', (error) => {
    log('\nLaunch error: ' + error.message + '\n');
    status('error', 'Fooocus could not start: ' + error.message);
  });
  proc.on('exit', (code) => {
    log('\nFooocus exited with code ' + code + '.\n');
    if (!quitting && win && !win.isDestroyed() && win.webContents.getURL().startsWith('file:')) {
      status('error', 'Fooocus stopped before its interface became ready. Check the startup log.');
    }
    child = null;
    launchedByApp = false;
  });

  const ready = await waitUntilReady(proc, 10 * 60 * 1000);
  if (ready) {
    status('success', 'Fooocus is ready. Opening the desktop workspace…');
    openWorkspace();
    return { ok: true };
  }

  status('error', 'Fooocus did not become ready. Check the startup log.');
  return { ok: false, message: 'Fooocus did not become ready.' };
}

function createWindow() {
  win = new BrowserWindow({
    width: 1160,
    height: 820,
    minWidth: 900,
    minHeight: 650,
    show: false,
    backgroundColor: '#080c1b',
    title: 'Fooocus Desktop',
    icon: iconFile(),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  if (process.platform === 'win32' && typeof win.setAppDetails === 'function') {
    win.setAppDetails({
      appId: 'com.fooocus.desktop',
      appIconPath: iconFile(),
      appIconIndex: 0
    });
  }

  win.loadFile(path.join(__dirname, 'ui', 'index.html'));
  win.once('ready-to-show', () => win.show());
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.on('closed', () => { win = null; });
}

ipcMain.handle('get-config', () => ({ fooocusPath: config.fooocusPath, log: logs }));
ipcMain.handle('choose-folder', async () => {
  const result = await dialog.showOpenDialog(win, {
    title: 'Choose extracted Fooocus folder',
    properties: ['openDirectory']
  });
  if (result.canceled || !result.filePaths[0]) return { canceled: true };
  const folder = result.filePaths[0];
  const check = validateFolder(folder);
  if (!check.ok) return check;
  config.fooocusPath = folder;
  saveConfig();
  return { ok: true, fooocusPath: folder };
});
ipcMain.handle('launch-fooocus', launchFooocus);
ipcMain.handle('stop-fooocus', () => {
  stopProcess();
  status('info', 'Fooocus process stopped.');
  return { ok: true };
});
ipcMain.handle('open-fooocus-folder', () => shell.openPath(config.fooocusPath));

app.whenReady().then(() => {
  loadConfig();
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('before-quit', () => {
  quitting = true;
  stopProcess();
});
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
