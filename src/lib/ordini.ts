// Ordini: catalogo del modulo "commissione" e scrittura dei litri nel file del mese.
// Stessa logica di old/ordini.js (findRow, backup, writeOrder), senza interfaccia.
import * as XLSX from "xlsx"
import { STOP_ROW, nf, num } from "./analitico"
import * as XlsxEdit from "./xlsx-edit"

// Catalogo dal modulo d'ordine (copia commisione.xlsx, Foglio1, righe 11–60):
// [codice, prodotto, cartoni per pedana, pezzi per cartone, litri per pezzo]
// Cartoni = pedane × cartoni/pedana · pezzi = cartoni × pezzi/cartone · litri = pezzi × litri/pezzo.
export const PRODUCTS: [string, string, number, number, number][] = [
  ["5067", "Fer 1,5 pet", 84, 6, 1.5],
  ["300097", "ferr pet lt 1,5 4+2", 84, 6, 1.5],
  ["16211", "Fer 1,0 pet", 60, 12, 1],
  ["16380", "Fer 0,5 pet premium", 63, 24, 0.5],
  ["300285", "Fer 0,5 pet premium NEW", 63, 24, 0.5],
  ["16013", "Fer 0,75 vap", 55, 12, 0.75],
  ["5469", "Fer 0,92 var", 40, 12, 0.92], // corretto: il modulo usava 0,75
  ["15735", "Fer 1,0 tv var", 40, 12, 1],
  ["9396", "Fer 0,75 var (verde)", 48, 12, 0.75],
  ["15924", "Fer 0,75 var (bianca)", 48, 12, 0.75],
  ["16131", "Fer 0,5 var VERDE X 20 X48", 48, 20, 0.5],
  ["16383", "FER VAR 0,50 BIANCA X 20 X48", 48, 20, 0.5],
  ["5472", "ferr pet 0,50 x 24 stand", 54, 24, 0.5],
  ["5471", "ferr pet 0,50 x 24 stand", 54, 24, 0.5],
  ["15748", "ferr pet 0,50 x 24 stand", 63, 24, 0.5],
  ["16393", "Maxima lt 1,5 x 6 pet", 84, 6, 1.5],
  ["16213", "Maxima 1,0 pet", 60, 12, 1],
  ["300287", "MAXIMA PET 0,50 NEW", 63, 24, 0.5],
  ["16403", "MAXIMA PET 0,25", 55, 24, 0.25],
  ["16206", "Maxima 0,75 var", 48, 12, 0.75],
  ["16080", "Maxima 0,75 vap", 55, 12, 0.75],
  ["16207", "Maxima 0,5 var", 48, 24, 0.5],
  ["16200", "Roccafina 2,0 pet", 76, 6, 2], // corretto: il modulo usava 0,5
  ["16201", "Roccafina 1,5 pet", 84, 6, 1.5],
  ["15934", "Essenziale 1,0 pet", 125, 6, 1],
  ["9410", "Vitasnella 1,5 pet", 92, 6, 1.5],
  ["6597", "Vitasnella 0,5 pet", 54, 24, 0.5],
  ["1445", "Santagata 1,5 pet", 84, 6, 1.5],
  ["15750", "Santagata 0,5 pet X 24", 63, 24, 0.5],
  ["14592", "Evian 1,0 pet", 125, 6, 1],
  ["16019", "EVIAN PET 0,54 X 24", 54, 24, 0.54], // corretto: il modulo usava 1
  ["15682", "Evian VAP 0,75", 55, 24, 0.75],
  ["15953", "EVIAN PET 33", 81, 12, 0.33],
  ["300138", "ELECTA PET 1 x 12 x 60 PREMIUM HORECA CHEP", 60, 12, 1],
  ["300136", "ELECTA PET 0,5x24x63 PREMIUM HORECA CHEP", 63, 24, 0.5],
  ["300286", "ELECTA PET 0,5x24x63 PREMIUM NEW", 63, 24, 0.5],
  ["300137", "ELECTA PET 0,5x24x63 standard CHEP", 63, 24, 0.5],
  ["300149", "Electa Var 1/1 TV", 40, 12, 0.75],
  ["300143", "Electa Vap 3/4", 55, 6, 0.75],
  ["10248", "Electa Var 1/1 TV verde", 48, 12, 0.75],
  ["300145", "ELECTA VAR 3/4 X 12 X 48 NAT BIANCA", 48, 12, 0.75],
  ["", "ELECTA VAR 3/4 X 12 X 48 NAT VERDE", 48, 12, 0.75],
  ["300147", "ELECTA VAR 0,50 X 20 X 48 CASSE VERDE", 48, 20, 0.5],
  ["300148", "ELECTA VAR 0,50 X 20 X 48 CASSE BIANCA", 48, 24, 0.5],
  ["300135", "ELECTA PET 0,25 X 24", 55, 24, 0.25],
  ["", "ELECTA LATT 0,33 X 24", 110, 24, 0.33],
  ["", "Bevande Can 0,33 LIMONE", 110, 12, 0.33],
  ["", "Bevande Can 0,33 ARANCIATA", 220, 12, 0.33],
  ["", "Bevande Can 0,33 GAZOSA", 110, 12, 0.33],
  ["", "Bevande can 0,33 chinotto", 220, 12, 0.33],
]

// Tipo di prodotto dal nome: lattina, vetro a perdere (vap), vetro a rendere (var / tv), altrimenti PET.
export type ProductType = "pet" | "var" | "vap" | "can"
export function productType(name: string): ProductType {
  const n = name.toLowerCase()
  if (/\bcan\b|latt/.test(n)) return "can"
  if (/\bvap\b/.test(n)) return "vap"
  if (/\bvar\b|\btv\b/.test(n)) return "var"
  return "pet"
}

const WEEK_LETTERS = "EFGHI" // colonne "ordini litri 1…5 sett."
export const round2 = (x: number) => Math.round(x * 100) / 100
export const norm = (s: unknown) => String(s ?? "").trim().replace(/\s+/g, " ").toUpperCase()

// Settimana dalla data dell'ordine: 1–7 = 1, 8–14 = 2, 15–21 = 3, 22–28 = 4, 29–31 = 5 (DOMANDE.md, 1).
export const weekOf = (isoDate: string) => Math.min(5, Math.ceil(+isoDate.slice(8, 10) / 7))
export const today = () => {
  const d = new Date()
  return new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

export type OrderLine = { code: string; name: string; ped: number; cart: number; pezzi: number; litri: number }
// peds: testo dei campi Pedane, uno per prodotto.
export function lines(peds: string[]): OrderLine[] {
  return PRODUCTS.map(([code, name, cpp, pz, l], i) => {
    const ped = Math.max(0, parseFloat(peds[i]) || 0) // input number: sempre col punto
    const cart = ped * cpp,
      pezzi = cart * pz
    return { code, name, ped, cart, pezzi, litri: round2(pezzi * l) }
  })
}

// Excel crea "~$<nome>" accanto al file aperto (su nomi lunghi toglie i primi caratteri).
export async function openInExcel(dir: FileSystemDirectoryHandle, name: string) {
  const lock = ["~$" + name, "~$" + name.slice(1), "~$" + name.slice(2)]
  for await (const h of dir.values()) if (h.kind === "file" && lock.includes(h.name)) return true
  return false
}

const stamp = () => today() + " " + new Date().toTimeString().slice(0, 8).replace(/:/g, "-")

export async function backup(dir: FileSystemDirectoryHandle, buf: ArrayBuffer, name: string) {
  const bdir = await dir.getDirectoryHandle("backup", { create: true })
  const base = name.replace(/(\.\w+)$/, ` ${stamp()}`),
    ext = (name.match(/\.\w+$/) || [""])[0]
  let bname = base + ext
  // mai sovrascrivere un backup (due salvataggi nello stesso secondo)
  for (let i = 2; await bdir.getFileHandle(bname).then(() => true, () => false); i++) bname = `${base} (${i})${ext}`
  const w = await (await bdir.getFileHandle(bname, { create: true })).createWritable()
  await w.write(buf)
  await w.close()
  return bname
}

function lockedError(e: Error) {
  return /NoModificationAllowed|InvalidState|lock/i.test(e.name + " " + e.message)
    ? new Error("Il file è aperto in Excel: chiudilo e riprova. Non è stato cambiato nulla.")
    : e
}

// Riga del cliente nel foglio (numero di riga Excel). null se non c'è.
function findRow(ws: XLSX.WorkSheet, client: string): { row: number | null; stop: number | null } {
  for (let r = 2; r < 1000; r++) {
    const a = String(ws["A" + r]?.v ?? "").trim()
    if (STOP_ROW.test(a)) return { row: null, stop: r }
    if (a && norm(a) === norm(client)) return { row: r, stop: null }
  }
  return { row: null, stop: null }
}

// Legge il file fresco, fa il backup, cambia le celle, scrive e ricontrolla. Unico punto che scrive.
export async function previewOrder(handle: FileSystemFileHandle | undefined, kam: string, client: string, week: number, delta: number, allowNew: boolean) {
  if (!handle) throw new Error("Per salvare, collega la cartella dei file mensili nelle impostazioni.")
  const ws = XLSX.read(await (await handle.getFile()).arrayBuffer(), { type: "array" }).Sheets[kam]
  if (!ws) throw new Error(`Nel file non c'è più il foglio "${kam}".`)
  const found = findRow(ws, client)
  let row = found.row
  if (!row && allowNew) {
    for (let r = 2; found.stop && r < found.stop; r++) if (!String(ws["A" + r]?.v ?? "").trim()) { row = r; break }
  }
  if (!row) throw new Error("Cliente o riga disponibile non trovati nel file.")
  const ref = WEEK_LETTERS[week - 1] + row
  const before = num(ws[ref]?.v)
  return { ref, before, after: round2(before + delta), newClientRef: found.row ? null : `A${row}` }
}

export async function writeOrder(
  dir: FileSystemDirectoryHandle | null,
  handle: FileSystemFileHandle | undefined,
  kam: string,
  client: string,
  week: number,
  delta: number,
  allowNew: boolean
) {
  if (!dir || !handle) throw new Error("Per salvare, collega la cartella dei file mensili nelle impostazioni.")
  if ((await dir.queryPermission({ mode: "readwrite" })) !== "granted" && (await dir.requestPermission({ mode: "readwrite" })) !== "granted")
    throw new Error("Il browser non ha dato il permesso di scrivere nella cartella.")
  if (await openInExcel(dir, handle.name)) throw new Error(`"${handle.name}" è aperto in Excel: chiudilo e riprova. Non è stato cambiato nulla.`)

  const buf = await (await handle.getFile()).arrayBuffer()
  const ws = XLSX.read(buf, { type: "array" }).Sheets[kam]
  if (!ws) throw new Error(`Nel file non c'è più il foglio "${kam}".`)
  const found = findRow(ws, client)
  let row = found.row
  const stop = found.stop
  const changes: XlsxEdit.CellChange[] = []
  if (!row) {
    if (!allowNew) throw new Error(`Nel foglio ${kam} non trovo il cliente "${client}".`)
    for (let r = 2; stop && r < stop; r++)
      if (!String(ws["A" + r]?.v ?? "").trim()) {
        row = r
        break
      }
    if (!row) throw new Error("Non ci sono righe vuote prima del TOTALE per un nuovo cliente. Aggiungi una riga in Excel e riprova.")
    changes.push({
      ref: "A" + row,
      update: (old) => {
        if (String(old ?? "").trim()) throw new Error("La riga scelta non è più vuota: riprova.")
        return client
      },
    })
  } else {
    const a = (await XlsxEdit.read(buf, kam, ["A" + row]))["A" + row]
    if (norm(a) !== norm(client)) throw new Error("Il file è cambiato mentre lavoravi: riapri il mese e riprova.")
  }
  const ref = WEEK_LETTERS[week - 1] + row
  let before = 0
  changes.push({
    ref,
    update: (old) => {
      before = num(old)
      const v = round2(before + delta)
      if (v < 0) throw new Error(`Nella cella ${ref} ci sono ${nf.format(before)} L: non posso toglierne ${nf.format(-delta)}.`)
      return v === 0 ? null : v // 0 → cella vuota, com'era prima dell'ordine
    },
  })

  const { bytes, changes: done } = await XlsxEdit.edit(buf, kam, changes)
  const bname = await backup(dir, buf, handle.name)
  try {
    const w = await handle.createWritable()
    await w.write(bytes as Uint8Array<ArrayBuffer>)
    await w.close()
  } catch (e) {
    throw lockedError(e as Error)
  }

  // Verifica: rileggo il file salvato e controllo le celle.
  const back = await (await handle.getFile()).arrayBuffer()
  const got = await XlsxEdit.read(back, kam, done.map((c) => c.ref))
  const ok = done.every((c) =>
    c.value == null ? got[c.ref] == null : typeof c.value === "number" ? Math.abs((got[c.ref] as number) - c.value) < 1e-9 : got[c.ref] === c.value
  )
  if (!ok) {
    const w = await handle.createWritable()
    await w.write(buf)
    await w.close()
    throw new Error(`Il controllo dopo il salvataggio non torna: ho rimesso il file com'era. Copia di sicurezza in backup/${bname}.`)
  }
  return { ref, row, before, after: round2(before + delta), bname }
}
