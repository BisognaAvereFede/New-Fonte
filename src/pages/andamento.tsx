// Andamento: il venditore su tutti i mesi della cartella, più la previsione automatica di fine mese.
import * as React from "react"
import { FileImportIcon } from "@hugeicons/core-free-icons"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Icon } from "@/components/icon"
import { Delta, EmptyState, L, pct, Tip } from "@/components/kit"
import { AreaChart } from "@/components/area-chart"
import { readMonth, totals, type Kams } from "@/lib/analitico"
import { previsione } from "@/lib/previsione"
import type { PageProps } from "@/pages/types"

export function Andamento({ fonte }: PageProps) {
  const [all, setAll] = React.useState<{ key: string; label: string; kams: Kams | null }[] | null>(null)
  const { months, kam, file, monthKey } = fonte
  React.useEffect(() => {
    let off = false
    Promise.all(months.map(async (m) => ({ key: m.key, label: m.label, kams: m.key === monthKey ? file!.kams : await readMonth(m).catch(() => null) }))).then(
      (x) => !off && setAll(x.sort((a, b) => a.key.localeCompare(b.key)))
    )
    return () => {
      off = true
    }
  }, [months, monthKey, file])

  const t = totals(file!.kams[kam].clients)
  const p = monthKey ? previsione(t.weeks, monthKey) : null
  const rows = (all ?? []).map((m) => ({ ...m, t: m.kams?.[kam] ? totals(m.kams[kam].clients) : null }))
  const chartRows = rows.flatMap(({ key, label, t }) => t ? [{ key, label, t }] : [])
  const forecast = p ? Math.round(p.value) : null
  const forecastVsEstimate = forecast !== null && t.stima > 0 ? forecast / t.stima - 1 : null
  const lastWeek = t.weeks.reduce((last, value, index) => value !== 0 ? index + 1 : last, 0)
  const weeklyTotals = [0]
  for (const value of t.weeks.slice(0, lastWeek)) {
    weeklyTotals.push(weeklyTotals[weeklyTotals.length - 1] + value)
  }

  return (
    <div className="f-stack" style={{ gap: 16 }}>
      <section className="f-stack" aria-labelledby="andamento-confronto">
        <h2 id="andamento-confronto">Confronto di fine mese</h2>
        <p className="f-muted">{p
          ? `Previsione su ${p.days} giorni, basata su una media di ${L(Math.round(p.perDay))} al giorno nei primi ${p.covered} giorni.`
          : "La previsione sarà disponibile con i primi ordini."}</p>
        {lastWeek > 0 ? (
          <AreaChart
            compare
            className="shadow-none! [--chart-1:var(--f-y25)] [--chart-2:var(--f-stima)] [--chart-3:var(--f-cons)]"
            title="Consuntivo cumulato e riferimenti mensili (L)"
            locales="it-IT"
            labels={weeklyTotals.map((_, index) => index ? `Sett. ${index}` : "Inizio")}
            series={[
              { id: "y25", label: "Totale 2025", values: weeklyTotals.map(() => t.y25) },
              { id: "stima", label: "Stima del file", values: weeklyTotals.map(() => t.stima) },
              { id: "cons", label: "Consuntivo", values: weeklyTotals },
            ]}
          />
        ) : <p className="f-muted">Nessun volume settimanale da mostrare.</p>}
        <p className="f-muted">
          Previsione <strong>{forecast === null ? "—" : L(forecast)}</strong>
          {lastWeek === 0 && <>{" · "}Stima del file <strong>{L(t.stima)}</strong>{" · "}2025 <strong>{L(t.y25)}</strong></>}
        </p>
        {forecastVsEstimate !== null && (
          <p className="f-muted">Previsione rispetto alla stima del file{" "}
            <strong className="f-col__val" style={{ color: forecastVsEstimate < 0 ? "var(--f-down)" : forecastVsEstimate > 0 ? "var(--f-up)" : undefined }}>
              {pct(forecastVsEstimate)}
            </strong>
          </p>
        )}
      </section>

      {!all ? (
        <Skeleton height={280} radius={16} />
      ) : rows.length < 2 ? (
        <Card>
          <CardContent>
            <EmptyState
              bare
              icon={FileImportIcon}
              title="C'è un mese solo nella cartella"
              text="Per vedere l'andamento mese per mese importa i file degli altri mesi."
              action={<Tip tip="Apri il file Excel di un altro mese"><Button size="sm" variant="secondary" icon={<Icon icon={FileImportIcon} />} onClick={fonte.importClick}>Importa file</Button></Tip>}
            />
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader title="Storico mensile" description={`Volumi in litri · ${kam}`} />
          <CardContent>
            {chartRows.length >= 2 ? (
              <AreaChart
                compare
                className="shadow-none! [--chart-1:var(--f-y25)] [--chart-2:var(--f-cons)] [--chart-3:var(--f-stima)]"
                title="Volumi mensili"
                locales="it-IT"
                labels={chartRows.map(({ label, key }) => `${label.slice(0, 3)} ${key.slice(2, 4)}`)}
                titles={chartRows.map(({ label }) => label)}
                series={[
                  { id: "y25", label: "2025", values: chartRows.map(({ t }) => t.y25) },
                  { id: "cons", label: "Consuntivo", values: chartRows.map(({ t }) => t.cons) },
                  { id: "stima", label: "Stima", values: chartRows.map(({ t }) => t.stima) },
                ]}
              />
            ) : <p className="f-muted">Servono almeno due mesi con dati per mostrare il grafico.</p>}
            <div className="f-table-wrap" style={{ marginTop: 16 }}>
              <table className="f-table f-table--stack">
                <thead>
                  <tr>
                    <th>Mese</th>
                    <th className="n">2025</th>
                    <th className="n">Consuntivo</th>
                    <th className="n">Stima</th>
                    <th className="n">Stima vs 2025</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.key} data-month={r.key}>
                      <td>{r.key === monthKey ? <strong>{r.label}</strong> : r.label}</td>
                      {r.t ? (
                        <>
                          <td className="n" data-label="2025">{L(r.t.y25)}</td>
                          <td className="n" data-label="Consuntivo">{L(r.t.cons)}</td>
                          <td className="n" data-label="Stima">{L(r.t.stima)}</td>
                          <td className="n" data-label="Stima vs 2025"><Delta value={r.t.vs25} /></td>
                        </>
                      ) : (
                        <td colSpan={4} className="f-muted">{r.kams ? `Nessun foglio "${kam}"` : "File non leggibile"}</td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
