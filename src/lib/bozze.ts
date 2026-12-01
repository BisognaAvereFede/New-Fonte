// Bozze degli ordini (idea 22): il modulo non salvato resta su questo PC, una bozza per file + venditore.
// localStorage "fonte-bozze" = { "file|venditore": Bozza }. Senza localStorage la bozza vale solo per questa visita.
export type Bozza = { client: string; newName: string; date: string; week: string; delivery: string; number: string; peds: string[] }

const KEY = "fonte-bozze"
const all = (): Record<string, Bozza> => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}")
  } catch {
    return {}
  }
}

// C'è qualcosa da non perdere? Data e settimana da sole no: hanno sempre un valore.
export const hasContent = (b: Bozza) => !!(b.client || b.newName.trim() || b.number.trim() || b.delivery || b.peds.some((p) => parseFloat(p) > 0))

export const readBozza = (key: string): Bozza | null => all()[key] ?? null

export type BozzaSalvata = { id: string; nome: string; key: string; data: Bozza; savedAt: string }
const SAVED = "fonte-bozze-nominate"
export function readBozzeSalvate(): BozzaSalvata[] {
  try { return JSON.parse(localStorage.getItem(SAVED) || "[]") } catch { return [] }
}
export function saveBozzeSalvate(items: BozzaSalvata[]) {
  localStorage.setItem(SAVED, JSON.stringify(items))
}

export function archiveBozza(key: string, data: Bozza) {
  const items = readBozzeSalvate()
  if (items.some((item) => item.key === key && JSON.stringify(item.data) === JSON.stringify(data))) return
  const nome = (data.client === "__new" ? data.newName.trim() : data.client) || "Ordine senza cliente"
  saveBozzeSalvate([{ id: crypto.randomUUID(), nome, key, data, savedAt: new Date().toISOString() }, ...items])
}

export function writeBozza(key: string, b: Bozza) {
  const list = all()
  if (hasContent(b)) list[key] = b
  else delete list[key]
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    // spazio pieno o bloccato: resta il modulo a schermo
  }
}
