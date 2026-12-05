const { test } = require("node:test")
const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const vm = require("node:vm")
const ts = require("typescript")

test("unsupported stored data identifies the failing key without exposing its contents", async () => {
  const source = fs.readFileSync(path.join(__dirname, "../src/lib/update-backup.ts"), "utf8")
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  const context = vm.createContext({ exports: {}, queueMicrotask, File: class File {}, localStorage: { length: 0 }, btoa: () => "" })
  vm.runInContext(`
    const stored = [{ client: 'CLIENTE RISERVATO', quantity: undefined }];
    globalThis.indexedDB = { open() {
      const request = {};
      queueMicrotask(() => {
        request.result = { close() {}, transaction() {
          const tx = { objectStore() { return { getAllKeys: () => ({ result: ['orders'] }), getAll: () => ({ result: [stored] }) } } };
          queueMicrotask(() => tx.oncomplete()); return tx;
        } };
        request.onsuccess();
      });
      return request;
    } };
  `, context)
  vm.runInContext(js, context)
  await assert.rejects(() => context.exports.makeUpdateBackup(), error => {
    assert.match(error.message, /voce locale "orders"/)
    assert.doesNotMatch(error.message, /CLIENTE RISERVATO/)
    return true
  })
})

test("backup errors distinguish read, permission and disk failures", () => {
  const source = fs.readFileSync(path.join(__dirname, "../src/lib/backup-error.ts"), "utf8")
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  const context = vm.createContext({ exports: {} })
  vm.runInContext(js, context)
  const describe = context.exports.backupProblem
  assert.match(describe("ENOSPC", "salvataggio"), /Spazio insufficiente/)
  assert.match(describe("EACCES", "salvataggio"), /Permesso negato/)
  assert.match(describe("UnknownError: Internal error.", "lettura"), /altra istanza/)
  assert.match(describe("database inaccessibile", "lettura"), /leggere i dati/)
  assert.match(describe("disco inaccessibile", "salvataggio"), /scrivere o verificare/)
})

test("an empty profile cannot be accepted as a pre-update backup", async () => {
  const source = fs.readFileSync(path.join(__dirname, "../src/lib/update-backup.ts"), "utf8")
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  const context = vm.createContext({ exports: {}, queueMicrotask, File: class File {}, localStorage: { length: 0 }, btoa: () => "" })
  vm.runInContext(`globalThis.indexedDB = { open() { const request = {}; queueMicrotask(() => { request.result = { close() {}, transaction() { const tx = { objectStore() { return { getAllKeys: () => ({result: []}), getAll: () => ({result: []}) } } }; queueMicrotask(() => tx.oncomplete()); return tx } }; request.onsuccess() }); return request } };`, context)
  vm.runInContext(js, context)
  await assert.rejects(() => context.exports.makeConfiguredBackup(), /configurazione salvata non è leggibile/)
  assert.equal((await context.exports.makeUpdateBackup()).database.length, 0)
})
