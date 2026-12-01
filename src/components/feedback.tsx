// Toast e conferme. AffectUI gratuito non ha il Toaster (solo Pro): i toast sono fatti qui con i token AffectUI.
// Le conferme usano l'AlertDialog di AffectUI.
import * as React from "react"
import { Alert02Icon, CheckmarkCircle02Icon, Cancel01Icon } from "@hugeicons/core-free-icons"
import { AlertDialog } from "@/components/ui/dialog"
import { IconButton } from "@/components/ui/icon-button"
import { Icon } from "@/components/icon"

type Toast = { id: number; kind: "ok" | "err"; text: string }
let push: (t: Toast) => void = () => {}
let n = 0
export const toast = {
  success: (text: string) => push({ id: ++n, kind: "ok", text }),
  error: (text: string) => push({ id: ++n, kind: "err", text }),
}

export function Toaster() {
  const [list, setList] = React.useState<Toast[]>([])
  const close = React.useCallback((id: number) => setList((l) => l.filter((t) => t.id !== id)), [])
  React.useEffect(() => {
    push = (t) => {
      setList((l) => [...l.slice(-2), t])
      setTimeout(() => close(t.id), t.kind === "err" ? 9000 : 5000)
    }
    return () => {
      push = () => {}
    }
  }, [close])
  return (
    <div className="f-toasts" aria-live="polite">
      {list.map((t) => (
        <div key={t.id} className="f-toast" data-kind={t.kind} role={t.kind === "err" ? "alert" : "status"}>
          <Icon icon={t.kind === "ok" ? CheckmarkCircle02Icon : Alert02Icon} size={18} />
          <p>{t.text}</p>
          <IconButton icon={Cancel01Icon} label="Chiudi" size="sm" onClick={() => close(t.id)} />
        </div>
      ))}
    </div>
  )
}

export type ConfirmOpts = { title: string; text: string; ok: string; no?: string; danger?: boolean }
export type Confirm = (o: ConfirmOpts) => Promise<boolean>
type Ask = ConfirmOpts & { done: (v: boolean) => void }
let ask: (a: Ask) => void = (a) => a.done(false)

// Conferma sempre in un dialogo: confirm({ title, text, ok }) → true se l'utente conferma.
export const confirm: Confirm = (o) => new Promise((done) => ask({ ...o, done }))

export function ConfirmHost() {
  const [cur, setCur] = React.useState<Ask | null>(null)
  const [open, setOpen] = React.useState(false)
  React.useEffect(() => {
    ask = (a) => {
      setCur(a)
      setOpen(true)
    }
  }, [])
  const end = (v: boolean) => {
    cur?.done(v)
    setOpen(false)
  }
  return (
    <AlertDialog
      open={open}
      onOpenChange={(o) => !o && setOpen(false)}
      title={cur?.title ?? ""}
      description={<span style={{ whiteSpace: "pre-line" }}>{cur?.text}</span>}
      confirmLabel={cur?.ok}
      cancelLabel={cur?.no ?? "Indietro"}
      danger={cur?.danger}
      onConfirm={() => end(true)}
      onCancel={() => end(false)}
    />
  )
}
