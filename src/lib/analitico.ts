// Lettura del file "<MESE> ANALITICO_SUD": stessa logica di old/app.js (parseWorkbook, monthOf, groupByMonth).
import * as XLSX from "xlsx"

export const DEFAULT_KAM = "Vaccaro"
export const WEEK_COLS = [4, 5, 6, 7, 8] // E–I: ordini litri sett. 1–5
export const FAM_COLS = [14, 15, 16, 17] // O–R: stima per famiglia
export const STOP_ROW = /^(totale|carichi|cluster)/i

export const nf = new Intl.NumberFormat("it-IT", { maximumFractionDigits: 0 })
export const pf = new Intl.NumberFormat("it-IT", { minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: "always" })

export type Client = { name: string; y25: number; budget: number; weeks: number[]; fams: number[]; cons: number; stima: number }
export type Kam = { name: string; famNames: string[]; clients: Client[]; areaBudget?: number }
export type Kams = Record<string, Kam>

export function num(v: unknown): number {
  if (typeof v === "number") return v
  if (typeof v !== "string") return 0
  const n = parseFloat(v.replace(/\./g, "").replace(",", "."))
  return Number.isFinite(n) ? n : 0 // "-", "s", vuoto → 0
}

export const sum = <T,>(a: T[], f: (x: T) => number) => a.reduce((s, x) => s + f(x), 0)
export const ratio = (a: number, b: number) => (b ? a / b - 1 : null)

const normalizedName = (value: unknown) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/gi, " ")
    .trim()
    .toLowerCase()

// Un foglio venditore ha "CAMPO CLIENTE…" in A1. Le righe finiscono a "TOTALE COMPLESSIVO".
export function parseWorkbook(wb: XLSX.WorkBook): Kams {
  const kams: Kams = {}
  for (const name of wb.SheetNames) {
    const rows = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[name], { header: 1, defval: null })
    if (!/^campo cliente/i.test(String(rows[0]?.[0] ?? "").trim())) continue
    const famNames = FAM_COLS.map((c, i) => String(rows[0][c] ?? `Famiglia ${i + 1}`).trim())
    const clients: Client[] = []
    for (const r of rows.slice(1)) {
      const nm = String(r[0] ?? "").trim()
      if (STOP_ROW.test(nm)) break
      if (!nm) continue
      const weeks = WEEK_COLS.map((c) => num(r[c]))
      const fams = FAM_COLS.map((c) => num(r[c]))
      // J = E+…+I: lo ricalcoliamo sempre, perché dopo un ordine salvato da Fonte il valore in cache è vecchio.
      const cons = sum(weeks, (x) => x)
      // Se Excel non ha salvato il risultato delle formule, lo ricalcoliamo come fa il file.
      const stima = r[10] == null ? sum(fams, (x) => x) : num(r[10])
      clients.push({ name: nm, y25: num(r[1]), budget: num(r[2]), weeks, fams, cons, stima })
    }
    kams[name] = { name, famNames, clients }
  }

  // Il budget dell'Area Sud è nel foglio "Budget FAM", su una riga per KAM.
  // Non lo distribuiamo sui clienti: serve solo al confronto aggregato per venditore.
  const budgetSheetName = wb.SheetNames.find((name) => normalizedName(name) === "budget fam")
  if (budgetSheetName) {
    const rows = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[budgetSheetName], { header: 1, defval: null })
    for (const kam of Object.values(kams)) {
      const key = normalizedName(kam.name)
      const row = rows.find((r) => normalizedName(r[0]).split(" ").includes(key))
      if (row) kam.areaBudget = num(row[1])
    }
  }
  return kams
}

// Errore con il testo da mostrare all'utente.
export function readKams(buf: ArrayBuffer, name: string): Kams {
  let kams: Kams
  try {
    kams = parseWorkbook(XLSX.read(buf, { type: "array" }))
  } catch {
    throw new Error(`Non riesco a leggere "${name}". È un file Excel valido?`)
  }
  if (!Object.keys(kams).length) throw new Error(`"${name}" non sembra un file analitico: nessun foglio venditore trovato.`)
  return kams
}

// Totali di un gruppo di clienti + le due variazioni usate ovunque (stima vs 2025, stima vs budget).
export function totals(c: Client[]) {
  const y25 = sum(c, (x) => x.y25), budget = sum(c, (x) => x.budget), stima = sum(c, (x) => x.stima)
  return {
    y25,
    budget,
    cons: sum(c, (x) => x.cons),
    stima,
    vs25: ratio(stima, y25),
    vsBudget: ratio(stima, budget),
    weeks: WEEK_COLS.map((_, i) => sum(c, (x) => x.weeks[i])),
    fams: FAM_COLS.map((_, i) => sum(c, (x) => x.fams[i])),
  }
}

// ---- Mesi: ricavati dal nome del file ("NOVEMBRE ANALITICO_SUD 2026 …") ----
const MONTHS = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"]

export type MonthInfo = { key: string; label: string }
export function monthOf(name: string, lastModified: number): MonthInfo | null {
  const low = name.toLowerCase()
  const m = MONTHS.findIndex((x) => low.includes(x))
  if (m < 0 || name.startsWith("~$")) return null // ~$ = file temporaneo di Excel aperto
  const y = +(name.match(/20\d\d/) || [new Date(lastModified).getFullYear()])[0]
  return { key: `${y}-${String(m + 1).padStart(2, "0")}`, label: `${MONTHS[m][0].toUpperCase()}${MONTHS[m].slice(1)} ${y}` }
}

export type MonthFile = { name: string; lastModified: number; handle?: FileSystemFileHandle; file?: File }
export type Month = MonthFile & MonthInfo

// Un file per mese: se ce ne sono più di uno (es. "stima 1 week", "stima 2 week") vince il più recente.
export function groupByMonth(files: MonthFile[]): Month[] {
  const by: Record<string, Month> = {}
  for (const f of files) {
    const mo = monthOf(f.name, f.lastModified)
    if (mo && (!by[mo.key] || f.lastModified > by[mo.key].lastModified)) by[mo.key] = { ...f, ...mo }
  }
  return Object.values(by).sort((a, b) => b.key.localeCompare(a.key))
}

// Legge un mese qualsiasi della cartella (fonte.months) senza aprirlo: per le pagine che confrontano più mesi.
export async function readMonth(m: Month): Promise<Kams> {
  const f = m.handle ? await m.handle.getFile() : m.file!
  return readKams(await f.arrayBuffer(), f.name)
}
