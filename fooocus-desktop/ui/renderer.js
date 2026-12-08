'use strict';

const folderPath = document.getElementById('folder-path');
const browse = document.getElementById('browse-btn');
const launch = document.getElementById('launch-btn');
const launchLabel = document.getElementById('launch-label');
const statusLine = document.getElementById('status-line');
const statusText = document.getElementById('status-text');
const logWrap = document.getElementById('log-wrap');
const logOutput = document.getElementById('log-output');

function setStatus(kind, message) {
  statusLine.className = 'status-line ' + (kind || '');
  statusText.textContent = message;
}

function appendLog(text) {
  logWrap.hidden = false;
  logOutput.textContent += text;
  if (logOutput.textContent.length > 20000) logOutput.textContent = logOutput.textContent.slice(-20000);
  logOutput.scrollTop = logOutput.scrollHeight;
}

async function initialize() {
  const config = await window.fooocusDesktop.getConfig();
  folderPath.textContent = config.fooocusPath;
  if (config.log) appendLog(config.log);
  setStatus('info', 'Ready. Your Fooocus files and models stay on this PC.');
}

browse.addEventListener('click', async () => {
  browse.disabled = true;
  try {
    const result = await window.fooocusDesktop.chooseFolder();
    if (result.canceled) return;
    if (!result.ok) return setStatus('error', result.message);
    folderPath.textContent = result.fooocusPath;
    setStatus('success', 'Fooocus installation selected.');
  } catch (error) {
    setStatus('error', error.message);
  } finally {
    browse.disabled = false;
  }
});

launch.addEventListener('click', async () => {
  launch.disabled = true;
  launchLabel.textContent = 'Starting Fooocus…';
  try {
    await window.fooocusDesktop.launch();
  } catch (error) {
    setStatus('error', error.message);
  } finally {
    launch.disabled = false;
    launchLabel.textContent = 'Launch Fooocus';
  }
});

document.getElementById('copy-log').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(logOutput.textContent);
    document.getElementById('copy-log').textContent = 'Copied';
  } catch {}
});

document.getElementById('open-folder').addEventListener('click', () => window.fooocusDesktop.openFolder());
document.getElementById('stop-btn').addEventListener('click', async () => {
  await window.fooocusDesktop.stop();
});

window.fooocusDesktop.onStatus((data) => setStatus(data.kind, data.message));
window.fooocusDesktop.onLog(appendLog);
initialize().catch((error) => setStatus('error', error.message));
