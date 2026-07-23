const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('desktop', {
  setMiniMode: (enabled) => ipcRenderer.send('window:set-mini-mode', Boolean(enabled)),
})
