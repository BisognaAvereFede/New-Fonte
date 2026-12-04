// Storico ordini: tutti gli ordini salvati con Fonte (IndexedDB "orders"). Elenco degli ordini nella pagina Ordini.
import * as React from "react"
import { ArrowDown01Icon, Clock01Icon, Copy01Icon, FilterIcon, RepeatIcon, Undo02Icon, UserIcon } from "@hugeicons/core-free-icons"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ContextMenu } from "@/components/ui/context-menu"
import { SegmentedControl } from "@/components/ui/segmented-control"
import { Separator } from "@/components/ui/separator"
import { Select } from "@/components/ui/select"
import { Icon } from "@/components/icon"
import { confirm, toast } from "@/components/feedback"
import { EmptyState, L, SERIES, SearchField, SearchSelect, Tip } from "@/components/kit"
import { monthOf, nf, sum } from "@/lib/analitico"
import { norm } from "@/lib/ordini"
import { loadOrders, type SavedOrder } from "@/lib/storage"
import { cancelOrder } from "@/lib/azioni"
import { copy } from "@/components/menu"
import type { PageProps } from "@/pages/types"

const ALL = "__all"
const dayOf = (o: SavedOrder) => o.date || o.savedAt.slice(0, 10)
const monthKeyOf = (o: SavedOrder) => monthOf(o.file, Date.parse(o.savedAt))?.key ?? dayOf(o).slice(0, 7)
const dayLabel = (iso: string) => new Date(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)).toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
const monthLabel = (key: string) => {
  const s = new Date(+key.slice(0, 4), +key.slice(5, 7) - 1, 1).toLocaleDateString("it-IT", { month: "long", year: "numeric" })
  return s[0].toUpperCase() + s.slice(1)
}

// Mappa di calore dei giorni: litri ordinati per giorno del mese (gli annullati non contano).
function Heatmap({ month, list }: { month: string; list: SavedOrder[] }) {
  const y = +month.slice(0, 4), m = +month.slice(5, 7)
  const days = new Date(y, m, 0).getDate()
  const offset = (new Date(y, m - 1, 1).getDay() + 6) % 7 // lunedì = 0
  const by: Record<number, number> = {}
  for (const o of list) if (!o.cancelledAt && dayOf(o).slice(0, 7) === month) by[+dayOf(o).slice(8, 10)] = (by[+dayOf(o).slice(8, 10)] ?? 0) + o.litri
  const max = Math.max(1, ...Object.values(by))
  return (
    <div className="f-stack" style={{ gap: 8 }}>
      <ContextMenu
        aria-label="Azioni sul giorno"
        items={(t) => {
          const d = Number(t.closest<HTMLElement>("[data-day]")?.dataset.day)
          const card = d ? document.getElementById(`f-day-${month}-${String(d).padStart(2, "0")}`) : null
          if (!d) return []
          return [{ label: card ? `Vai agli ordini del ${d}` : `Nessun ordine il ${d}`, icon: Clock01Icon, disabled: !card, onSelect: () => card?.scrollIntoView({ behavior: "smooth", block: "start" }) }]
        }}
      >
      <div className="f-heat" role="grid" aria-label={`Litri ordinati per giorno, ${monthLabel(month)}`}>
        {["L", "M", "M", "G", "V", "S", "D"].map((d, i) => (
          <span key={i} className="f-heat__dow" aria-hidden="true">{d}</span>
        ))}
        {Array.from({ length: offset }, (_, i) => (
          <span key={"o" + i} className="f-heat__cell" data-out />
        ))}
        {Array.from({ length: days }, (_, i) => {
          const v = by[i + 1] ?? 0
          return (
            <Tip key={i} tip={`${i + 1} ${monthLabel(month).toLowerCase()}: ${L(v)}`}>
            <span
              role="gridcell"
              data-day={i + 1}
              tabIndex={-1}
              className="f-heat__cell f-num"
              aria-label={`${i + 1}: ${L(v)}`}
              style={v ? { background: `color-mix(in srgb, ${SERIES.cons.color} ${Math.round(25 + (v / max) * 75)}%, transparent)`, color: v / max > 0.5 ? "#fff" : undefined } : undefined}
            >
              {i + 1}
            </span>
            </Tip>
          )
        })}
      </div>
      </ContextMenu>
      <span className="f-muted" style={{ fontSize: 12 }}>Più è scuro, più litri ordinati quel giorno.</span>
    </div>
  )
}

function OrderRow({ o, canCancel, onCancel }: { o: SavedOrder; canCancel: boolean; onCancel: () => void }) {
  const [open, setOpen] = React.useState(false)
  return (
    <li style={{ display: "block" }} data-order={o.id}>
      <div className="f-row f-row--between">
        <div style={{ minWidth: 0 }}>
          <div className="f-row" style={{ gap: 6 }}>
            <strong style={{ fontWeight: 500 }}>{o.client}</strong>
            {o.cancelledAt && <Badge tone="danger">Annullato</Badge>}
          </div>
          <div className="f-muted" style={{ fontSize: 12.5 }}>
            {o.kam} · sett. {o.week}
            {o.number && ` · n. ${o.number}`}
            {o.delivery && ` · consegna ${new Date(o.delivery).toLocaleDateString("it-IT")}`}
            {` · ${o.file}`}
          </div>
        </div>
        <div className="f-row">
          <span className="f-num" style={{ textDecoration: o.cancelledAt ? "line-through" : undefined, fontWeight: 500 }}>{L(o.litri)}</span>
          <Tip tip={open ? "Nascondi i prodotti" : "Mostra i prodotti dell'ordine"}>
            <Button size="sm" variant="ghost" aria-expanded={open} iconRight={<Icon icon={ArrowDown01Icon} />} onClick={() => setOpen(!open)}>
              {o.lines.length} {o.lines.length === 1 ? "prodotto" : "prodotti"}
            </Button>
          </Tip>
          {!o.cancelledAt && (
            <Tip tip={canCancel ? "Toglie l'ordine dal file Excel" : `Per annullarlo apri il file "${o.file}"`} wrap={!canCancel}>
              <Button size="sm" variant="secondary" icon={<Icon icon={Undo02Icon} />} disabled={!canCancel} onClick={onCancel}>
                Annulla
              </Button>
            </Tip>
          )}
        </div>
      </div>
      {open && (
        <div className="f-table-wrap" style={{ marginTop: 8 }}>
          <table className="f-table">
            <thead>
              <tr>
                <th>Prodotto</th>
                <th className="n">Pedane</th>
                <th className="n">Cartoni</th>
                <th className="n">Pezzi</th>
                <th className="n">Litri</th>
              </tr>
            </thead>
            <tbody>
              {o.lines.map((l, i) => (
                <tr key={i}>
                  <td className="wrap">{l.name} <span className="f-muted f-num">{l.code}</span></td>
                  <td className="n">{nf.format(l.ped)}</td>
                  <td className="n">{nf.format(l.cart)}</td>
                  <td className="n">{nf.format(l.pezzi)}</td>
                  <td className="n">{nf.format(l.litri)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </li>
  )
}

export function Storico({ fonte, pageClient, newOrder, openClient }: PageProps) {
  const [orders, setOrders] = React.useState<SavedOrder[] | null>(null)
  const [month, setMonth] = React.useState(ALL)
  const [client, setClient] = React.useState(pageClient ?? ALL)
  const [order, setOrder] = React.useState<"new" | "old">("new")
  const [query, setQuery] = React.useState("")
  const refresh = React.useCallback(() => loadOrders().then(setOrders), [])
  React.useEffect(() => {
    void refresh().catch(() => toast.error("Non riesco a leggere lo storico ordini. Controlla i dati o ripristina una copia."))
  }, [refresh, fonte.file?.lastModified])
  if (!orders) return null

  const months = [...new Set(orders.map(monthKeyOf))].sort().reverse()
  const clients = [...new Set(orders.map((o) => o.client))].sort((a, b) => a.localeCompare(b, "it"))
  const list = orders
    .filter((o) => (month === ALL || monthKeyOf(o) === month) && (client === ALL || norm(o.client) === norm(client)) && (!query.trim() || norm([o.client, o.number, o.date, ...o.lines.map(l => `${l.code} ${l.name}`)].join(" ")).includes(norm(query))))
    .sort((a, b) => (dayOf(a).localeCompare(dayOf(b)) || a.savedAt.localeCompare(b.savedAt)) * (order === "new" ? -1 : 1))
  const days: [string, SavedOrder[]][] = []
  for (const o of list) {
    const d = dayOf(o)
    if (days.at(-1)?.[0] !== d) days.push([d, []])
    days.at(-1)![1].push(o)
  }
  const valid = list.filter((o) => !o.cancelledAt)
  const heatMonth = month !== ALL ? month : (fonte.monthKey || months[0])

  const cancel = async (id: number) => {
    try {
      const text = await cancelOrder(fonte, confirm, id)
      if (text) toast.success(text)
      refresh()
    } catch (e) {
      toast.error((e as Error).message)
    }
  }

  // Tasto destro su un ordine
  const asText = (o: SavedOrder) =>
    [`Ordine ${o.client}${o.number ? ` n. ${o.number}` : ""} del ${new Date(dayOf(o)).toLocaleDateString("it-IT")}`, ...o.lines.map((l) => `- ${l.name}: ${nf.format(l.ped)} ped. (${nf.format(l.litri)} L)`), `Totale: ${L(o.litri)}`].join("\n")
  const menu = (id: number) => {
    const o = orders.find((x) => x.id === id)
    if (!o) return []
    const here = o.file === fonte.file?.name
    return [
      { label: "Ripeti questo ordine", icon: RepeatIcon, disabled: o.kam !== fonte.kam, description: o.kam !== fonte.kam ? `è di ${o.kam}` : undefined, onSelect: () => newOrder(o.client, true, o.id) },
      { label: "Apri la scheda del cliente", icon: UserIcon, onSelect: () => openClient(o.client) },
      { label: "Solo gli ordini di questo cliente", icon: FilterIcon, disabled: client !== ALL, onSelect: () => setClient(o.client) },
      { label: "Copia l'ordine come testo", icon: Copy01Icon, onSelect: () => copy(asText(o), "Ordine") },
      { label: "Annulla l'ordine", icon: Undo02Icon, danger: true, divider: true, disabled: !!o.cancelledAt || !here, description: o.cancelledAt ? "già annullato" : here ? undefined : `apri "${o.file}"`, onSelect: () => cancel(o.id) },
    ]
  }

  if (!orders.length)
    return (
      <section className="f-section">
        <EmptyState bare icon={Clock01Icon} title="Ancora nessun ordine salvato" />
      </section>
    )

  return (
    <div className="f-stack" style={{ gap: 16 }}>
      <div className="f-row" style={{ alignItems: "flex-end", gap: 12 }}>
        <SearchField value={query} onChange={setQuery} label="Cerca negli ordini" placeholder="Cliente, prodotto o numero…" />
        <div style={{ width: 200 }}>
          <Select label="Mese" size="sm" value={month} onChange={setMonth} options={[{ value: ALL, label: "Tutti i mesi" }, ...months.map((m) => ({ value: m, label: monthLabel(m) }))]} />
        </div>
        <div style={{ width: 260 }}>
          <SearchSelect label="Cliente" value={client} onChange={setClient} search="Cerca cliente…" options={[{ value: ALL, label: "Tutti i clienti" }, ...clients.map((c) => ({ value: c, label: c }))]} />
        </div>
        <SegmentedControl<"new" | "old">
          size="sm"
          value={order}
          onChange={setOrder}
          options={[
            { value: "new", label: "Più recenti" },
            { value: "old", label: "Più vecchi" },
          ]}
        />
      </div>
      <div className="f-grid f-grid--2">
        <div>
          <h3>Totale</h3>
          <p className="f-muted">{valid.length} {valid.length === 1 ? "ordine valido" : "ordini validi"}{list.length > valid.length ? `, ${list.length - valid.length} ${list.length - valid.length === 1 ? "annullato" : "annullati"}` : ""}</p>
          <div className="f-big">{L(sum(valid, (o) => o.litri))}</div>
        </div>
        {heatMonth && (
          <div>
            <h3>Litri per giorno</h3>
            <p className="f-muted">{monthLabel(heatMonth)}</p>
            <Heatmap month={heatMonth} list={list} />
          </div>
        )}
      </div>
      {days.length ? (
        days.map(([d, os]) => (
          <React.Fragment key={d}>
            <Separator />
            <section id={`f-day-${d}`} aria-labelledby={`f-day-title-${d}`}>
              <h3 id={`f-day-title-${d}`}>{dayLabel(d)}</h3>
              <p className="f-muted">{L(sum(os.filter((o) => !o.cancelledAt), (o) => o.litri))} · {os.length} {os.length === 1 ? "ordine" : "ordini"}</p>
              <ContextMenu aria-label="Azioni sull'ordine" items={(t) => menu(Number(t.closest<HTMLElement>("[data-order]")?.dataset.order))}>
                <ul className="f-list">
                  {os.map((o) => (
                    <OrderRow key={o.id} o={o} canCancel={o.file === fonte.file?.name} onCancel={() => cancel(o.id)} />
                  ))}
                </ul>
              </ContextMenu>
            </section>
          </React.Fragment>
        ))
      ) : (
        <EmptyState bare icon={Clock01Icon} title="Nessun ordine con questi filtri" text="Cambia mese o cliente." />
      )}
    </div>
  )
}
