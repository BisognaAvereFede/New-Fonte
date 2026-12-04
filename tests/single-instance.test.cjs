const { test } = require("node:test")
const assert = require("node:assert/strict")
const Module = require("node:module")
const { EventEmitter } = require("node:events")

test("second instance exits without opening the data store", () => {
  let quit = 0, ready = 0
  const app = { isPackaged: false, getVersion: () => "test", requestSingleInstanceLock: () => false, quit: () => { quit++ }, whenReady: () => { ready++; return Promise.resolve() }, on: () => {} }
  const electron = { app, BrowserWindow: { getAllWindows: () => [] }, ipcMain: { handle: () => {}, on: () => {} }, shell: {}, dialog: {} }
  const original = Module._load
  try {
    Module._load = function (request, ...rest) {
      if (request === "electron") return electron
      if (request === "electron-updater") return { autoUpdater: new EventEmitter() }
      return original.call(this, request, ...rest)
    }
    require("../electron/main.cjs")
  } finally { Module._load = original }
  assert.equal(quit, 1)
  assert.equal(ready, 0)
})
