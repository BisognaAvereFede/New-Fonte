const { app, BrowserWindow, shell, ipcMain } = require("electron")
const path = require("node:path")
const { autoUpdater } = require("electron-updater")

let updateState = { status: "idle", version: app.getVersion() }
function setUpdate(status, details = {}) {
  updateState = { version: app.getVersion(), status, ...details }
  for (const win of BrowserWindow.getAllWindows()) win.webContents.send("updates:state", updateState)
}
autoUpdater.autoDownload = true
autoUpdater.autoInstallOnAppQuit = true
autoUpdater.on("checking-for-update", () => setUpdate("checking"))
autoUpdater.on("update-available", (info) => setUpdate("downloading", { availableVersion: info.version, percent: 0 }))
autoUpdater.on("download-progress", (info) => setUpdate("downloading", { availableVersion: updateState.availableVersion, percent: Math.round(info.percent) }))
autoUpdater.on("update-not-available", () => setUpdate("current"))
autoUpdater.on("update-downloaded", (info) => setUpdate("ready", { availableVersion: info.version }))
autoUpdater.on("error", () => setUpdate("error"))
let checking = false
async function checkUpdates() {
  if (!app.isPackaged) return setUpdate("unavailable")
  if (checking || updateState.status === "downloading" || updateState.status === "ready") return
  checking = true
  try { await autoUpdater.checkForUpdates() } catch { setUpdate("error") } finally { checking = false }
}
ipcMain.handle("updates:state", () => updateState)
ipcMain.handle("updates:check", async () => { void checkUpdates(); return updateState })
ipcMain.handle("updates:install", () => { if (updateState.status === "ready") autoUpdater.quitAndInstall() })

function createWindow() {
  const win = new BrowserWindow({
    width: 1440, height: 900, minWidth: 900, minHeight: 650,
    title: "New Fonte",
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, preload: path.join(__dirname, "preload.cjs") },
  })
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://")) void shell.openExternal(url)
    return { action: "deny" }
  })
  win.webContents.on("will-navigate", (event) => event.preventDefault())
  void win.loadFile(path.join(__dirname, "../dist/index.html"))
}
app.whenReady().then(() => {
  createWindow()
  void checkUpdates()
  setInterval(() => { void checkUpdates() }, 6 * 60 * 60 * 1000).unref()
  app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow() })
})
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit() })
