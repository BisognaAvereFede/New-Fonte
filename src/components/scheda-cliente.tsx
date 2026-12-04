// Scheda cliente: si apre da Clienti, Top e flop e dalla ricerca. È il Dialog di AffectUI (su telefono diventa un foglio a tutta larghezza).
import * as React from "react"
import { DeliveryTruck01Icon, RepeatIcon } from "@hugeicons/core-free-icons"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { Separator } from "@/components/ui/separator"
import { TextArea } from "@/components/ui/text-area"
import { Icon } from "@/components/icon"
import { Bar, Columns, FavStar, L, SERIES, Tip } from "@/components/kit"
import { Kpis } from "@/components/stats"
import { toast } from "@/components/feedback"
import type { View } from "@/components/nav"
import type { Fonte } from "@/hooks/use-fonte"
import type { Favorites } from "@/hooks/use-favorites"
import { monthOf, totals } from "@/lib/analitico"
import { norm } from "@/lib/ordini"
import { lastOrder, loadOrders, type SavedOrder } from "@/lib/storage"
import { loadNotes, noteOf, saveNote } from "@/lib/note"

export function SchedaCliente({ fonte, favs, name, onClose, newOrder, go }: {
  fonte: Fonte
  favs: Favorites
  name: string | null
  onClose: () => void
  newOrder: (name?: string, repeat?: boolean) => void
  go: (v: View, client?: string) => void
}) {
  const [orders, setOrders] = React.useState<SavedOrder[]>([])
  const [note, setNote] = React.useState("")
  const [saved, setSaved] = React.useState("")
  const kam = fonte.kam
  React.useEffect(() => {
    if (!name) return
    loadOrders().then(setOrders).catch(() => toast.error("Non riesco a leggere lo storico ordini."))
    loadNotes().then((n) => {
      setNote(noteOf(n, kam, name))
      setSaved(noteOf(n, kam, name))
    }).catch(() => toast.error("Non riesco a leggere le note salvate."))
  }, [name, kam, fonte.file?.lastModified])

  const k = fonte.file?.kams[kam]
  const c = name ? k?.clients.find((x) => norm(x.name) === norm(name)) : undefined
  const open = !!name && !!c
  const file = fonte.file
  const mo = file && monthOf(file.name, file.lastModified)
  const mine = name ? orders.filter((o) => o.kam === kam && norm(o.client) === norm(name)) : []
  const last = name ? lastOrder(orders, kam, name) : undefined
  const t = c ? totals([c]) : null
  const famMax = t ? Math.max(...t.fams, 0) : 0
  const preferred = Object.values(mine.filter(o => !o.cancelledAt).flatMap(o => o.lines).reduce<Record<string, { name: string; ped: number; count: number }>>((acc, line) => { const key = `${line.code}|${line.name}`; const entry = acc[key] ?? { name: line.name, ped: 0, count: 0 }; entry.ped += line.ped; entry.count++; acc[key] = entry; return acc }, {})).sort((a, b) => b.count - a.count || b.ped - a.ped).slice(0, 5)

  const storeNote = async () => {
    if (!name || note.trim() === saved) return
    await saveNote(kam, name, note)
    setSaved(note.trim())
    toast.success("Nota salvata su questo PC.")
  }

  return (
    <Dialog
      className="f-client-panel"
      open={open}
      onOpenChange={(o) => {
        if (!o) {
          storeNote()
          onClose()
        }
      }}
      size="lg"
      closeLabel="Chiudi"
      title={
        c ? (
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
            <FavStar on={favs.isFav(kam, c.name)} onToggle={() => favs.toggleFav(kam, c.name)} name={c.name} />
            {c.name}
          </span>
        ) : ""
      }
      description={`${kam} · ${mo?.label ?? file?.name ?? ""}`}
      footer={
        c && (
          <>
            <Tip tip={last ? "Apre un ordine con gli stessi prodotti dell'ultimo" : "Nessun ordine salvato con Fonte"} wrap={!last}>
            <Button variant="secondary" icon={<Icon icon={RepeatIcon} />} disabled={!last} onClick={() => newOrder(c.name, true)}>
              Ripeti ultimo ordine
            </Button>
            </Tip>
            <Tip tip={`Scrivi un nuovo ordine per ${c.name}`}>
              <Button icon={<Icon icon={DeliveryTruck01Icon} />} onClick={() => newOrder(c.name)}>
                Nuovo ordine
              </Button>
            </Tip>
          </>
        )
      }
    >
      {c && t && (
        <div className="f-stack" style={{ gap: 18 }}>
          <Kpis t={t} inCards={false} />
          <Separator />
          <section className="f-stack">
            <h3 style={{ fontSize: 14, fontWeight: 500 }}>Ordini per settimana</h3>
            <Columns groups={t.weeks.map((v, i) => ({ label: `Sett. ${i + 1}`, values: [{ v, color: SERIES.cons.color, name: "Consuntivo" }] }))} height={140} />
          </section>
          <section className="f-stack">
            <h3 style={{ fontSize: 14, fontWeight: 500 }}>Stima per famiglia</h3>
            {k!.famNames.map((f, i) => (
              <Bar key={f + i} label={f} value={t.fams[i]} max={famMax} color={SERIES.stima.color} />
            ))}
          </section>
          <Separator />
          <section className="f-stack" style={{ gap: 6 }}>
            <h3 style={{ fontSize: 14, fontWeight: 500 }}>Prodotti ordinati più spesso</h3>
            {preferred.length ? <ul className="f-list">{preferred.map(p => <li key={p.name}><span className="f-grow">{p.name}</span><span className="f-muted">{p.count} ordini · {p.ped.toLocaleString("it-IT")} ped.</span></li>)}</ul> : <p className="f-muted">Compariranno dopo i primi ordini salvati con Fonte.</p>}
          </section>
          <section className="f-stack" style={{ gap: 6 }}>
            <h3 style={{ fontSize: 14, fontWeight: 500 }}>Ultimo ordine fatto con Fonte</h3>
            {last ? (
              <p>
                {new Date(last.date || last.savedAt).toLocaleDateString("it-IT")} · sett. {last.week} · <span className="f-num">{L(last.litri)}</span>
                {last.number && ` · n. ${last.number}`}
              </p>
            ) : (
              <p className="f-muted">Nessuno.</p>
            )}
            {mine.length > 0 && (
              <button type="button" className="f-link" style={{ alignSelf: "flex-start" }} onClick={() => go("orders", c.name)}>
                Vedi nello storico ({mine.length})
              </button>
            )}
          </section>
          <TextArea label="Nota" hint="Resta solo su questo PC." value={note} onChange={(e) => setNote(e.target.value)} onBlur={storeNote} />
        </div>
      )}
    </Dialog>
  )
}
