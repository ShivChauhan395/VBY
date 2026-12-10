const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  isDev: process.env.NODE_ENV === 'development',
  platform: process.platform,
  saveAutoBackup: (data) => ipcRenderer.invoke('backup:save-snapshot', data)
});
