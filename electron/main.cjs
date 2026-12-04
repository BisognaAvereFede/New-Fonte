const { app, BrowserWindow, shell, ipcMain, dialog } = require("electron")
const path = require("node:path")
const fs = require("node:fs/promises")
const { randomUUID } = require("node:crypto")
const { saveBackup } = require("./backup-store.cjs")
const { autoUpdater } = require("electron-updater")
const { createNami } = require("./nami.cjs")

// Keep the existing desktop profile when the product's display name changes.
if (app.isPackaged) app.setPath("userData", path.join(app.getPath("appData"), "fonte"))
const hasInstanceLock = app.requestSingleInstanceLock()
if (!hasInstanceLock) app.quit()
const nami = createNami({ emit: (state) => { for (const win of BrowserWindow.getAllWindows()) win.webContents.send("nami:state", state) } })
ipcMain.handle("nami:status", () => nami.status())
ipcMain.handle("nami:install", () => nami.install())
ipcMain.handle("nami:cancel", () => nami.cancel())
ipcMain.handle("nami:chat", (_event, question, context) => nami.chat(question, context))

let updateState = { status: "idle", version: app.getVersion() }
function setUpdate(status, details = {}) {
  updateState = { version: app.getVersion(), status, ...details }
  for (const win of BrowserWindow.getAllWindows()) win.webContents.send("updates:state", updateState)
}
autoUpdater.autoDownload = true
// Never install on an ordinary quit: installation must first make a verified backup.
autoUpdater.autoInstallOnAppQuit = false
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
const backupDir = () => path.join(app.getPath("appData"), "Fonte - copie di sicurezza")
// The renderer can only access the folder explicitly selected in the native dialog.
let monthlyFolder = null
const folderConfig = () => path.join(app.getPath("userData"), "monthly-folder.json")
async function restoreMonthlyFolder() {
  if (monthlyFolder) return monthlyFolder
  try {
    const saved = JSON.parse(await fs.readFile(folderConfig(), "utf8"))
    if (typeof saved.path !== "string") return null
    monthlyFolder = await fs.realpath(saved.path)
    if (!(await fs.stat(monthlyFolder)).isDirectory()) monthlyFolder = null
  } catch { monthlyFolder = null }
  return monthlyFolder
}
function safeName(name) {
  if (typeof name !== "string" || !name || name === "." || name === ".." || /[\\/\x00:]/.test(name)) throw new Error("Nome file non valido.")
  return name
}
async function monthlyPath(area, name, createDir = false) {
  const root = await restoreMonthlyFolder()
  if (!root || !["root", "backup"].includes(area)) throw new Error("Seleziona la cartella dei file mensili.")
  let dir = root
  if (area === "backup") {
    dir = path.join(root, "backup")
    if (createDir) await fs.mkdir(dir, { recursive: true })
    const resolved = await fs.realpath(dir)
    if (resolved !== dir) throw new Error("La cartella backup non può essere un collegamento.")
  }
  if (!name) return dir
  const target = path.join(dir, safeName(name))
  try { if ((await fs.lstat(target)).isSymbolicLink()) throw new Error("I collegamenti non sono supportati.") } catch (e) { if (e.code !== "ENOENT") throw e }
  return target
}
ipcMain.handle("monthly:choose", async (event) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  if (!win) throw new Error("Finestra non disponibile.")
  const result = await dialog.showOpenDialog(win, { title: "Scegli la cartella dei file mensili", properties: ["openDirectory", "createDirectory"] })
  if (result.canceled || !result.filePaths[0]) return null
  const selected = await fs.realpath(result.filePaths[0])
  await fs.mkdir(app.getPath("userData"), { recursive: true })
  await fs.writeFile(folderConfig(), JSON.stringify({ path: selected }), "utf8")
  monthlyFolder = selected
  return path.basename(selected)
})
ipcMain.handle("monthly:restore", async () => { const dir = await restoreMonthlyFolder(); return dir ? path.basename(dir) : null })
ipcMain.handle("monthly:list", async (_event, area) => {
  const dir = await monthlyPath(area)
  const entries = await fs.readdir(dir, { withFileTypes: true })
  return entries.filter(e => e.isFile()).map(e => e.name)
})
ipcMain.handle("monthly:stat", async (_event, area, name) => {
  const file = await monthlyPath(area, name)
  const stat = await fs.stat(file)
  if (!stat.isFile()) throw new Error("Il file non esiste.")
  return { size: stat.size, lastModified: stat.mtimeMs }
})
ipcMain.handle("monthly:read", async (_event, area, name) => {
  const file = await monthlyPath(area, name)
  return new Uint8Array(await fs.readFile(file))
})
ipcMain.handle("monthly:mkdir-backup", async () => { await monthlyPath("backup", null, true) })
ipcMain.handle("monthly:write", async (_event, area, name, data, exclusive) => {
  const target = await monthlyPath(area, name, area === "backup")
  if (!(data instanceof Uint8Array)) throw new Error("Dati file non validi.")
  if (exclusive) { await fs.writeFile(target, data, { flag: "wx" }); return }
  // Write beside the destination first; never truncate the original on a failed write.
  const temp = path.join(path.dirname(target), `.fonte-${randomUUID()}.tmp`)
  try { await fs.writeFile(temp, data, { flag: "wx" }); await fs.rename(temp, target) }
  finally { await fs.unlink(temp).catch(() => {}) }
})
ipcMain.handle("updates:install", async (_event, snapshot) => {
  if (updateState.status !== "ready") throw new Error("Nessun aggiornamento pronto.")
  await saveBackup(backupDir(), snapshot, "prima-aggiornamento")
  autoUpdater.quitAndInstall()
})
ipcMain.handle("backup:save-before-restore", async (_event, snapshot) => { await saveBackup(backupDir(), snapshot, "prima-ripristino") })
ipcMain.handle("backup:save-manual", async (_event, snapshot) => { await saveBackup(backupDir(), snapshot, "manuale") })
ipcMain.handle("backup:choose", async (event) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  if (!win) throw new Error("Finestra non disponibile.")
  const dir = backupDir()
  await fs.mkdir(dir, { recursive: true })
  const result = await dialog.showOpenDialog(win, { title: "Scegli una copia di Fonte", defaultPath: dir, properties: ["openFile"], filters: [{ name: "Copia Fonte", extensions: ["json"] }] })
  if (result.canceled || !result.filePaths[0]) return null
  const stat = await fs.stat(result.filePaths[0])
  if (stat.size > 256 * 1024 * 1024) throw new Error("Copia troppo grande.")
  return JSON.parse(await fs.readFile(result.filePaths[0], "utf8"))
})
ipcMain.handle("backup:open-folder", async () => {
  const dir = backupDir()
  await fs.mkdir(dir, { recursive: true })
  const error = await shell.openPath(dir)
  if (error) throw new Error(error)
})
ipcMain.on("window:theme", (event, dark) => {
  if (typeof dark !== "boolean") return
  const win = BrowserWindow.fromWebContents(event.sender)
  if (win && process.platform === "win32") win.setTitleBarOverlay({ color: "#00000000", symbolColor: dark ? "#ededed" : "#171717", height: 36 })
})

function createWindow() {
  const win = new BrowserWindow({
    width: 1440, height: 900, minWidth: 900, minHeight: 650,
    title: "Fonte",
    ...(process.platform === "win32" ? { titleBarStyle: "hidden", titleBarOverlay: { color: "#00000000", symbolColor: "#171717", height: 36 }, autoHideMenuBar: true } : {}),
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, preload: path.join(__dirname, "preload.cjs") },
  })
  if (process.platform === "win32") win.setMenu(null)
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://")) void shell.openExternal(url)
    return { action: "deny" }
  })
  win.webContents.on("will-navigate", (event) => event.preventDefault())
  void win.loadFile(path.join(__dirname, "../dist/index.html"))
}
if (hasInstanceLock) {
  app.on("second-instance", () => {
    const win = BrowserWindow.getAllWindows()[0]
    if (!win) return
    if (win.isMinimized()) win.restore()
    win.show()
    win.focus()
  })
  app.whenReady().then(() => {
    createWindow()
    void checkUpdates()
    setInterval(() => { void checkUpdates() }, 6 * 60 * 60 * 1000).unref()
    app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow() })
  })
}
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit() })
