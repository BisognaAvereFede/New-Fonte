// Note libere per cliente (idea 17): IndexedDB "fonte", store "kv", chiave "notes" = { "venditore|NOME": testo }.
// Stesso database di lib/storage.ts (la sua funzione idb non è esportata, qui c'è una copia minima).
import { favKey } from "./storage"

type Notes = Record<string, string>

function kv<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest | void): Promise<T | undefined> {
  return new Promise((ok, ko) => {
    const req = indexedDB.open("fonte", 1)
    req.onupgradeneeded = () => req.result.createObjectStore("kv")
    req.onerror = () => ko(req.error)
    req.onsuccess = () => {
      const db = req.result
      const tx = db.transaction("kv", mode)
      const r = fn(tx.objectStore("kv"))
      tx.oncomplete = () => { const result = r ? (r.result as T) : undefined; db.close(); ok(result) }
      tx.onerror = () => { db.close(); ko(tx.error) }
      tx.onabort = () => { db.close(); ko(tx.error ?? new Error("Operazione annullata")) }
    }
  })
}

export const loadNotes = async () => (await kv<Notes>("readonly", (s) => s.get("notes"))) || {}

// Rilegge prima di scrivere: non si perdono note cambiate in un'altra scheda del browser.
export async function saveNote(kam: string, client: string, text: string) {
  const all = await loadNotes()
  const key = favKey(kam, client)
  if (text.trim()) all[key] = text.trim()
  else delete all[key]
  await kv("readwrite", (s) => s.put(all, "notes"))
  dispatchEvent(new Event("fonte-notes"))
  return all
}

export const noteOf = (notes: Notes, kam: string, client: string) => notes[favKey(kam, client)] || ""
