// Area Sud: tutti i venditori del file a confronto. I totali sono gli stessi della Panoramica.
import { PageSectionHeader } from "@/components/page-section"
import { Delta, SortHead, sortBy, useSort } from "@/components/kit"
import { nf, totals } from "@/lib/analitico"
import type { PageProps } from "@/pages/types"

type K = "name" | "y25" | "budget" | "cons" | "stima" | "vs25"

export function AreaSud({ fonte }: PageProps) {
  const rows = Object.values(fonte.file!.kams).map((k) => {
    const total = totals(k.clients)
    return { name: k.name, ...total, budget: k.areaBudget ?? total.budget }
  })
  const all = {
    ...totals(Object.values(fonte.file!.kams).flatMap((k) => k.clients)),
    budget: rows.reduce((sum, row) => sum + row.budget, 0),
  }
  const [sort, toggle] = useSort<K>("stima")
  const list = sortBy(rows, (r) => (sort.key === "vs25" ? r.vs25 ?? -Infinity : r[sort.key]), sort.dir)
  const head = (k: K, label: string, num = true) => <SortHead k={k} label={label} sort={sort} toggle={toggle} num={num} />
  return (
    <section className="f-section">
      <PageSectionHeader title={`${rows.length} venditori`} description={`In grassetto ${fonte.kam}. Clic sul nome di una colonna per ordinare.`} />
      <div>
        <div className="f-table-wrap">
          <table className="f-table f-table--stack">
            <thead>
              <tr>
                {head("name", "Venditore", false)}
                {head("y25", "2025")}
                {head("budget", "Budget")}
                {head("cons", "Consuntivo")}
                {head("stima", "Stima")}
                {head("vs25", "vs 2025")}
              </tr>
            </thead>
            <tbody>
              {list.map((r) => (
                <tr key={r.name} data-kam={r.name}>
                  <td style={{ fontWeight: r.name === fonte.kam ? 600 : undefined }}>{r.name}</td>
                  <td className="n" data-label="2025">{nf.format(r.y25)}</td>
                  <td className="n" data-label="Budget">{r.budget ? nf.format(r.budget) : "—"}</td>
                  <td className="n" data-label="Consuntivo">{nf.format(r.cons)}</td>
                  <td className="n" data-label="Stima">{nf.format(r.stima)}</td>
                  <td className="n" data-label="vs 2025"><Delta value={r.vs25} /></td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td>Totale Area Sud</td>
                <td className="n" data-label="2025">{nf.format(all.y25)}</td>
                <td className="n" data-label="Budget">{all.budget ? nf.format(all.budget) : "—"}</td>
                <td className="n" data-label="Consuntivo">{nf.format(all.cons)}</td>
                <td className="n" data-label="Stima">{nf.format(all.stima)}</td>
                <td className="n" data-label="vs 2025"><Delta value={all.vs25} /></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </section>
  )
}
