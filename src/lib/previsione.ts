// Previsione automatica di fine mese (idea 22): media giornaliera dei giorni già passati × giorni del mese.
// Giorni passati = settimane fino all'ultima colonna (E–I) con ordini, o quelle già finite sul calendario se sono di più.
// Sett. n = giorni 7n-6…7n (la 5 va dal 29 a fine mese, come weekOf in lib/ordini.ts).
export function previsione(weeks: number[], monthKey: string, today = new Date()) {
  const [y, m] = monthKey.split("-").map(Number)
  const days = new Date(y, m, 0).getDate()
  const byData = weeks.reduce((last, v, i) => (v > 0 ? i + 1 : last), 0)
  const cur = today.getFullYear() * 12 + today.getMonth()
  const mon = y * 12 + m - 1
  const byDate = mon < cur ? 5 : mon === cur ? Math.floor(today.getDate() / 7) : 0
  const n = Math.min(5, Math.max(byData, byDate))
  if (!n) return null
  const covered = Math.min(7 * n, days)
  const cons = weeks.slice(0, n).reduce((s, x) => s + x, 0)
  return { n, covered, days, perDay: cons / covered, value: (cons / covered) * days }
}
