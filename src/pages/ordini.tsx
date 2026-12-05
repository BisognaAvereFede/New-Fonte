// Ordini: il modulo "commissione". I litri finiscono nella riga del cliente, colonna della settimana (E–I),
// del file del mese aperto. La scrittura sicura è tutta in writeOrder (lib/ordini.ts).
import * as React from "react"
import {
  ArrowLeft01Icon, ArrowRight01Icon, Delete02Icon, FloppyDiskIcon, PrinterIcon, RepeatIcon, Search01Icon, Tick02Icon, Undo02Icon, UserIcon,
} from "@hugeicons/core-free-icons"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { ContextMenu } from "@/components/ui/context-menu"
import { DatePicker } from "@/components/ui/date-picker"
import { SegmentedControl } from "@/components/ui/segmented-control"
import { Separator } from "@/components/ui/separator"
import { Select } from "@/components/ui/select"
import { TextField } from "@/components/ui/text-field"
import { Dialog } from "@/components/ui/dialog"
import { Icon } from "@/components/icon"
import { confirm, toast } from "@/components/feedback"
import { EmptyState, SearchField, SearchSelect, TYPE_LABEL, Tip, TypeTag } from "@/components/kit"
import { copy } from "@/components/menu"
import { monthOf, nf, sum } from "@/lib/analitico"
import { PRODUCTS, lines, norm, previewOrder, productType, round2, today, weekOf, writeOrder, type ProductType } from "@/lib/ordini"
import { lastOrder, loadOrders, saveOrders, type SavedOrder } from "@/lib/storage"
import { cancelOrder, pedsOf } from "@/lib/azioni"
import { archiveBozza, hasContent, readBozza, writeBozza, readBozzeSalvate, saveBozzeSalvate, type Bozza } from "@/lib/bozze"
import { pastMaxByProduct, unusual } from "@/lib/controllo"
import { Storico } from "@/pages/storico"
import type { PageProps } from "@/pages/types"

const NEW = "__new"
const toIso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
const fromIso = (s: string) => (s ? new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) : null)
type Msg = { text: string; kind: "ok" | "err"; id?: number } | null
type Filter = "all" | ProductType

export function Ordini(props: PageProps) {
  const { fonte, preset } = props
  const dkey = `${fonte.file!.name}|${fonte.kam}`
  const [editor, setEditor] = React.useState<{ draft?: Bozza } | null>(() => preset ? {} : null)

  const heading = React.useRef<HTMLElement>(null)
  const setFocusTarget = React.useCallback((node: HTMLElement | null) => { heading.current = node }, [])
  const wasEditing = React.useRef(false)
  React.useLayoutEffect(() => {
    const isEditing = editor !== null
    if (wasEditing.current === isEditing) return
    wasEditing.current = isEditing
    heading.current?.focus({ preventScroll: true })
    document.querySelector(".f-main")?.scrollTo({ top: 0 })
    window.scrollTo({ top: 0 })
  }, [editor])

  const resumeDraft = (draft: Bozza) => {
    const current = readBozza(dkey)
    try {
      if (current && current !== draft) archiveBozza(dkey, current)
      setEditor({ draft })
    } catch {
      toast.error("Non riesco a conservare la bozza aperta. Riprova o riprendi la bozza.")
    }
  }

  if (editor) return <OrderEditor {...props} initialDraft={editor.draft} onBack={() => setEditor(null)} backRef={setFocusTarget} />

  const current = readBozza(dkey)
  const drafts = readBozzeSalvate()
    .filter((item) => item.key === dkey && (!current || JSON.stringify(item.data) !== JSON.stringify(current)))
    .sort((a, b) => b.savedAt.localeCompare(a.savedAt))

  return (
    <div className="f-stack" style={{ gap: 24 }}>
      <section className="f-section" aria-labelledby="order-drafts-title">
        <div className="f-section-head"><h2 id="order-drafts-title" tabIndex={-1} ref={setFocusTarget}>Bozze</h2></div>
        {current || drafts.length > 0 ? (
          <ul className="f-list">
            {current && (
              <li>
                <span className="f-grow">{draftClient(current)} <Badge tone="neutral">In corso</Badge></span>
                <Button size="sm" variant="secondary" onClick={() => setEditor({ draft: current })}>Riprendi</Button>
              </li>
            )}
            {drafts.map((item) => (
              <li key={item.id}>
                <span className="f-grow">{item.nome}<br /><small className="f-muted">{new Date(item.savedAt).toLocaleString("it-IT")}</small></span>
                <Button size="sm" variant="secondary" onClick={() => resumeDraft(item.data)}>Riprendi</Button>
              </li>
            ))}
          </ul>
        ) : <p className="f-muted">Nessuna bozza da riprendere.</p>}
      </section>
      <Separator />
      <section className="f-section" aria-labelledby="saved-orders-title">
        <div className="f-section-head"><h2 id="saved-orders-title">Storico ordini</h2></div>
        <Storico {...props} />
      </section>
    </div>
  )
}

const draftClient = (draft: Bozza) => (draft.client === NEW ? draft.newName.trim() : draft.client) || "Ordine senza cliente"
const blankOrder = (client = ""): Bozza => {
  const date = today()
  return { client, newName: "", date, week: String(weekOf(date)), delivery: "", number: "", peds: PRODUCTS.map(() => "") }
}

function OrderEditor({ fonte, favs, preset, openClient, initialDraft, onBack, backRef }: PageProps & { initialDraft?: Bozza; onBack: () => void; backRef: React.RefCallback<HTMLDivElement> }) {
  const file = fonte.file!
  const k = file.kams[fonte.kam]
  const mo = monthOf(file.name, file.lastModified)
  const dkey = `${file.name}|${fonte.kam}`
  const [boot] = React.useState(() => initialDraft ?? readBozza(dkey) ?? blankOrder())
  const [client, setClient] = React.useState(boot.client)
  const [newName, setNewName] = React.useState(boot.newName)
  const [date, setDate] = React.useState(boot.date)
  const [week, setWeek] = React.useState(boot.week)
  const [delivery, setDelivery] = React.useState(boot.delivery)
  const [number, setNumber] = React.useState(boot.number)
  const [peds, setPeds] = React.useState(() => boot.peds.length === PRODUCTS.length ? boot.peds : blankOrder().peds)
  const [q, setQ] = React.useState("")
  const [filter, setFilter] = React.useState<Filter>("all")
  const [msg, setMsg] = React.useState<Msg>(null)
  const [state, setState] = React.useState<"idle" | "saving" | "done">("idle")
  const [orders, setOrders] = React.useState<SavedOrder[]>([])
  const [draftsOpen, setDraftsOpen] = React.useState(false)
  const [draftName, setDraftName] = React.useState("")
  const [drafts, setDrafts] = React.useState(readBozzeSalvate)
  const [sortProducts, setSortProducts] = React.useState("catalogo")

  const names = React.useMemo(
    () => k.clients.map((c) => c.name).sort((a, b) => +favs.isFav(k.name, b) - +favs.isFav(k.name, a) || a.localeCompare(b, "it")),
    [k, favs]
  )
  const value = names.includes(client) || client === NEW ? client : ""
  const ls = lines(peds)
  const tot = (key: "ped" | "cart" | "pezzi" | "litri") => sum(ls, (x) => x[key])
  const litri = round2(tot("litri"))
  const query = q.trim().toLowerCase()
  const shown = (i: number) => {
    const [code, name] = PRODUCTS[i]
    return (!query || (name + " " + code).toLowerCase().includes(query)) && (filter === "all" || productType(name) === filter)
  }
  const matches = PRODUCTS.filter((_, i) => shown(i)).length
  const productIndices = PRODUCTS.map((_, i) => i).sort((a, b) => sortProducts === "nome" ? PRODUCTS[a][1].localeCompare(PRODUCTS[b][1], "it") : sortProducts === "codice" ? String(PRODUCTS[a][0]).localeCompare(String(PRODUCTS[b][0]), "it") : a - b)
  const last = value && value !== NEW ? lastOrder(orders, fonte.kam, value) : undefined
  const orderName = (value === NEW ? newName : value).trim().replace(/\s+/g, " ")
  const clientReady = !!orderName
  const detailsReady = clientReady && !!date && !!week
  const productsReady = detailsReady && litri > 0
  const [activeStep, setActiveStep] = React.useState(1)
  const availableStep = productsReady ? 4 : detailsReady ? 3 : clientReady ? 2 : 1
  const progress = activeStep * 25
  const selectedLines = ls.filter((x) => x.ped > 0)
  const jumpTo = (step: number) => {
    setActiveStep(step)
    requestAnimationFrame(() => {
      const panel = document.getElementById(`order-step-${step}`)
      panel?.focus({ preventScroll: true })
      panel?.scrollIntoView({ block: "start" })
    })
  }

  let where = mo ? `File di ${mo.label}, foglio ${fonte.kam}, sett. ${week}` : ""
  if (mo && date && date.slice(0, 7) !== mo.key) where += ` · Attenzione: la data non è di ${mo.label.split(" ")[0].toLowerCase()}`

  const refresh = React.useCallback(async () => setOrders(await loadOrders()), [])
  React.useEffect(() => {
    void refresh().catch(() => toast.error("Non riesco a leggere lo storico ordini. Controlla i dati o ripristina una copia."))
  }, [refresh, file.lastModified])

  const repeat = React.useCallback((o: SavedOrder) => {
    setPeds(pedsOf(o))
    setQ("")
    setFilter("all")
    toast.success(`Caricato l'ultimo ordine di ${o.client} del ${new Date(o.date || o.savedAt).toLocaleDateString("it-IT")}: controlla le pedane e salva.`)
  }, [])
  // Bozza: il modulo non salvato resta su questo PC (una per file + venditore) e torna quando si riapre Ordini.
  const draft: Bozza = { client, newName, date, week, delivery, number, peds }
  const fill = (b: Bozza) => {
    setClient(b.client)
    setNewName(b.newName)
    setDate(b.date)
    setWeek(b.week)
    setDelivery(b.delivery)
    setNumber(b.number)
    setPeds(b.peds.length === PRODUCTS.length ? b.peds : blankOrder().peds)
  }
  const clear = (name = "") => fill(blankOrder(name))
  const handled = React.useRef(false)
  React.useEffect(() => {
    if (handled.current || initialDraft || !preset) return
    handled.current = true
    const name = preset.name
    ;(async () => {
      if (hasContent(boot) && (preset.repeat || !name || norm(boot.client) !== norm(name))) {
        try {
          archiveBozza(dkey, boot)
          setDrafts(readBozzeSalvate())
        } catch {
          toast.error("Non riesco a conservare la bozza aperta. Ho mantenuto l’ordine in corso.")
          return
        }
      } else if (hasContent(boot)) {
        return
      }
      clear(name)
      if (!preset.repeat) return
      const list = await loadOrders()
      const order = preset.from ? list.find((x) => x.id === preset.from) : lastOrder(list, fonte.kam, name)
      if (order) repeat(order)
    })()
  }, [preset, initialDraft]) // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => writeBozza(dkey, draft), [dkey, client, newName, date, week, delivery, number, peds]) // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = hasContent(draft)
  async function wipe() {
    if (await confirm({ title: "Svuotare il modulo?", text: "Cliente, date, numero e pedane tornano vuoti. La bozza si cancella.", ok: "Svuota", danger: true })) clear()
  }

  // Controllo quantità: pedane molto oltre quelle che il cliente ordina di solito (ordini salvati con Fonte).
  const pastMax = React.useMemo(
    () => pastMaxByProduct(value && value !== NEW ? orders.filter((o) => o.kam === fonte.kam && norm(o.client) === norm(value) && !o.cancelledAt) : []),
    [orders, fonte.kam, value]
  )
  const odd = (i: number) => {
    const [code, name] = PRODUCTS[i]
    return unusual(ls[i].ped, pastMax[code + "|" + name] ?? 0)
  }
  const cur = value && value !== NEW ? k.clients.find((c) => c.name === value) : undefined
  const tooBig = cur && cur.y25 > 0 && litri > cur.y25 * 1.5 ? `${nf.format(litri)} L sono più di una volta e mezza i litri di tutto il mese nel 2025 (${nf.format(cur.y25)} L).` : ""

  const show = (text: string, kind: "ok" | "err", id?: number) => {
    setMsg({ text, kind, id })
    if (kind === "ok") toast.success(text)
    else toast.error(text)
  }

  async function save() {
    if (state !== "idle") return
    const isNew = value === NEW
    const name = (isNew ? newName : value).trim().replace(/\s+/g, " ")
    const w = +week
    if (!name) return show(isNew ? "Scrivi il nome del nuovo cliente." : "Scegli il cliente.", "err")
    if (!litri) return show("Scrivi le pedane di almeno un prodotto.", "err")
    if (isNew && k.clients.some((c) => norm(c.name) === norm(name))) return show(`"${name}" è già nell'elenco: sceglilo dalla lista.`, "err")
    const duplicates = ls.filter(x => x.ped > 0).filter((x, i, arr) => arr.findIndex(y => y.code === x.code && y.name === x.name) !== i)
    if (duplicates.length) return show(`Prodotti duplicati: ${duplicates.map(x => x.name).join(", ")}.`, "err")
    let preview: Awaited<ReturnType<typeof previewOrder>>
    try { preview = await previewOrder(fonte.currentHandle, fonte.kam, name, w, litri, isNew) } catch (e) { return show((e as Error).message, "err") }
    const warn = [
      ...PRODUCTS.flatMap(([, pname], i) => (odd(i) ? [`• ${pname}: ${nf.format(ls[i].ped)} pedane, ${odd(i)}.`] : [])),
      ...(tooBig ? [`• ${tooBig}`] : []),
    ]
    const ok = await confirm({
      title: warn.length ? "Controlla le quantità" : "Salvare l'ordine?",
      text: `${warn.length ? `Qualcosa è fuori dal solito:\n${warn.join("\n")}\n\n` : ""}Cliente: ${name}\nData: ${date}\n${ls.filter(x => x.ped > 0).map(x => `• ${x.name}: ${nf.format(x.ped)} ped. (${nf.format(x.litri)} L)`).join("\n")}\nTotale: ${nf.format(litri)} L · settimana ${w}\nFile: ${file.name} · foglio: ${fonte.kam}\nCella ${preview.ref}: ${nf.format(preview.before)} → ${nf.format(preview.after)} L${preview.newClientRef ? `\nCella ${preview.newClientRef}: nuovo cliente ${name}` : ""}\nPrima viene fatta una copia di backup.`,
      ok: warn.length ? "Salva lo stesso" : "Salva nell'Excel",
      no: warn.length ? "Correggo" : undefined,
      danger: warn.length > 0,
    })
    if (!ok) return
    setState("saving")
    const t0 = Date.now()
    try {
      // Do not change the workbook if the existing order history cannot be read.
      const list = await loadOrders()
      const r = await writeOrder(fonte.dir, fonte.currentHandle, fonte.kam, name, w, litri, isNew)
      // il caricamento resta visibile almeno 0,8 s: si capisce che sta salvando
      await new Promise((res) => setTimeout(res, Math.max(0, 800 - (Date.now() - t0))))
      const id = Date.now()
      list.push({
        id, file: file.name, kam: fonte.kam, client: name, week: w, litri, date, delivery, number: number.trim(),
        lines: ls.filter((x) => x.ped), savedAt: new Date().toISOString(), cancelledAt: null,
      })
      try { await saveOrders(list) } catch (e) {
        throw new Error(`L'ordine è stato scritto nell'Excel ma non nello storico di Fonte. Non salvarlo di nuovo: verifica il file. La copia precedente è in backup/${r.bname}.`, { cause: e })
      }
      clear()
      setQ("")
      await fonte.reloadFile(fonte.currentHandle!)
      await refresh()
      setState("done")
      setTimeout(() => setState("idle"), 2000)
      show(`Salvato: ${nf.format(litri)} L per ${name}, sett. ${w} (cella ${r.ref}: da ${nf.format(r.before)} a ${nf.format(r.after)} L). Copia di sicurezza in backup/${r.bname}.`, "ok", id)
    } catch (e) {
      setState("idle")
      show((e as Error).message, "err")
    }
  }

  async function cancel(id: number) {
    try {
      const text = await cancelOrder(fonte, confirm, id)
      if (text) show(text, "ok")
    } catch (e) {
      show((e as Error).message, "err")
    }
  }

  const doPrint = () => {
    document.body.dataset.print = "order"
    addEventListener("afterprint", () => delete document.body.dataset.print, { once: true })
    print()
  }

  // ⌘S salva, ⌘P stampa il modulo (non la pagina intera)
  const review = () => {
    if (activeStep === 4 && productsReady) void save()
    else if (activeStep > availableStep && !msg?.id) jumpTo(availableStep)
  }
  const keys = React.useRef({ review, doPrint })
  keys.current = { review, doPrint }
  React.useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || document.querySelector("dialog[open]")) return
      const key = e.key.toLowerCase()
      if (key === "s") {
        e.preventDefault()
        keys.current.review()
      }
      if (key === "p") (e.preventDefault(), keys.current.doPrint())
    }
    addEventListener("keydown", on)
    return () => removeEventListener("keydown", on)
  }, [])

  return (
    <div className="f-stack" style={{ gap: 16 }}>
      <div className="no-print" tabIndex={-1} ref={backRef}>
        <Button variant="secondary" disabled={state === "saving"} icon={<Icon icon={ArrowLeft01Icon} />} onClick={onBack}>Torna agli ordini</Button>
      </div>
      <nav className="f-order-progress no-print" aria-label="Percorso ordine">
          <div className="f-order-progress__head">
            <div>
              <div className="f-order-progress__eyebrow">Nuovo ordine</div>
              <div className="f-order-progress__title">Passaggio {activeStep} di 4</div>
            </div>
          </div>
          <div className="f-order-progress__track" role="progressbar" aria-label="Avanzamento ordine" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
            <span style={{ width: `${progress}%` }} />
          </div>
          <ol className="f-order-steps" aria-label="Fasi dell'ordine">
            {[
              [1, "Cliente", clientReady],
              [2, "Dettagli", detailsReady],
              [3, "Prodotti", productsReady],
              [4, "Riepilogo", !!msg?.id],
            ].map(([step, label, done]) => (
              <li key={String(step)} data-active={activeStep === step || undefined} data-done={done || undefined}>
                <button type="button" disabled={Number(step) > availableStep || step === activeStep || state === "saving" || !!msg?.id} onClick={() => jumpTo(Number(step))} aria-label={`Vai a ${label}`} aria-current={activeStep === step ? "step" : undefined}>
                  <span>{done ? <Icon icon={Tick02Icon} size={14} /> : step}</span>
                  <b>{label}</b>
                </button>
              </li>
            ))}
          </ol>
      </nav>

      <Card>
      <section className="f-order-step" id="order-step-1" tabIndex={-1} data-inactive={activeStep !== 1 || undefined}>
        <CardHeader
          title="1. Scegli il cliente"
          description="Seleziona chi sta facendo l'ordine oppure aggiungi un nuovo cliente."
          action={
            <span className="no-print f-row">
              <Button size="sm" variant="secondary" onClick={() => setDraftsOpen(true)}>Bozze ({drafts.filter(x => x.key === dkey).length})</Button>
              {dirty && <Tip tip="Se chiudi Fonte, l'ordine resta qui fino al salvataggio" wrap><Badge tone="neutral" dot>Bozza salvata</Badge></Tip>}
              {dirty && <Tip tip="Svuota cliente, date e pedane"><Button size="sm" variant="ghost" icon={<Icon icon={Delete02Icon} />} onClick={wipe}>Svuota</Button></Tip>}
              <Tip tip="Stampa il modulo d'ordine o salvalo in PDF" shortcut="⌘P"><Button size="sm" variant="secondary" icon={<Icon icon={PrinterIcon} />} onClick={doPrint}>Stampa</Button></Tip>
            </span>
          }
        />
        <CardContent>
          <div className="f-stack" style={{ gap: 8 }}>
              <SearchSelect
                label="Cliente"
                value={value}
                onChange={setClient}
                placeholder="Scegli il cliente"
                search="Cerca cliente…"
                options={names.map((n) => ({ value: n, label: n, star: favs.isFav(k.name, n) }))}
                extra={{ value: NEW, label: "+ Nuovo cliente…" }}
              />
              {value && value !== NEW && (
                <div className="f-row no-print">
                  <Tip tip="Apri la scheda del cliente"><Button size="sm" variant="secondary" icon={<Icon icon={UserIcon} />} onClick={() => openClient(value)}>Scheda cliente</Button></Tip>
                  <Tip tip={last ? "Copia qui i prodotti dell'ultimo ordine" : "Nessun ordine salvato con Fonte per questo cliente"} wrap={!last}><Button size="sm" variant="secondary" icon={<Icon icon={RepeatIcon} />} disabled={!last} onClick={() => last && repeat(last)}>
                    Ripeti ultimo ordine
                  </Button></Tip>
                </div>
              )}
              {value === NEW && (
                <TextField autoFocus label="Nome del nuovo cliente" hint="Va nella prima riga vuota prima del TOTALE." autoComplete="off" value={newName} onChange={(e) => setNewName(e.target.value)} />
              )}
          </div>
        </CardContent>
      </section>

      <section className="f-order-step" id="order-step-2" tabIndex={-1} data-inactive={activeStep !== 2 || undefined}>
        <CardHeader title="2. Completa i dettagli" description="Conferma quando registrare l'ordine e aggiungi i riferimenti utili alla consegna." />
        <CardContent>
          <div className="f-order-grid">
            <DatePicker
              label="Data ordine"
              placeholder="Scegli una data"
              locale="it-IT"
              weekStartsOn={1}
              value={fromIso(date)}
              onChange={(d) => {
                const s = toIso(d)
                setDate(s)
                setWeek(String(weekOf(s)))
              }}
            />
            <Select
              label="Settimana"
              value={week}
              onChange={setWeek}
              options={[1, 2, 3, 4, 5].map((w) => ({ value: String(w), label: `Sett. ${w}`, description: `giorni ${w * 7 - 6}–${w === 5 ? 31 : w * 7}` }))}
            />
            <DatePicker label="Data di consegna" placeholder="Scegli una data" locale="it-IT" weekStartsOn={1} value={fromIso(delivery)} onChange={(d) => setDelivery(toIso(d))} />
            <TextField label="Numero ordine" autoComplete="off" value={number} onChange={(e) => setNumber(e.target.value)} />
          </div>
        </CardContent>
      </section>

      <section className="f-order-step" id="order-step-3" tabIndex={-1} data-inactive={activeStep !== 3 || undefined}>
        <CardHeader
          title="3. Aggiungi i prodotti"
          description="Scrivi le pedane: cartoni, pezzi e litri si calcolano da soli."
          action={<span className="no-print"><SearchField value={q} onChange={setQ} placeholder="Cerca prodotto o codice…" label="Cerca prodotto" /></span>}
        />
        <CardContent>
          <div className="no-print" style={{ maxWidth: 200, marginBottom: 10 }}><Select label="Ordina prodotti" size="sm" value={sortProducts} onChange={setSortProducts} options={[{ value: "catalogo", label: "Catalogo" }, { value: "nome", label: "Nome" }, { value: "codice", label: "Codice" }]} /></div>
          <div className="no-print" style={{ marginBottom: 10, overflowX: "auto" }}>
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
          <div className="f-table-wrap f-prod-scroll">
            <ContextMenu
              aria-label="Azioni sul prodotto"
              items={(t) => {
                const i = Number(t.closest<HTMLElement>("[data-row]")?.dataset.row ?? -1)
                const p = PRODUCTS[i]
                if (!p) return []
                const [code, name] = p
                const n = parseFloat(peds[i]) || 0
                const set = (v: number) => setPeds((ps) => ps.map((x, j) => (j === i ? (v > 0 ? String(v) : "") : x)))
                const ty = productType(name)
                return [
                  { label: "Una pedana in più", onSelect: () => set(n + 1) },
                  { label: "Una pedana in meno", disabled: n < 1, onSelect: () => set(n - 1) },
                  { label: "Svuota questa riga", icon: Delete02Icon, disabled: !n, onSelect: () => set(0) },
                  { label: `Mostra solo ${TYPE_LABEL(ty)}`, divider: true, disabled: filter === ty, onSelect: () => setFilter(ty) },
                  { label: "Copia il codice", disabled: !code, onSelect: () => copy(code, "Codice") },
                ]
              }}
            >
            <table className="f-table f-prod">
              <colgroup>
                <col />
                <col style={{ width: 96 }} />
                <col style={{ width: 88 }} />
                <col style={{ width: 88 }} />
                <col style={{ width: 88 }} />
                <col style={{ width: 96 }} />
              </colgroup>
              <thead>
                <tr>
                  <th>Prodotto</th>
                  <th className="n">Pedane</th>
                  <th className="n">Cart./ped.</th>
                  <th className="n">Cartoni</th>
                  <th className="n">Pezzi</th>
                  <th className="n">Litri</th>
                </tr>
              </thead>
              <tbody>
                {productIndices.map((i) => {
                  const [code, name, cpp] = PRODUCTS[i]
                  const x = ls[i]
                  return (
                    // le righe filtrate restano nella pagina, nascoste: pedane e stampa non si perdono
                    <tr key={i} data-row={i} data-zero={!x.ped || undefined} data-off={!shown(i) || undefined}>
                      <td className="wrap">
                        <div className="f-cell-name" style={{ flexWrap: "wrap" }}>
                          <span style={{ fontWeight: x.ped ? 500 : undefined, color: x.ped ? "var(--f-ink)" : undefined }} title={name}>{name}</span>
                          {code && <span className="f-muted f-num" style={{ fontSize: 12 }}>{code}</span>}
                          <span className="no-print"><TypeTag t={productType(name)} /></span>
                          {odd(i) && <span className="no-print"><Tip tip={`${nf.format(x.ped)} pedane: ${odd(i)}. Controlla prima di salvare.`} wrap><Badge tone="warning" dot>insolito</Badge></Tip></span>}
                        </div>
                      </td>
                      <td className="n">
                        <input
                          type="number"
                          min={0}
                          step="any"
                          inputMode="decimal"
                          aria-label={`Pedane di ${name}`}
                          value={peds[i]}
                          onChange={(e) => setPeds((p) => p.map((v, j) => (j === i ? e.target.value : v)))}
                        />
                      </td>
                      <td className="n">{nf.format(cpp)}</td>
                      <td className="n">{nf.format(x.cart)}</td>
                      <td className="n">{nf.format(x.pezzi)}</td>
                      <td className="n">{nf.format(x.litri)}</td>
                    </tr>
                  )
                })}
              </tbody>
              <tfoot>
                <tr>
                  <td>Totale</td>
                  <td className="n">{nf.format(tot("ped"))}</td>
                  <td />
                  <td className="n">{nf.format(tot("cart"))}</td>
                  <td className="n">{nf.format(tot("pezzi"))}</td>
                  <td className="n">{nf.format(litri)}</td>
                </tr>
              </tfoot>
            </table>
            </ContextMenu>
            {!matches && <EmptyState bare icon={Search01Icon} title="Nessun prodotto trovato" text="Cambia la ricerca o il tipo." />}
          </div>
        </CardContent>
      </section>

      <section className="f-order-step no-print" id="order-step-4" tabIndex={-1} data-inactive={activeStep !== 4 || undefined}>
          <CardHeader title="4. Riepilogo dell'ordine" description="Controlla cliente, consegna e quantità prima di scrivere nel file Excel." />
          <CardContent>
            {productsReady ? (
              <div className="f-order-summary__grid">
                <div className="f-order-summary__details">
                  <dl>
                    <div><dt>Cliente</dt><dd>{orderName}</dd></div>
                    <div><dt>Data ordine</dt><dd>{new Date(`${date}T12:00:00`).toLocaleDateString("it-IT")}</dd></div>
                    <div><dt>Consegna</dt><dd>{delivery ? new Date(`${delivery}T12:00:00`).toLocaleDateString("it-IT") : "Non indicata"}</dd></div>
                    <div><dt>Numero ordine</dt><dd>{number.trim() || "Non indicato"}</dd></div>
                  </dl>
                  <div className="f-muted">{where}</div>
                </div>
                <div className="f-order-summary__products">
                  <div className="f-order-summary__label">Prodotti</div>
                  <ul>
                    {selectedLines.map((line) => (
                      <li key={`${line.code}-${line.name}`}>
                        <span>{line.name}<small>{nf.format(line.ped)} ped. · {nf.format(line.cart)} cart.</small></span>
                        <b>{nf.format(line.litri)} L</b>
                      </li>
                    ))}
                  </ul>
                  <div className="f-order-summary__total"><span>Totale ordine</span><strong>{nf.format(litri)} L</strong></div>
                </div>
              </div>
            ) : null}
            {productsReady && <div className="f-order-summary__actions no-print">
              <div className="f-muted">Prima del salvataggio viene creata automaticamente una copia di sicurezza.</div>
              <Tip tip="Scrive l'ordine nel file Excel, dopo una copia di sicurezza" shortcut="⌘S">
              <Button
                size="lg"
                disabled={!productsReady}
                loading={state === "saving"}
                icon={<Icon icon={state === "done" ? Tick02Icon : FloppyDiskIcon} />}
                onClick={save}
              >
                {state === "saving" ? "Salvataggio…" : state === "done" ? "Fatto!" : "Salva nell'Excel"}
              </Button>
              </Tip>
            </div>}
            {!productsReady && <Button disabled={state === "saving"} onClick={() => { setMsg(null); jumpTo(1) }}>Nuovo ordine</Button>}
            {msg && (
              <div className="f-msg" data-kind={msg.kind} role="status">
                <p>{msg.text}</p>
                {msg.id && (
                  <span className="f-row">
                    <Tip tip="Toglie questo ordine dal file Excel"><Button size="sm" variant="secondary" icon={<Icon icon={Undo02Icon} />} onClick={() => cancel(msg.id!)}>Annulla</Button></Tip>
                  </span>
                )}
              </div>
            )}
          </CardContent>
      </section>
      {!msg?.id && (
        <CardContent className="f-order-navigation no-print">
          {activeStep > 1 && (
            <Button variant="secondary" disabled={state === "saving"} onClick={() => jumpTo(activeStep - 1)}>Indietro</Button>
          )}
          {activeStep < 4 && (
            <Button
              className="f-order-navigation__next"
              size="lg"
              iconRight={<Icon icon={ArrowRight01Icon} />}
              disabled={activeStep >= availableStep}
              onClick={() => jumpTo(activeStep + 1)}
            >
              Continua
            </Button>
          )}
        </CardContent>
      )}
      </Card>
      <Dialog open={draftsOpen} onOpenChange={setDraftsOpen} title="Bozze degli ordini" description="Salva più ordini su questo computer e riprendili quando vuoi." size="md" closeLabel="Chiudi">
        <div className="f-stack">
          <TextField label="Nome della bozza" value={draftName} onChange={(e) => setDraftName(e.target.value)} placeholder="Es. ordine Bar Roma" />
          <Button size="sm" disabled={!dirty || !draftName.trim()} onClick={() => { try { const next = [...drafts, { id: crypto.randomUUID(), nome: draftName.trim(), key: dkey, data: draft, savedAt: new Date().toISOString() }]; saveBozzeSalvate(next); setDrafts(next); setDraftName(""); toast.success("Bozza salvata.") } catch { toast.error("Non riesco a salvare la bozza.") } }}>Salva questa bozza</Button>
          <ul className="f-list">{drafts.filter(x => x.key === dkey).map(x => <li key={x.id}><span className="f-grow">{x.nome}<br /><small className="f-muted">{new Date(x.savedAt).toLocaleString("it-IT")}</small></span><Button size="sm" variant="secondary" onClick={async () => { if (dirty && !(await confirm({ title: "Aprire la bozza?", text: "Il modulo corrente verrà sostituito. Salvalo prima come bozza se vuoi conservarlo.", ok: "Apri bozza" }))) return; fill(x.data); setDraftsOpen(false) }}>Apri</Button><Button size="sm" variant="ghost" onClick={async () => { if (!(await confirm({ title: "Eliminare la bozza?", text: `Vuoi eliminare ${x.nome}?`, ok: "Elimina", danger: true }))) return; try { const next = drafts.filter(d => d.id !== x.id); saveBozzeSalvate(next); setDrafts(next) } catch { toast.error("Non riesco a eliminare la bozza.") } }}>Elimina</Button></li>)}</ul>
        </div>
      </Dialog>
    </div>
  )
}
