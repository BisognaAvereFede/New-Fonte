const { test } = require("node:test")
const assert = require("node:assert/strict")
const fs = require("node:fs/promises")
const os = require("node:os")
const path = require("node:path")
const Module = require("node:module")
const { EventEmitter } = require("node:events")

test("an update can start only after a verified backup", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "fonte-update-test-"))
  let appData = dir, installs = 0
  const updater = new EventEmitter()
  updater.quitAndInstall = () => { installs++ }
  const handlers = new Map()
  const electron = {
    app: { isPackaged: true, getVersion: () => "1.0.0", getPath: () => appData, setPath: () => {}, requestSingleInstanceLock: () => true, whenReady: () => new Promise(() => {}), on: () => {} },
    BrowserWindow: { getAllWindows: () => [], fromWebContents: () => null },
    shell: {}, dialog: {}, ipcMain: { handle: (name, fn) => handlers.set(name, fn), on: () => {} },
  }
  const original = Module._load
  try {
    Module._load = function (request, ...rest) {
      if (request === "electron") return electron
      if (request === "electron-updater") return { autoUpdater: updater }
      return original.call(this, request, ...rest)
    }
    require("../electron/main.cjs")
  } finally { Module._load = original }
  assert.equal(updater.autoInstallOnAppQuit, false)
  const install = handlers.get("updates:install")
  const snapshot = { format: "fonte-update-backup", schema: 1, localStorage: { onboarding: "yes" }, database: [{ key: "orders", kind: "json", value: [{ id: 1 }] }] }
  await assert.rejects(() => install({}, snapshot))
  updater.emit("update-downloaded", { version: "2.0.0" })
  await assert.rejects(() => install({}, { invalid: true }))
  assert.equal(installs, 0)
  const blocked = path.join(dir, "not-a-directory")
  await fs.writeFile(blocked, "test")
  appData = blocked
  await assert.rejects(() => install({}, snapshot))
  assert.equal(installs, 0)
  appData = dir
  await install({}, snapshot)
  assert.equal(installs, 1)
  const backups = path.join(dir, "Fonte - copie di sicurezza")
  const entries = await fs.readdir(backups)
  assert.equal(entries.length, 1)
  assert.deepEqual(JSON.parse(await fs.readFile(path.join(backups, entries[0]), "utf8")), snapshot)
})
