// IndexedDB "fonte" v1, store "kv": stesse chiavi della versione vecchia ("folder", "orders"),
// così la cartella scelta e lo storico ordini restano (sullo stesso indirizzo, es. localhost:4321).
import { norm, type OrderLine } from "./ordini"

function idb<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest | void): Promise<T | undefined> {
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

export const saveFolder = (h: FileSystemDirectoryHandle) => idb("readwrite", (s) => s.put(h, "folder"))
export const loadFolder = () => idb<FileSystemDirectoryHandle>("readonly", (s) => s.get("folder")).catch(() => undefined)
export const saveOpenFile = (f: File) => idb("readwrite", (s) => s.put(f, "open-file"))
export const loadOpenFile = () => idb<File>("readonly", (s) => s.get("open-file")).catch(() => undefined)

export type SavedOrder = {
  id: number
  file: string
  kam: string
  client: string
  week: number
  litri: number
  date: string
  delivery: string
  number: string
  lines: OrderLine[]
  savedAt: string
  cancelledAt: string | null
}
export const loadOrders = async () => (await idb<SavedOrder[]>("readonly", (s) => s.get("orders"))) || []
export const saveOrders = (list: SavedOrder[]) => idb("readwrite", (s) => s.put(list, "orders"))

// Ultimo ordine valido (non annullato) del cliente, in qualsiasi file del mese: per "Ripeti ultimo ordine".
export const lastOrder = (list: SavedOrder[], kam: string, client: string) =>
  list.findLast((o) => o.kam === kam && norm(o.client) === norm(client) && !o.cancelledAt)

// Clienti preferiti (stellina): chiave "favorites" nello stesso store, elenco di "venditore|NOME CLIENTE".
export const favKey = (kam: string, client: string) => `${kam}|${norm(client)}`
export const loadFavs = async () => (await idb<string[]>("readonly", (s) => s.get("favorites")).catch(() => undefined)) || []
export const saveFavs = (list: string[]) => idb("readwrite", (s) => s.put(list, "favorites"))
