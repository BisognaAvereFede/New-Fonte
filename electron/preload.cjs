const { contextBridge, ipcRenderer } = require("electron")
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
  install: () => ipcRenderer.invoke("updates:install"),
  subscribe: (callback) => {
    const handler = (_event, state) => callback(state)
    ipcRenderer.on("updates:state", handler)
    return () => ipcRenderer.removeListener("updates:state", handler)
  },
})
