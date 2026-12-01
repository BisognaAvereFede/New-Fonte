// Riepilogo del mese per il venditore: testo da copiare (WhatsApp / email) e foglio A4 da stampare.
// Fonte non invia niente: l'utente copia o stampa.
import * as React from "react"
import { createPortal } from "react-dom"
import { Copy01Icon, PrinterIcon, Tick02Icon } from "@hugeicons/core-free-icons"
import { Button } from "@/components/ui/button"
import { PageSectionHeader } from "@/components/page-section"
import { Icon } from "@/components/icon"
import { toast } from "@/components/feedback"
import { L, Tip, pct } from "@/components/kit"
import { monthOf, totals, type Kam } from "@/lib/analitico"
import type { PageProps } from "@/pages/types"

function summary(k: Kam, month: string) {
  const t = totals(k.clients)
  const top = [...k.clients].sort((a, b) => b.stima - a.stima || b.cons - a.cons).slice(0, 5)
  return { month, kam: k.name, t, fams: k.famNames, top }
}
type Summary = ReturnType<typeof summary>

// *…* = grassetto su WhatsApp; nell'email resta leggibile.
function toText(s: Summary) {
  const { t } = s
  return [
    `*Riepilogo ${s.month} · ${s.kam}*`,
    "",
    `Consuntivo: ${L(t.cons)}`,
    `Stima di chiusura: ${L(t.stima)} (${pct(t.vs25)} vs 2025)`,
    `2025: ${L(t.y25)}`,
    ...(t.budget ? [`Budget: ${L(t.budget)} (stima ${pct(t.vsBudget)} vs budget)`] : []),
    "",
    "*Ordini per settimana*",
    ...t.weeks.map((w, i) => `Sett. ${i + 1}: ${L(w)}`),
    "",
    "*Stima per famiglia*",
    ...s.fams.map((f, i) => `${f}: ${L(t.fams[i])}`),
    "",
    "*Clienti principali (stima di chiusura)*",
    ...s.top.map((c, i) => `${i + 1}. ${c.name}: ${L(c.stima)} (consuntivo ${L(c.cons)})`),
  ].join("\n")
}

function Row({ label, value, note, strong }: { label: string; value: string; note?: string; strong?: boolean }) {
  return (
    <li style={{ justifyContent: "space-between" }}>
      <span className="f-muted">{label}</span>
      <span className="f-num" style={{ fontWeight: strong ? 600 : undefined, textAlign: "right" }}>
        {value}
        {note && <span className="f-muted" style={{ marginLeft: 8, fontWeight: 400 }}>{note}</span>}
      </span>
    </li>
  )
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section style={{ breakInside: "avoid" }}>
      <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 2 }}>{title}</h3>
      <ul className="f-list">{children}</ul>
    </section>
  )
}

// Il foglio: uguale nell'anteprima e nella stampa.
function Sheet({ s, file }: { s: Summary; file: string }) {
  const { t } = s
  return (
    <div className="f-stack" style={{ gap: 20 }}>
      <header style={{ borderBottom: "1px solid var(--f-line)", paddingBottom: 12 }}>
        <h2 style={{ fontSize: 22, lineHeight: "28px", fontWeight: 600 }}>Riepilogo {s.month}</h2>
        <p className="f-muted">{s.kam} · {file}</p>
      </header>
      <Block title="Totali del mese">
        <Row label="Consuntivo" value={L(t.cons)} strong />
        <Row label="Stima di chiusura" value={L(t.stima)} note={`${pct(t.vs25)} vs 2025`} strong />
        <Row label="2025" value={L(t.y25)} />
        {t.budget > 0 && <Row label="Budget" value={L(t.budget)} note={`stima ${pct(t.vsBudget)}`} />}
      </Block>
      <div className="f-grid f-grid--2">
        <Block title="Ordini per settimana">
          {t.weeks.map((w, i) => (
            <Row key={i} label={`Sett. ${i + 1}`} value={L(w)} />
          ))}
        </Block>
        <Block title="Stima per famiglia">
          {s.fams.map((f, i) => (
            <Row key={f + i} label={f} value={L(t.fams[i])} />
          ))}
        </Block>
      </div>
      <Block title="Clienti principali (stima di chiusura)">
        {s.top.map((c, i) => (
          <Row key={c.name} label={`${i + 1}. ${c.name}`} value={L(c.stima)} note={`cons. ${L(c.cons)}`} />
        ))}
      </Block>
      <p className="f-muted" style={{ fontSize: 12 }}>Fatto con Fonte il {new Date().toLocaleDateString("it-IT")}</p>
    </div>
  )
}

export function Riepilogo({ fonte }: PageProps) {
  const [copied, setCopied] = React.useState(false)
  const file = fonte.file!
  const k = file.kams[fonte.kam]
  const s = summary(k, monthOf(file.name, file.lastModified)?.label ?? file.name)
  const text = toText(s)

  const copy = async () => {
    let ok = await navigator.clipboard?.writeText(text).then(() => true, () => false)
    if (!ok) {
      // ripiego per i browser che negano gli appunti
      const ta = document.createElement("textarea")
      ta.value = text
      ta.style.position = "fixed"
      ta.style.opacity = "0"
      document.body.append(ta)
      ta.select()
      ok = document.execCommand("copy")
      ta.remove()
    }
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
      toast.success("Riepilogo copiato: incollalo in WhatsApp o nell'email.")
    } else toast.error("Non riesco a copiare. Seleziona il testo e copialo a mano.")
  }
  const doPrint = () => {
    document.body.dataset.print = "sheet"
    addEventListener("afterprint", () => delete document.body.dataset.print, { once: true })
    print()
  }

  return (
    <>
      <section className="f-section">
        <PageSectionHeader
          title="Riepilogo da condividere"
          description={'"Copia" prepara il testo per WhatsApp o email; "Stampa" fa un foglio A4 (anche PDF). Fonte non invia niente.'}
        />
        <div>
          <div className="f-stack" style={{ gap: 16 }}>
            <div className="f-row">
              <Tip tip="Copia il testo da incollare in WhatsApp o nell'email"><Button icon={<Icon icon={copied ? Tick02Icon : Copy01Icon} />} onClick={copy}>{copied ? "Copiato" : "Copia"}</Button></Tip>
              <Tip tip="Stampa il foglio A4 o salvalo in PDF"><Button variant="secondary" icon={<Icon icon={PrinterIcon} />} onClick={doPrint}>Stampa / PDF</Button></Tip>
            </div>
            <div>
              <Sheet s={s} file={file.name} />
            </div>
          </div>
        </div>
      </section>
      {createPortal(
        <div id="f-print">
          <Sheet s={s} file={file.name} />
        </div>,
        document.body
      )}
    </>
  )
}
