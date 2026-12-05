const { contextBridge, ipcRenderer } = require("electron")
contextBridge.exposeInMainWorld("fonteFiles", {
  choose: () => ipcRenderer.invoke("monthly:choose"),
  restore: () => ipcRenderer.invoke("monthly:restore"),
  list: (area) => ipcRenderer.invoke("monthly:list", area),
  stat: (area, name) => ipcRenderer.invoke("monthly:stat", area, name),
  read: (area, name) => ipcRenderer.invoke("monthly:read", area, name),
  mkdirBackup: () => ipcRenderer.invoke("monthly:mkdir-backup"),
  write: (area, name, bytes, exclusive) => ipcRenderer.invoke("monthly:write", area, name, bytes, exclusive),
})
contextBridge.exposeInMainWorld("fonteNami", {
  status: () => ipcRenderer.invoke("nami:status"),
  install: () => ipcRenderer.invoke("nami:install"),
  cancel: () => ipcRenderer.invoke("nami:cancel"),
  chat: (question, context) => ipcRenderer.invoke("nami:chat", question, context),
  subscribe: (callback) => {
    const handler = (_event, state) => callback(state)
    ipcRenderer.on("nami:state", handler)
    return () => ipcRenderer.removeListener("nami:state", handler)
  },
})
if (process.platform === "win32") {
  document.addEventListener("DOMContentLoaded", () => {
    document.documentElement.classList.add("fonte-desktop")
    const sync = () => ipcRenderer.send("window:theme", document.documentElement.classList.contains("dark"))
    new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
    sync()
  }, { once: true })
}
contextBridge.exposeInMainWorld("fonteUpdates", {
  getState: () => ipcRenderer.invoke("updates:state"),
  check: () => ipcRenderer.invoke("updates:check"),
  install: (snapshot) => ipcRenderer.invoke("updates:install", snapshot),
  openBackups: () => ipcRenderer.invoke("backup:open-folder"),
  chooseBackup: () => ipcRenderer.invoke("backup:choose"),
  saveBeforeRestore: (snapshot) => ipcRenderer.invoke("backup:save-before-restore", snapshot),
  saveBackup: (snapshot) => ipcRenderer.invoke("backup:save-manual", snapshot),
  subscribe: (callback) => {
    const handler = (_event, state) => callback(state)
    ipcRenderer.on("updates:state", handler)
    return () => ipcRenderer.removeListener("updates:state", handler)
  },
})
