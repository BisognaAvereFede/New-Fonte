// Le 4 statistiche, ordini per settimana e stima per famiglia: stessi pezzi in Panoramica e scheda cliente.
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import type { ReactNode } from "react"
import { Bar, Columns, Delta, Legend, Num, SERIES, pct } from "@/components/kit"
import type { totals } from "@/lib/analitico"

type T = ReturnType<typeof totals>

function Kpi({ label, color, value, note }: { label: string; color?: string; value: number; note?: React.ReactNode }) {
  return (
    <div>
      <div className="f-kpi__label">
        {color && <i className="f-dot" style={{ background: color }} />}
        {label}
      </div>
      <div className="f-kpi__value"><Num value={value} /></div>
      {note && <div className="f-kpi__note">{note}</div>}
    </div>
  )
}

// Ordine fisso: Consuntivo · Stima · Budget (solo se c'è) · 2025
export function Kpis({ t, inCards = true }: { t: T; inCards?: boolean }) {
  const items = [
    <Kpi key="c" label="Consuntivo" color={SERIES.cons.color} value={t.cons} note={t.stima ? `finora: ${pct(t.cons / t.stima).replace("+", "")} della stima` : undefined} />,
    <Kpi key="s" label="Stima di chiusura" color={SERIES.stima.color} value={t.stima} note={<><Delta value={t.vs25} /> vs 2025</>} />,
    ...(t.budget > 0 ? [<Kpi key="b" label="Budget" value={t.budget} note={<><Delta value={t.vsBudget} /> stima vs budget</>} />] : []),
    <Kpi key="y" label="Litri 2025" color={SERIES.y25.color} value={t.y25} note="stesso mese dell'anno scorso" />,
  ]
  if (!inCards) return <div className="f-panel-stats">{items}</div>
  return (
    <div className="f-grid f-grid--kpi">
      {items.map((x) => (
        <Card key={x.key}>
          <CardContent>{x}</CardContent>
        </Card>
      ))}
    </div>
  )
}

export function WeeksCard({ t, footer }: { t: T; footer?: ReactNode }) {
  return (
    <Card>
      <CardHeader title="Ordini per settimana" description="Litri del consuntivo, colonne E–I del file" action={<Legend items={[SERIES.cons]} />} />
      <CardContent>
        <Columns groups={t.weeks.map((v, i) => ({ label: `Sett. ${i + 1}`, values: [{ v, color: SERIES.cons.color, name: "Consuntivo" }] }))} height={190} />
      </CardContent>
      {footer}
    </Card>
  )
}

export function FamiliesCard({ t, names }: { t: T; names: string[] }) {
  const max = Math.max(...t.fams, 0)
  return (
    <Card>
      <CardHeader title="Stima per famiglia" description="Colonne O–R del file" action={<Legend items={[SERIES.stima]} />} />
      <CardContent className="f-fill">
        <div className="f-stack f-fill" style={{ justifyContent: "space-around" }}>
          {names.map((n, i) => (
            <Bar key={n + i} label={n} value={t.fams[i]} max={max} color={SERIES.stima.color} />
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
