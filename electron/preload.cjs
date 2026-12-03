const { contextBridge, ipcRenderer } = require("electron")
contextBridge.exposeInMainWorld("fonteUpdates", {
  getState: () => ipcRenderer.invoke("updates:state"),
  check: () => ipcRenderer.invoke("updates:check"),
  install: () => ipcRenderer.invoke("updates:install"),
  subscribe: (callback) => {
    const handler = (_event, state) => callback(state)
    ipcRenderer.on("updates:state", handler)
    return () => ipcRenderer.removeListener("updates:state", handler)
  },
})
