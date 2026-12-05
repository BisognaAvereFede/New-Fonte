const fs = require("node:fs/promises")
const path = require("node:path")
const crypto = require("node:crypto")

async function saveBackup(backupDir, snapshot, prefix) {
  if (!snapshot || snapshot.format !== "fonte-update-backup" || snapshot.schema !== 1 || !Array.isArray(snapshot.database) || !snapshot.localStorage || typeof snapshot.localStorage !== "object") throw new Error("Copia di sicurezza non valida.")
  await fs.mkdir(backupDir, { recursive: true })
  const name = `${prefix}-${new Date().toISOString().replace(/[:.]/g, "-")}-${crypto.randomUUID()}.json`
  const file = path.join(backupDir, name)
  const bytes = Buffer.from(JSON.stringify(snapshot), "utf8")
  const handle = await fs.open(file, "wx", 0o600)
  try { await handle.writeFile(bytes); await handle.sync() } finally { await handle.close() }
  const saved = await fs.readFile(file)
  if (!saved.equals(bytes)) throw new Error("Verifica della copia di sicurezza non riuscita.")
  return file
}
module.exports = { saveBackup }
