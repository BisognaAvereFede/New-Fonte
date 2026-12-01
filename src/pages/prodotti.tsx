// Prodotti: il catalogo del modulo commissione, in sola lettura.
import * as React from "react"
import { Search01Icon } from "@hugeicons/core-free-icons"
import { Badge } from "@/components/ui/badge"
import { PageSectionHeader } from "@/components/page-section"
import { SegmentedControl } from "@/components/ui/segmented-control"
import { Tooltip } from "@/components/ui/tooltip"
import { EmptyState, SearchField, TypeTag } from "@/components/kit"
import { nf } from "@/lib/analitico"
import { PRODUCTS, productType, type ProductType } from "@/lib/ordini"
import type { PageProps } from "@/pages/types"

// Valori già corretti rispetto al modulo originale, e valori dubbi tenuti come nel modulo.
const FIXED: Record<string, string> = {
  "16200": "Litri per pezzo corretti: 2 L (il modulo diceva 0,5)",
  "5469": "Litri per pezzo corretti: 0,92 L (il modulo diceva 0,75)",
  "16019": "Litri per pezzo corretti: 0,54 L (il modulo diceva 1)",
}
const DOUBT: Record<string, string> = {
  "300148": "24 pezzi per cartone: dubbio, tenuto come nel modulo",
  "300149": "0,75 L per pezzo: dubbio, tenuto come nel modulo",
  "10248": "0,75 L per pezzo: dubbio, tenuto come nel modulo",
  "300143": "6 pezzi per cartone: dubbio, tenuto come nel modulo",
  "15682": "24 pezzi per cartone: dubbio, tenuto come nel modulo",
  "16207": "24 pezzi per cartone: dubbio, tenuto come nel modulo",
}
type Filter = "all" | ProductType

export function Prodotti(_: PageProps) {
  const [q, setQ] = React.useState("")
  const [filter, setFilter] = React.useState<Filter>("all")
  const query = q.trim().toLowerCase()
  const list = PRODUCTS.filter(([code, name]) => (!query || (name + " " + code).toLowerCase().includes(query)) && (filter === "all" || productType(name) === filter))
  return (
    <section className="f-section">
      <PageSectionHeader
        title={`${list.length} prodotti`}
        description="Consulta il catalogo e filtra i prodotti per formato."
        action={<SearchField value={q} onChange={setQ} placeholder="Cerca prodotto o codice…" label="Cerca prodotto" />}
      />
      <div>
        <div style={{ marginBottom: 10, overflowX: "auto" }}>
          <SegmentedControl<Filter>
            size="sm"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: "Tutti" },
              { value: "pet", label: "PET" },
              { value: "var", label: "Vetro a rendere" },
              { value: "vap", label: "Vetro a perdere" },
              { value: "can", label: "Lattine" },
            ]}
          />
        </div>
        {list.length ? (
          <div className="f-table-wrap">
            <table className="f-table f-table--stack">
              <thead>
                <tr>
                  <th>Prodotto</th>
                  <th>Codice</th>
                  <th>Tipo</th>
                  <th className="n">Cart./pedana</th>
                  <th className="n">Pezzi/cartone</th>
                  <th className="n">Litri/pezzo</th>
                </tr>
              </thead>
              <tbody>
                {list.map(([code, name, cpp, pz, l], i) => (
                  <tr key={i} data-product={`${code}|${name}`}>
                    <td className="wrap">
                      <span className="f-cell-name" style={{ flexWrap: "wrap" }}>
                        {name}
                        {FIXED[code] && (
                          <Tooltip content={FIXED[code]}>
                            <button type="button" className="f-plain" aria-label={FIXED[code]}><Badge tone="success">corretto</Badge></button>
                          </Tooltip>
                        )}
                        {DOUBT[code] && (
                          <Tooltip content={DOUBT[code]}>
                            <button type="button" className="f-plain" aria-label={DOUBT[code]}><Badge tone="warning">dubbio</Badge></button>
                          </Tooltip>
                        )}
                      </span>
                    </td>
                    <td className="f-num" data-label="Codice">{code || "—"}</td>
                    <td data-label="Tipo"><TypeTag t={productType(name)} /></td>
                    <td className="n" data-label="Cart./pedana">{nf.format(cpp)}</td>
                    <td className="n" data-label="Pezzi/cartone">{nf.format(pz)}</td>
                    <td className="n" data-label="Litri/pezzo">{new Intl.NumberFormat("it-IT", { maximumFractionDigits: 2 }).format(l)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon={Search01Icon} title="Nessun prodotto trovato" text="Cambia la ricerca o il tipo." />
        )}
      </div>
    </section>
  )
}
