import * as React from "react"
import { Button } from "@/components/ui/button"
import { makeConfiguredBackup, makeUpdateBackup, restoreUpdateBackup, validateUpdateBackup, type UpdateBackup } from "@/lib/update-backup"
import { backupProblem } from "@/lib/backup-error"

type UpdateState = { version: string; status: "idle" | "checking" | "downloading" | "current" | "ready" | "error" | "unavailable"; availableVersion?: string; percent?: number }
type UpdatesAPI = { getState(): Promise<UpdateState>; check(): Promise<UpdateState>; install(snapshot: UpdateBackup): Promise<void>; openBackups(): Promise<void>; chooseBackup(): Promise<unknown>; saveBeforeRestore(snapshot: UpdateBackup): Promise<void>; saveBackup(snapshot: UpdateBackup): Promise<void>; subscribe(callback: (state: UpdateState) => void): () => void }
declare global { interface Window { fonteUpdates?: UpdatesAPI } }

export function BackupRestore() {
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState("")
  if (!window.fonteUpdates) return null
  const restore = async () => {
    setBusy(true); setError("")
    try {
      const selected = await window.fonteUpdates!.chooseBackup()
      if (selected === null) return
      const data = validateUpdateBackup(selected)
      if (!window.confirm("Ripristinare questa copia? Profilo, impostazioni, note e storico ordini presenti nella copia sostituiranno i valori attuali. Prima verrà salvata una copia dei dati attuali. I file Excel e le cartelle non vengono modificati; su un altro computer dovrai ricollegare la cartella dei file.")) return
      await window.fonteUpdates!.saveBeforeRestore(await makeUpdateBackup())
      await restoreUpdateBackup(data)
      window.location.reload()
    } catch { setError("Ripristino non completato: potrebbe essere parziale. Riapri Fonte e, se necessario, ripristina la copia salvata prima del ripristino.") }
    finally { setBusy(false) }
  }
  return <div><Button size="sm" variant="secondary" disabled={busy} onClick={() => void restore()}>{busy ? "Ripristino…" : "Ripristina copia di Fonte"}</Button>{error && <div className="f-muted" role="alert">{error}</div>}</div>
}

export function UpdatesSettings() {
  const [state, setState] = React.useState<UpdateState | null>(null)
  const [backupBusy, setBackupBusy] = React.useState(false)
  const [backupError, setBackupError] = React.useState("")
  const [backupMessage, setBackupMessage] = React.useState("")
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
      <div className="f-muted">{backupBusy ? "Salvataggio e verifica della copia di sicurezza…" : descriptions[state.status]}</div>
      {backupError && <div role="alert" className="f-muted">{backupError}</div>}
      {!backupError && backupMessage && <div role="status" className="f-muted">{backupMessage}</div>}
      <div className="f-muted">La copia include profilo, impostazioni, note e ordini. I file Excel e le loro copie restano nelle cartelle originali.</div>
      <button type="button" className="f-link f-muted" onClick={() => void window.fonteUpdates?.openBackups().catch(() => setBackupError("Impossibile aprire la cartella delle copie."))}>Apri cartella delle copie</button>
      <div style={{ marginTop: 8, display: "flex", flexWrap: "wrap", gap: 8 }}>
        <Button size="sm" variant="secondary" disabled={backupBusy} onClick={() => { void (async () => { setBackupBusy(true); setBackupError(""); setBackupMessage(""); let stage: "lettura" | "salvataggio" = "lettura"; try { const snapshot = await makeConfiguredBackup(); stage = "salvataggio"; await window.fonteUpdates!.saveBackup(snapshot); setBackupMessage("Copia di Fonte salvata e verificata su questo computer.") } catch (error) { setBackupError(backupProblem(error, stage)) } finally { setBackupBusy(false) } })() }}>Crea copia ora</Button>
        <BackupRestore />
      </div>
    </div>
    {state.status === "ready"
      ? <Button size="sm" variant="secondary" disabled={backupBusy} onClick={() => { void (async () => { setBackupBusy(true); setBackupError(""); let stage: "lettura" | "salvataggio" = "lettura"; try { const snapshot = await makeConfiguredBackup(); stage = "salvataggio"; await window.fonteUpdates!.install(snapshot) } catch (error) { setBackupError(`Aggiornamento non installato. ${backupProblem(error, stage)}`); setBackupBusy(false) } })() }}>Riavvia e aggiorna</Button>
      : <Button size="sm" variant="secondary" disabled={["checking", "downloading", "unavailable"].includes(state.status)} onClick={() => void window.fonteUpdates?.check()}>Controlla</Button>}
  </li>
}
