// Pezzi condivisi: uno per tipo, riusato in ogni pagina. Dove c'è un componente AffectUI gratuito si usa quello;
// tabella, colonne, barre e menu con ricerca esistono solo in Pro e sono fatti qui con i token AffectUI.
import * as React from "react"
import { ArrowDown01Icon, ArrowUp01Icon, ArrowUpDownIcon, Search01Icon, StarIcon } from "@hugeicons/core-free-icons"
import { Badge, type BadgeTone } from "@/components/ui/badge"
import { IconButton } from "@/components/ui/icon-button"
import { NumberTicker } from "@/components/ui/number-ticker"
import { Popover } from "@/components/ui/popover"
import { TextField } from "@/components/ui/text-field"
import { Tooltip, type TooltipProps } from "@/components/ui/tooltip"
import { EmptyState } from "@/components/ui/empty-state"
import { Icon } from "@/components/icon"
import { nf, pf, type Client } from "@/lib/analitico"
import type { ProductType } from "@/lib/ordini"

export const L = (x: number) => `${nf.format(x)} L`
export const pct = (d: number | null) => (d == null ? "—" : `${pf.format(d * 100)}%`)

// Colori fissi delle serie (token AffectUI, vedi DESIGN.md)
export const SERIES = {
  cons: { label: "Consuntivo", color: "var(--f-cons)" },
  stima: { label: "Stima", color: "var(--f-stima)" },
  y25: { label: "2025", color: "var(--f-y25)" },
  prev: { label: "Previsione", color: "var(--f-prev)" },
} as const

/* ---------- Intestazione pagina ---------- */
export function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <header className="f-page-head">
      <h1 id="page-title" tabIndex={-1}>{title}</h1>
      {subtitle && <p>{subtitle}</p>}
    </header>
  )
}

/* ---------- Campo di ricerca ---------- */
export function SearchField({ value, onChange, placeholder, label }: { value: string; onChange: (v: string) => void; placeholder: string; label: string }) {
  return (
    <TextField
      aria-label={label}
      size="sm"
      type="search"
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      clearable
      onClear={() => onChange("")}
      prefix={<Icon icon={Search01Icon} size={15} />}
      style={{ width: "min(280px, 100%)" }}
    />
  )
}

/* ---------- Stato vuoto: quello di AffectUI ---------- */
export { EmptyState }

/* ---------- Numero animato: sale da zero solo quando si apre un file ---------- */
let countUntil = 0
export const countOnOpen = () => (countUntil = Date.now() + 1200)
export function Num({ value, unit = " L" }: { value: number; unit?: string }) {
  const [roll] = React.useState(() => Date.now() < countUntil)
  return (
    <span className="f-num">
      {roll ? <NumberTicker value={Math.round(value)} locale="it-IT" format={{ maximumFractionDigits: 0 }} /> : nf.format(value)}
      {unit}
    </span>
  )
}

/* ---------- Variazione: verde su, rosso giù ---------- */
export function Delta({ value, suffix }: { value: number | null; suffix?: string }) {
  if (value == null) return <Badge tone="neutral">—</Badge>
  const tone: BadgeTone = value > 0 ? "success" : value < 0 ? "danger" : "neutral"
  return (
    <Badge tone={tone} dot>
      {pct(value)}
      {suffix && ` ${suffix}`}
    </Badge>
  )
}

/* ---------- Barra ---------- */
export function Bar({ label, value, max, color, right }: { label: React.ReactNode; value: number; max: number; color: string; right?: React.ReactNode }) {
  return (
    <div className="f-bar">
      <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{label}</span>
      <span className="f-num">{right ?? L(value)}</span>
      <div className="f-bar__track">
        <div className="f-bar__fill" style={{ width: `${max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0}%`, background: color }} />
      </div>
    </div>
  )
}

/* ---------- Colonne: una o più serie per gruppo, litri scritti sotto ---------- */
export type ColGroup = { label: string; values: { v: number; color: string; name: string }[]; caption?: string }
export function Columns({ groups, height = 200 }: { groups: ColGroup[]; height?: number }) {
  const max = Math.max(1, ...groups.flatMap((g) => g.values.map((x) => x.v)))
  return (
    <div className="f-cols" style={{ height }} role="list">
      {groups.map((g) => (
        <Tip key={g.label} tip={g.values.map((x) => `${x.name}: ${L(x.v)}`).join(" · ")}>
        <div
          className="f-col"
          role="listitem"
          tabIndex={0}
          aria-label={`${g.label}: ${g.values.map((x) => `${x.name} ${L(x.v)}`).join(", ")}`}
        >
          <div className="f-col__bars">
            {g.values.map((x) => (
              <div key={x.name} className="f-col__bar" style={{ height: `${(Math.max(0, x.v) / max) * 100}%`, background: x.color }} />
            ))}
          </div>
          <div className="f-col__val">{g.caption ?? nf.format(g.values[0]?.v ?? 0)}</div>
          <div className="f-col__label">{g.label}</div>
        </div>
        </Tip>
      ))}
    </div>
  )
}

/* ---------- Legenda ---------- */
export function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <div className="f-legend">
      {items.map((i) => (
        <span key={i.label}>
          <i className="f-dot" style={{ background: i.color }} />
          {i.label}
        </span>
      ))}
    </div>
  )
}

/* ---------- Tooltip AffectUI su ogni controllo ----------
   wrap: per un pulsante disattivato (non riceve il puntatore) – il tooltip va su un involucro raggiungibile da tastiera */
export const MOD_K = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘K" : "Ctrl K"
export function Tip({ tip, wrap, children, ...rest }: Omit<TooltipProps, "content"> & { tip: React.ReactNode; wrap?: boolean }) {
  return (
    <Tooltip content={tip} {...rest}>
      {wrap ? <span tabIndex={0} className="f-tipwrap">{children}</span> : children}
    </Tooltip>
  )
}

/* ---------- Stellina preferito ---------- */
export function FavStar({ on, onToggle, name }: { on: boolean; onToggle: () => void; name: string }) {
  return (
    <span style={{ color: on ? "var(--f-prev)" : undefined, display: "inline-flex" }}>
      <Tip tip={on ? "Togli dai preferiti" : "Aggiungi ai preferiti: va in cima alle liste"}>
        <IconButton
          icon={<Icon icon={StarIcon} size={16} />}
          label={on ? `Togli ${name} dai preferiti` : `Aggiungi ${name} ai preferiti`}
          title=""
          size="sm"
          pressed={on}
          onClick={(e) => {
            e.stopPropagation()
            onToggle()
          }}
        />
      </Tip>
    </span>
  )
}

/* ---------- Etichetta del tipo di prodotto ---------- */
const TYPE: Record<ProductType, { label: string; tone: BadgeTone }> = {
  pet: { label: "PET", tone: "info" },
  var: { label: "Vetro a rendere", tone: "success" },
  vap: { label: "Vetro a perdere", tone: "warning" },
  can: { label: "Lattina", tone: "purple" },
}
export const TYPE_LABEL = (t: ProductType) => TYPE[t].label
export function TypeTag({ t }: { t: ProductType }) {
  return <Badge tone={TYPE[t].tone}>{TYPE[t].label}</Badge>
}

/* ---------- Intestazione di colonna ordinabile ---------- */
export type Sort<K extends string> = { key: K; dir: 1 | -1 }
export function useSort<K extends string>(key: K, dir: 1 | -1 = -1) {
  const [sort, setSort] = React.useState<Sort<K>>({ key, dir })
  const toggle = (k: K) => setSort((s) => (s.key === k ? { key: k, dir: s.dir === 1 ? -1 : 1 } : { key: k, dir: k === "name" ? 1 : -1 }))
  return [sort, toggle] as const
}
export function SortHead<K extends string>({ k, label, sort, toggle, num }: { k: K; label: string; sort: Sort<K>; toggle: (k: K) => void; num?: boolean }) {
  const active = sort.key === k
  return (
    <th className={num ? "n" : undefined} aria-sort={active ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
      <Tip tip={`Ordina per ${label.toLowerCase()}${active ? (sort.dir === 1 ? ", crescente" : ", decrescente") : ""}`}>
        <button type="button" className="f-sort" data-active={active || undefined} onClick={() => toggle(k)}>
          {label}
          <Icon icon={!active ? ArrowUpDownIcon : sort.dir === 1 ? ArrowUp01Icon : ArrowDown01Icon} size={12} />
        </button>
      </Tip>
    </th>
  )
}
export const sortBy = <T,>(list: T[], get: (x: T) => number | string, dir: 1 | -1) =>
  [...list].sort((a, b) => {
    const x = get(a), y = get(b)
    return (typeof x === "string" ? x.localeCompare(y as string, "it") : x - (y as number)) * dir
  })

/* ---------- Tabella clienti ---------- */
type CKey = "name" | "y25" | "budget" | "cons" | "stima" | "vs25"
const ratio = (a: number, b: number) => (b ? a / b - 1 : null)
export function ClientTable({
  clients, showBudget, isFav, toggleFav, onOpen, note, empty,
}: {
  clients: Client[]
  showBudget: boolean
  isFav: (name: string) => boolean
  toggleFav?: (name: string) => void
  onOpen: (name: string) => void
  note?: (name: string) => string
  empty?: React.ReactNode
}) {
  const [sort, toggle] = useSort<CKey>("stima")
  const get = (c: Client): number | string => (sort.key === "vs25" ? ratio(c.stima, c.y25) ?? -Infinity : c[sort.key])
  // preferiti sempre in cima, poi l'ordine scelto
  const rows = sortBy(clients, get, sort.dir).sort((a, b) => +isFav(b.name) - +isFav(a.name))
  const head = (k: CKey, label: string, num = true) => <SortHead k={k} label={label} sort={sort} toggle={toggle} num={num} />
  if (!rows.length) return <>{empty}</>
  return (
    <div className="f-table-wrap">
      <table className="f-table f-table--stack">
        <thead>
          <tr>
            {head("name", "Cliente", false)}
            {head("y25", "2025")}
            {showBudget && head("budget", "Budget")}
            {head("cons", "Consuntivo")}
            {head("stima", "Stima")}
            {head("vs25", "vs 2025")}
          </tr>
        </thead>
        <tbody>
          {rows.map((c) => (
            <tr key={c.name} data-click data-client={c.name} onClick={() => onOpen(c.name)}>
              <td className="wrap">
                <span className="f-cell-name">
                  {toggleFav && <FavStar on={isFav(c.name)} onToggle={() => toggleFav(c.name)} name={c.name} />}
                  <Tip tip="Apri la scheda del cliente">
                    <button type="button" className="f-plain" onClick={(e) => (e.stopPropagation(), onOpen(c.name))}>
                      {c.name}
                    </button>
                  </Tip>
                  {note?.(c.name) && <Tip tip={note(c.name)} wrap><Badge tone="neutral">nota</Badge></Tip>}
                </span>
              </td>
              <td className="n" data-label="2025">{nf.format(c.y25)}</td>
              {showBudget && <td className="n" data-label="Budget">{nf.format(c.budget)}</td>}
              <td className="n" data-label="Consuntivo">{nf.format(c.cons)}</td>
              <td className="n" data-label="Stima">{nf.format(c.stima)}</td>
              <td className="n" data-label="vs 2025"><Delta value={ratio(c.stima, c.y25)} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/* ---------- Menu con ricerca ---------- */
export type ComboOption = { value: string; label: string; star?: boolean }
export function SearchSelect({
  label, value, onChange, options, placeholder = "Scegli…", search = "Cerca…", extra,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  options: ComboOption[]
  placeholder?: string
  search?: string
  extra?: ComboOption
}) {
  const [open, setOpen] = React.useState(false)
  const [q, setQ] = React.useState("")
  const [act, setAct] = React.useState(0)
  const anchor = React.useRef<HTMLButtonElement>(null)
  const id = React.useId()
  const query = q.trim().toLowerCase()
  const list = [...options.filter((o) => !query || o.label.toLowerCase().includes(query)), ...(extra ? [extra] : [])]
  const cur = [...options, ...(extra ? [extra] : [])].find((o) => o.value === value)
  const pick = (o: ComboOption | undefined) => {
    if (!o) return
    onChange(o.value)
    setOpen(false)
    setQ("")
    anchor.current?.focus()
  }
  return (
    <div style={{ position: "relative", minWidth: 0 }}>
      <span className="f-field-label" id={`${id}-l`}>{label}</span>
      <button
        ref={anchor}
        type="button"
        className="f-combo__trigger"
        data-empty={!cur || undefined}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-labelledby={`${id}-l ${id}-v`}
        onClick={() => {
          setOpen((o) => !o)
          setAct(0)
        }}
      >
        {cur?.star && <Icon icon={StarIcon} size={14} />}
        <span id={`${id}-v`}>{cur?.label ?? placeholder}</span>
        <Icon icon={ArrowDown01Icon} size={14} />
      </button>
      <Popover open={open} onClose={() => setOpen(false)} anchor={anchor} align="start">
        <TextField
          size="sm"
          autoFocus
          aria-label={search}
          placeholder={search}
          value={q}
          role="combobox"
          aria-expanded
          aria-controls={`${id}-list`}
          aria-activedescendant={list[act] ? `${id}-o${act}` : undefined}
          onChange={(e) => {
            setQ(e.target.value)
            setAct(0)
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") (e.preventDefault(), setAct((a) => Math.min(list.length - 1, a + 1)))
            if (e.key === "ArrowUp") (e.preventDefault(), setAct((a) => Math.max(0, a - 1)))
            if (e.key === "Enter") (e.preventDefault(), pick(list[act]))
          }}
          prefix={<Icon icon={Search01Icon} size={15} />}
        />
        <ul className="f-combo__list" role="listbox" id={`${id}-list`} aria-label={label}>
          {list.map((o, i) => (
            <li
              key={o.value}
              id={`${id}-o${i}`}
              role="option"
              className="f-combo__opt"
              aria-selected={i === act}
              data-chosen={o.value === value || undefined}
              onMouseEnter={() => setAct(i)}
              onClick={() => pick(o)}
            >
              {o.star && <Icon icon={StarIcon} size={14} />}
              <span>{o.label}</span>
            </li>
          ))}
          {!list.length && <li className="f-combo__opt f-muted">Nessun risultato</li>}
        </ul>
      </Popover>
    </div>
  )
}
