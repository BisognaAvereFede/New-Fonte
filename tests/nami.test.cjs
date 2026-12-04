const { test } = require("node:test")
const assert = require("node:assert/strict")
const { createNami, MODEL } = require("../electron/nami.cjs")

test("download e chat usano il modello locale e verificano l'installazione", async () => {
  const original = global.fetch
  let present = false, chats = 0
  const events = []
  global.fetch = async (url, options = {}) => {
    assert.ok(url.startsWith("http://127.0.0.1:11434/"))
    if (url.endsWith("/api/tags")) return Response.json({ models: present ? [{ name: MODEL }] : [] })
    if (url.endsWith("/api/pull")) {
      assert.equal(JSON.parse(options.body).model, MODEL)
      present = true
      return new Response('{"status":"downloading","total":100,"completed":40}\n{"status":"success"}\n')
    }
    if (url.endsWith("/api/chat")) {
      const body = JSON.parse(options.body)
      assert.equal(body.model, MODEL); assert.equal(body.stream, false)
      assert.match(body.messages[1].content, /Cliente sintetico/)
      chats++
      return Response.json({ message: { content: "Risposta locale" } })
    }
    throw new Error("Unexpected request")
  }
  try {
    const nami = createNami({ emit: (state) => events.push(state) })
    assert.equal((await nami.status()).status, "missing")
    assert.equal((await nami.install()).status, "ready")
    assert.ok(events.some((state) => state.status === "downloading" && state.progress === 40))
    assert.equal(await nami.chat("Come va?", "Cliente sintetico"), "Risposta locale")
    await assert.rejects(() => nami.chat("", ""))
    assert.equal(chats, 1)
  } finally { global.fetch = original }
})

test("download interrotto o Ollama non disponibile non risultano installati", async () => {
  const original = global.fetch
  try {
    global.fetch = async (url) => url.endsWith("/api/pull") ? new Response('{"status":"downloading"}\n') : Response.json({ models: [] })
    const nami = createNami()
    assert.equal((await nami.install()).status, "error")
    global.fetch = async () => { throw new Error("offline") }
    assert.equal((await nami.status()).status, "offline")
    await assert.rejects(() => nami.chat("Ciao", "nessun dato"))
  } finally { global.fetch = original }
})
