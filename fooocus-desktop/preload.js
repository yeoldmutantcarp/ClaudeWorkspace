'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('fooocusDesktop', {
  getConfig: () => ipcRenderer.invoke('get-config'),
  chooseFolder: () => ipcRenderer.invoke('choose-folder'),
  launch: () => ipcRenderer.invoke('launch-fooocus'),
  stop: () => ipcRenderer.invoke('stop-fooocus'),
  openFolder: () => ipcRenderer.invoke('open-fooocus-folder'),
  onStatus: (callback) => ipcRenderer.on('app-status', (_event, data) => callback(data)),
  onLog: (callback) => ipcRenderer.on('app-log', (_event, text) => callback(text))
});
