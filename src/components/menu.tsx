// Tasto destro e scorciatoie da tastiera di tutta l'app (idee 9, 10, 12).
// Il menu del tasto destro è il Context Menu di AffectUI: le voci dipendono da cosa c'è sotto il puntatore,
// riconosciuto dagli attributi data-client, data-kam, data-month, data-product. Storico, Backup e Ordini
// hanno un loro menu, più vicino alle righe: si apre quello e questo resta chiuso.
// Solo azioni su quello che si è cliccato: sullo spazio vuoto resta il menu del browser.
import * as React from "react"
import {
  Copy01Icon, DeliveryTruck01Icon, RepeatIcon, StarIcon, UserIcon, Clock01Icon, Calendar03Icon, ArrowRight01Icon,
} from "@hugeicons/core-free-icons"
import { ContextMenu, type ContextMenuItem } from "@/components/ui/context-menu"
import { Dialog } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Kbd } from "@/components/ui/kbd"
import { toast } from "@/components/feedback"
import { NAV_ALL, type View } from "@/components/nav"
import type { Shell } from "@/components/shell"
import type { Fonte } from "@/hooks/use-fonte"
import type { Favorites } from "@/hooks/use-favorites"
import { lastOrder, loadOrders, type SavedOrder } from "@/lib/storage"

export const copy = (text: string, what: string) =>
  navigator.clipboard.writeText(text).then(
    () => toast.success(`${what} copiato.`),
    () => toast.error("Il browser non ha permesso di copiare."),
  )

type Actions = { go: (v: View, client?: string) => void; newOrder: (name?: string, repeat?: boolean) => void; shell: Shell }

// Si scrive in un campo, c'è un dialogo aperto o si tiene premuto ⌘/Ctrl/Alt: le scorciatoie a una lettera tacciono.
const busy = (e: KeyboardEvent) => {
  const t = e.target instanceof Element ? e.target : null
  return e.metaKey || e.ctrlKey || e.altKey || e.repeat || !!document.querySelector("dialog[open]") ||
    !!t?.closest("input, textarea, select, [contenteditable=''], [contenteditable='true']")
}

export function useShortcuts({ go, newOrder, shell }: Actions) {
  React.useEffect(() => {
    let g = 0 // quando è stato premuto G: la lettera dopo vale per 1,5 secondi
    const on = (e: KeyboardEvent) => {
      if (busy(e)) return
      const key = e.key.toLowerCase()
      if (Date.now() - g < 1500) {
        g = 0
        const n = NAV_ALL.find((x) => x.key === key)
        if (n) return (e.preventDefault(), go(n.view))
      }
      if (key === "g") g = Date.now()
      else if (key === "n") (e.preventDefault(), newOrder())
      else if (key === "/") (e.preventDefault(), shell.setCmd(true))
      else if (e.key === "?") (e.preventDefault(), shell.setHelp(true))
    }
    addEventListener("keydown", on)
    return () => removeEventListener("keydown", on)
  }, [go, newOrder, shell.setCmd, shell.setHelp]) // eslint-disable-line react-hooks/exhaustive-deps
}

/* ---------- Finestra delle scorciatoie (tasto ?) ---------- */
const GROUPS: { title: string; rows: [React.ReactNode, string][] }[] = [
  {
    title: "Generali",
    rows: [
      [<Kbd keys={["mod", "K"]} />, "Cerca clienti, pagine e comandi"],
      [<Kbd keys="/" />, "Cerca (come ⌘K)"],
      [<Kbd keys="N" />, "Nuovo ordine"],
      [<Kbd keys="?" />, "Questa finestra"],
      [<><Kbd keys={["shift", "F10"]} /> o tasto destro</>, "Menu delle azioni su quello che hai sotto"],
      [<Kbd keys="esc" />, "Chiude finestre e menu"],
    ],
  },
  { title: "Vai a una pagina: G, poi la lettera", rows: NAV_ALL.map((n) => [<><Kbd keys="G" /> <Kbd keys={n.key.toUpperCase()} /></>, n.label]) },
  {
    title: "Nella pagina Ordini",
    rows: [
      [<Kbd keys={["mod", "S"]} />, "Salva nell'Excel"],
      [<Kbd keys={["mod", "P"]} />, "Stampa il modulo"],
    ],
  },
]

export function ShortcutsDialog({ open, setOpen }: { open: boolean; setOpen: (o: boolean) => void }) {
  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
      title="Scorciatoie da tastiera"
      description="Funzionano quando non stai scrivendo in un campo."
      size="md"
      closeLabel="Chiudi"
      footer={<Button variant="secondary" onClick={() => setOpen(false)}>Chiudi</Button>}
    >
      <div className="f-stack" style={{ gap: 18 }}>
        {GROUPS.map((g) => (
          <section key={g.title} className="f-stack" style={{ gap: 4 }}>
            <h3 style={{ fontSize: 14, fontWeight: 500 }}>{g.title}</h3>
            <ul className="f-list">
              {g.rows.map(([keys, label]) => (
                <li key={label}>
                  <span className="f-grow">{label}</span>
                  <span className="f-row" style={{ gap: 4 }}>{keys}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Dialog>
  )
}

/* ---------- Menu del tasto destro su tutta la pagina ---------- */

export function PageMenu({ fonte, favs, go, newOrder, openClient, children }: Omit<Actions, "shell"> & {
  fonte: Fonte
  favs: Favorites
  openClient: (name: string) => void
  children: React.ReactElement
}) {
  const [orders, setOrders] = React.useState<SavedOrder[]>([])
  const kam = fonte.kam
  const items = (t: HTMLElement): ContextMenuItem[] => {
    const at = (a: string) => t.closest<HTMLElement>(`[data-${a}]`)?.dataset[a]
    const client = at("client"), seller = at("kam"), month = at("month"), product = at("product")
    if (client) {
      const fav = favs.isFav(kam, client)
      const last = lastOrder(orders, kam, client)
      return [
        { label: "Apri la scheda", icon: UserIcon, onSelect: () => openClient(client) },
        { label: "Nuovo ordine", icon: DeliveryTruck01Icon, onSelect: () => newOrder(client) },
        { label: "Ripeti ultimo ordine", icon: RepeatIcon, disabled: !last, description: last ? undefined : "nessun ordine salvato", onSelect: () => newOrder(client, true) },
        { label: "Vedi nello storico", icon: Clock01Icon, onSelect: () => go("orders", client) },
        { label: "Preferito", icon: StarIcon, type: "checkbox", checked: fav, divider: true, onSelect: () => favs.toggleFav(kam, client) },
        { label: "Copia il nome", icon: Copy01Icon, onSelect: () => copy(client, "Nome") },
      ]
    }
    if (seller)
      return [
        { label: `Clienti di ${seller}`, icon: UserIcon, onSelect: () => (fonte.setKam(seller), go("clienti")) },
        { label: `Panoramica di ${seller}`, icon: ArrowRight01Icon, onSelect: () => (fonte.setKam(seller), go("dash")) },
        { label: "Copia il nome", icon: Copy01Icon, divider: true, onSelect: () => copy(seller, "Nome") },
      ]
    if (month) {
      const m = fonte.months.find((x) => x.key === month)
      return [
        { label: `Apri ${m?.label ?? "questo mese"}`, icon: Calendar03Icon, disabled: !m || month === fonte.monthKey, onSelect: () => (fonte.openMonth(month), go("dash")) },
        { label: "Riepilogo di questo mese", icon: ArrowRight01Icon, disabled: !m, onSelect: () => (fonte.openMonth(month), go("riepilogo")) },
      ]
    }
    if (product) {
      const [code, name] = product.split("|")
      return [
        { label: "Copia il codice", icon: Copy01Icon, disabled: !code, onSelect: () => copy(code, "Codice") },
        { label: "Copia il nome", icon: Copy01Icon, onSelect: () => copy(name, "Nome") },
      ]
    }
    return []
  }
  // In più, su un numero o su un testo selezionato: copiarlo
  const withCopy = (t: HTMLElement): ContextMenuItem[] => {
    const list = items(t)
    const sel = getSelection()?.toString().trim() ?? ""
    const num = t.closest<HTMLElement>("td.n, .f-big, .f-num")?.innerText.trim() ?? ""
    const extra: ContextMenuItem[] = sel
      ? [{ label: `Copia «${sel.length > 24 ? sel.slice(0, 24) + "…" : sel}»`, icon: Copy01Icon, onSelect: () => copy(sel, "Testo") }]
      : num && /\d/.test(num) ? [{ label: `Copia ${num}`, icon: Copy01Icon, onSelect: () => copy(num, "Numero") }] : []
    return extra.length && list.length ? [...list, { ...extra[0], divider: true }] : [...list, ...extra]
  }
  return (
    <ContextMenu aria-label="Azioni" items={withCopy} onOpenChange={(o) => o && loadOrders().then(setOrders).catch(() => toast.error("Non riesco a leggere lo storico ordini."))}>
      {children}
    </ContextMenu>
  )
}
