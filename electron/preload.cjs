const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('hyperosDesktop', {
  isDesktop: true,
  platform: process.platform,
  readConnectedAdbDevice: () => ipcRenderer.invoke('hyperos:read-adb-device'),
  checkFastbootDevice: () => ipcRenderer.invoke('hyperos:check-fastboot'),
  saveZipToDisk: (defaultName, bytes) =>
    ipcRenderer.invoke('hyperos:save-zip', {
      defaultName,
      bytes: Array.from(bytes),
    }),
  saveFilesToFolder: (files) =>
    ipcRenderer.invoke('hyperos:save-folder', { files }),
});
