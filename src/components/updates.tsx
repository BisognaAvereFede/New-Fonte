import * as React from "react"
import { Button } from "@/components/ui/button"

type UpdateState = { version: string; status: "idle" | "checking" | "downloading" | "current" | "ready" | "error" | "unavailable"; availableVersion?: string; percent?: number }
type UpdatesAPI = { getState(): Promise<UpdateState>; check(): Promise<UpdateState>; install(): Promise<void>; subscribe(callback: (state: UpdateState) => void): () => void }
declare global { interface Window { fonteUpdates?: UpdatesAPI } }

export function UpdatesSettings() {
  const [state, setState] = React.useState<UpdateState | null>(null)
  React.useEffect(() => {
    const api = window.fonteUpdates
    if (!api) return
    let active = true
    const unsubscribe = api.subscribe((value) => { if (active) setState(value) })
    void api.getState().then((value) => { if (active) setState(value) })
    return () => { active = false; unsubscribe() }
  }, [])
  if (!window.fonteUpdates || !state) return null
  const descriptions: Record<UpdateState["status"], string> = {
    idle: "Ricerca automatica all'avvio e ogni 6 ore.",
    checking: "Ricerca aggiornamenti in corso…",
    downloading: `Download della versione ${state.availableVersion ?? ""}: ${state.percent ?? 0}%`,
    current: "Fonte è aggiornata.",
    ready: `Versione ${state.availableVersion ?? ""} pronta. Riavvia per installarla.`,
    error: "Impossibile controllare gli aggiornamenti. Verifica la connessione e riprova.",
    unavailable: "Aggiornamenti disponibili nella versione installata.",
  }
  return <li>
    <div className="f-grow" aria-live="polite">
      <div style={{ fontWeight: 500 }}>Aggiornamenti · {state.version}</div>
      <div className="f-muted">{descriptions[state.status]}</div>
    </div>
    {state.status === "ready"
      ? <Button size="sm" variant="secondary" onClick={() => void window.fonteUpdates?.install()}>Riavvia e aggiorna</Button>
      : <Button size="sm" variant="secondary" disabled={["checking", "downloading", "unavailable"].includes(state.status)} onClick={() => void window.fonteUpdates?.check()}>Controlla</Button>}
  </li>
}
