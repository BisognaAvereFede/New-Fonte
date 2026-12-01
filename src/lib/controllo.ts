// Controllo prima di salvare (idea 23): segna le pedane molto fuori dal solito per quel cliente.
import type { OrderLine } from "./ordini"

// Con ordini passati: insolito se almeno il triplo del massimo di prima e almeno 2 pedane in più.
// Senza ordini passati: insolito sopra le 10 pedane per un prodotto.
export function unusual(ped: number, pastMax: number): string {
  if (!ped) return ""
  if (pastMax) return ped >= pastMax * 3 && ped - pastMax >= 2 ? `di solito al massimo ${pastMax}` : ""
  return ped > 10 ? "sono tante per un prodotto solo" : ""
}

// Pedane massime di ogni prodotto negli ordini passati (codice + nome come chiave, come pedsOf).
export function pastMaxByProduct(past: { lines: OrderLine[] }[]) {
  const max: Record<string, number> = {}
  for (const o of past) for (const l of o.lines) max[l.code + "|" + l.name] = Math.max(max[l.code + "|" + l.name] ?? 0, l.ped)
  return max
}
