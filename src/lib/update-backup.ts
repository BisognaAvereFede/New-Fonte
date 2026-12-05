// Portable snapshot of the app's local data. Directory handles are kept in the
// Chromium profile but cannot be serialized or used to copy external folders.
type SnapshotEntry = { key: string; kind: "json" | "file" | "directory-handle"; value?: unknown; name?: string; type?: string; lastModified?: number; base64?: string }
export type UpdateBackup = { format: "fonte-update-backup"; schema: 1; createdAt: string; localStorage: Record<string, string>; database: SnapshotEntry[] }

function readDatabase(): Promise<Array<{ key: string; value: unknown }>> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("fonte", 1)
    request.onupgradeneeded = () => request.result.createObjectStore("kv")
    request.onerror = () => reject(request.error ?? new Error("Impossibile aprire i dati di Fonte."))
    request.onsuccess = () => {
      const db = request.result
      const tx = db.transaction("kv", "readonly")
      const store = tx.objectStore("kv")
      const keys = store.getAllKeys()
      const values = store.getAll()
      tx.oncomplete = () => {
        db.close()
        if (keys.result.some((key) => typeof key !== "string")) return reject(new Error("Chiave dati non supportata."))
        resolve(keys.result.map((key, index) => ({ key: key as string, value: values.result[index] })))
      }
      tx.onerror = () => { db.close(); reject(tx.error ?? new Error("Lettura dei dati non riuscita.")) }
      tx.onabort = () => { db.close(); reject(tx.error ?? new Error("Lettura dei dati interrotta.")) }
    }
  })
}

async function encodeFile(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  let binary = ""
  for (let i = 0; i < bytes.length; i += 32768) binary += String.fromCharCode(...bytes.subarray(i, i + 32768))
  return btoa(binary)
}

function assertPlain(value: unknown): void {
  if (value === null || typeof value === "string" || typeof value === "boolean") return
  if (typeof value === "number" && Number.isFinite(value)) return
  if (Array.isArray(value)) { value.forEach(assertPlain); return }
  if (typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
    Object.values(value as Record<string, unknown>).forEach(assertPlain)
    return
  }
  throw new Error("Il formato di un dato non è supportato dalla copia di sicurezza.")
}

export async function makeUpdateBackup(): Promise<UpdateBackup> {
  const local: Record<string, string> = Object.create(null)
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (key !== null) local[key] = localStorage.getItem(key) ?? ""
  }
  const entries = await readDatabase()
  const database: SnapshotEntry[] = []
  for (const { key, value } of entries) {
    if (key === "folder") {
      database.push({ key, kind: "directory-handle", name: (value as { name?: string } | null)?.name })
    } else if (value instanceof File) {
      database.push({ key, kind: "file", name: value.name, type: value.type, lastModified: value.lastModified, base64: await encodeFile(value) })
    } else {
      try { assertPlain(value) } catch (error) {
        const type = value === null ? "null" : Array.isArray(value) ? "array" : typeof value === "object" ? Object.prototype.toString.call(value) : typeof value
        throw new Error(`Formato non supportato nella voce locale "${key}" (${type}).`, { cause: error })
      }
      const encoded = JSON.stringify(value)
      if (encoded === undefined) throw new Error(`Non riesco a salvare la copia dei dati: ${key}.`)
      database.push({ key, kind: "json", value: JSON.parse(encoded) })
    }
  }
  return { format: "fonte-update-backup", schema: 1, createdAt: new Date().toISOString(), localStorage: local, database }
}

// Settings are reachable only after onboarding: a missing flag here indicates
// that persistent storage may not have been read correctly. Never treat an
// empty snapshot as a valid pre-update backup in that state.
export async function makeConfiguredBackup(): Promise<UpdateBackup> {
  const snapshot = await makeUpdateBackup()
  if (snapshot.localStorage["fonte-onboarding-complete"] !== "yes") throw new Error("La configurazione salvata non è leggibile: copia e aggiornamento interrotti.")
  return snapshot
}

export function validateUpdateBackup(input: unknown): UpdateBackup {
  if (!input || typeof input !== "object") throw new Error("Copia non valida.")
  const data = input as UpdateBackup
  if (data.format !== "fonte-update-backup" || data.schema !== 1 || typeof data.createdAt !== "string" || !data.localStorage || typeof data.localStorage !== "object" || Array.isArray(data.localStorage) || !Array.isArray(data.database)) throw new Error("Copia non valida.")
  if (Object.entries(data.localStorage).some(([, value]) => typeof value !== "string")) throw new Error("Profilo non valido.")
  const keys = new Set<string>()
  for (const entry of data.database) {
    if (!entry || typeof entry.key !== "string" || keys.has(entry.key)) throw new Error("Dati duplicati o non validi.")
    keys.add(entry.key)
    if (entry.kind === "directory-handle") { if (entry.key !== "folder") throw new Error("Cartella non valida."); continue }
    if (entry.key === "folder") throw new Error("Cartella non valida.")
    if (entry.kind === "json") assertPlain(entry.value)
    else if (entry.kind === "file") {
      if (typeof entry.name !== "string" || typeof entry.base64 !== "string" || typeof entry.type !== "string" || typeof entry.lastModified !== "number") throw new Error("File nella copia non valido.")
      atob(entry.base64)
    } else throw new Error("Formato non supportato.")
  }
  return data
}

export async function restoreUpdateBackup(data: UpdateBackup): Promise<void> {
  const values = data.database.flatMap((entry) => {
    if (entry.kind === "directory-handle") return []
    if (entry.kind === "json") return [{ key: entry.key, value: entry.value }]
    const raw = atob(entry.base64!)
    const bytes = Uint8Array.from(raw, (char) => char.charCodeAt(0))
    return [{ key: entry.key, value: new File([bytes], entry.name!, { type: entry.type, lastModified: entry.lastModified }) }]
  })
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.open("fonte", 1)
    req.onupgradeneeded = () => req.result.createObjectStore("kv")
    req.onerror = () => reject(req.error ?? new Error("Database non disponibile."))
    req.onsuccess = () => {
      const db = req.result
      const tx = db.transaction("kv", "readwrite")
      const store = tx.objectStore("kv")
      for (const item of values) store.put(item.value, item.key)
      tx.oncomplete = () => { db.close(); resolve() }
      tx.onerror = () => { db.close(); reject(tx.error ?? new Error("Ripristino non riuscito.")) }
      tx.onabort = () => { db.close(); reject(tx.error ?? new Error("Ripristino interrotto.")) }
    }
  })
  for (const [key, value] of Object.entries(data.localStorage)) localStorage.setItem(key, value)
}
