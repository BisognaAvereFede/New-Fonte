const { app, BrowserWindow, shell } = require("electron")
const path = require("node:path")

function createWindow() {
  const win = new BrowserWindow({
    width: 1440, height: 900, minWidth: 900, minHeight: 650,
    title: "New Fonte",
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  })
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://")) void shell.openExternal(url)
    return { action: "deny" }
  })
  win.webContents.on("will-navigate", (event, url) => {
    if (!url.startsWith("file://")) event.preventDefault()
  })
  void win.loadFile(path.join(__dirname, "../dist/index.html"))
}
app.whenReady().then(() => {
  createWindow()
  app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow() })
})
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit() })
