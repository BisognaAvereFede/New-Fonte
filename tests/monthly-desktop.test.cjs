const { test } = require("node:test")
const assert = require("node:assert/strict")
const fs = require("node:fs/promises")
const os = require("node:os")
const path = require("node:path")
const Module = require("node:module")
const { EventEmitter } = require("node:events")
const XLSX = require("xlsx")

test("desktop monthly files: select, save, backup, reopen and protect locked files", async (t) => {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "fonte-monthly-"))
  const folder = path.join(tmp, "mensili")
  const profile = path.join(tmp, "profile")
  await fs.mkdir(folder)
  await fs.mkdir(profile)
  t.after(() => fs.rm(tmp, { recursive: true, force: true }))
  const filename = "NOVEMBRE 2026.xlsx"
  const book = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([["CAMPO CLIENTE"], ["CLIENTE TEST", null, null, null, 100], ["TOTALE"]]), "Vaccaro")
  const originalBytes = XLSX.write(book, { type: "buffer", bookType: "xlsx" })
  await fs.writeFile(path.join(folder, filename), originalBytes)

  const handlers = new Map()
  const updater = new EventEmitter()
  const electron = {
    app: { isPackaged: false, getVersion: () => "test", getPath: () => profile, requestSingleInstanceLock: () => true, whenReady: () => new Promise(() => {}), on() {} },
    BrowserWindow: { getAllWindows: () => [], fromWebContents: () => ({}) },
    shell: {}, dialog: { showOpenDialog: async () => ({ canceled: false, filePaths: [folder] }) },
    ipcMain: { handle: (name, fn) => handlers.set(name, fn), on() {} },
  }
  const load = Module._load
  try {
    Module._load = function (request, ...rest) {
      if (request === "electron") return electron
      if (request === "electron-updater") return { autoUpdater: updater }
      return load.call(this, request, ...rest)
    }
    delete require.cache[require.resolve("../electron/main.cjs")]
    require("../electron/main.cjs")
  } finally { Module._load = load }
  const call = (name, ...args) => handlers.get(`monthly:${name}`)({}, ...args)
  global.window = { fonteFiles: {
    choose: () => call("choose"), restore: () => call("restore"), list: (...a) => call("list", ...a),
    stat: (...a) => call("stat", ...a), read: (...a) => call("read", ...a),
    mkdirBackup: () => call("mkdir-backup"), write: (...a) => call("write", ...a),
  } }
  t.after(() => { delete global.window })
  const { createServer } = await import("vite")
  const vite = await createServer({ server: { middlewareMode: true }, appType: "custom" })
  t.after(() => vite.close())
  const desktop = await vite.ssrLoadModule("/src/lib/desktop-files.ts")
  const orders = await vite.ssrLoadModule("/src/lib/ordini.ts")
  const dir = await desktop.chooseDesktopFolder()
  assert.equal(dir.name, "mensili")
  const handle = await dir.getFileHandle(filename)
  assert.deepEqual(await orders.previewOrder(handle, "Vaccaro", "CLIENTE TEST", 1, 50, false), { ref: "E2", before: 100, after: 150, newClientRef: null })
  await orders.writeOrder(dir, handle, "Vaccaro", "CLIENTE TEST", 1, 50, false)
  const updated = XLSX.read(await fs.readFile(path.join(folder, filename)), { type: "buffer" })
  assert.equal(updated.Sheets.Vaccaro.E2.v, 150)
  const backups = await fs.readdir(path.join(folder, "backup"))
  assert.equal(backups.length, 1)
  assert.deepEqual(await fs.readFile(path.join(folder, "backup", backups[0])), originalBytes)
  // Reload the main process module to discard its in-memory folder selection.
  try {
    Module._load = function (request, ...rest) {
      if (request === "electron") return electron
      if (request === "electron-updater") return { autoUpdater: updater }
      return load.call(this, request, ...rest)
    }
    delete require.cache[require.resolve("../electron/main.cjs")]
    require("../electron/main.cjs")
  } finally { Module._load = load }
  const restored = await desktop.restoreDesktopFolder()
  assert.equal((await orders.previewOrder(await restored.getFileHandle(filename), "Vaccaro", "CLIENTE TEST", 1, 1, false)).before, 150)
  await fs.writeFile(path.join(folder, "~$" + filename), "")
  await assert.rejects(() => orders.writeOrder(restored, handle, "Vaccaro", "CLIENTE TEST", 1, 10, false), /aperto in Excel/)
  assert.equal((await fs.readdir(path.join(folder, "backup"))).length, 1)
  await assert.rejects(() => call("read", "root", "../outside"))
})
