// Installazione facoltativa del modello locale.
import { Delete02Icon, Download04Icon } from "@hugeicons/core-free-icons"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { Icon } from "@/components/icon"
import { Bar, Tip } from "@/components/kit"
import { confirm, toast } from "@/components/feedback"
import { annullaInstallazione, disinstalla, installa, nonOra, useAssistente } from "@/lib/assistente"

const fatto = () => toast.success("Nami è pronta sul computer.")
export const avvia = () => { void installa(fatto) }

export function Avanzamento({ progress }: { progress: number }) {
  return <Bar label="Download componente del modello…" value={progress} max={100} color="var(--aui-blue, #2563eb)" right={`${progress}%`} />
}

// Riga "Assistente AI" dentro Impostazioni
export function AssistenteSettings() {
  const { installed, enabled, progress, status, error } = useAssistente()
  const remove = async () => {
    const ok = await confirm({ title: "Disattivare Nami?", text: `Il modello resta in Ollama perché potrebbe essere usato da altre app. Puoi riattivare Nami in seguito.`, ok: "Disattiva" })
    if (ok) (disinstalla(), toast.success("Nami disattivata in Fonte."))
  }
  return (
    <li style={{ flexWrap: "wrap" }}>
      <div className="f-grow">
        <div style={{ fontWeight: 500, display: "flex", gap: 8, alignItems: "center" }}>
          Nami
          <Badge tone={installed ? "success" : "neutral"} dot>{installed ? "Attiva" : enabled ? "Non disponibile" : "Non attiva"}</Badge>
        </div>
        <div className="f-muted">{installed ? "Qwen3 4B locale tramite Ollama" : error || "Richiede Ollama avviato e il download del modello (circa 2,5 GB)."}</div>
        {status === "offline" && <a href="https://ollama.com/download/windows" target="_blank" rel="noreferrer">Scarica Ollama per Windows</a>}
      </div>
      {enabled ? (
        <span style={{ display: "flex", gap: 8 }}>
          {!installed && <Button size="sm" variant="secondary" loading={progress != null} onClick={avvia}>Riprova</Button>}
          <Tip tip="Disattiva Nami in Fonte"><Button size="sm" variant="secondary" icon={<Icon icon={Delete02Icon} />} disabled={progress != null} onClick={remove}>Disattiva</Button></Tip>
        </span>
      ) : (
        <Tip tip="Scarica il modello in Ollama"><Button size="sm" variant="secondary" icon={<Icon icon={Download04Icon} />} loading={progress != null} onClick={avvia}>Attiva</Button></Tip>
      )}
      {progress != null && <div style={{ flexBasis: "100%" }}><Avanzamento progress={progress} /><Button size="sm" variant="ghost" onClick={() => void annullaInstallazione()}>Annulla download</Button></div>}
    </li>
  )
}

// Al primo avvio chiede una volta sola se installarlo
export function PrimoAvvio() {
  const { asked, progress, error, status } = useAssistente()
  const open = !asked
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && progress == null && nonOra()}
      title="Vuoi attivare Nami?"
      description="Nami usa Qwen3 4B in locale tramite Ollama. Il download facoltativo del modello richiede circa 2,5 GB."
      size="sm"
      closeLabel="Chiudi"
      footer={
        <>
          <Button variant="secondary" disabled={progress != null} onClick={nonOra}>Non ora</Button>
          <Button variant="primary" icon={<Icon icon={Download04Icon} />} loading={progress != null} onClick={avvia}>Installa</Button>
        </>
      }
    >
      {progress != null ? <><Avanzamento progress={progress} /><Button variant="ghost" size="sm" onClick={() => void annullaInstallazione()}>Annulla download</Button></> : <p className="f-muted">{error || "I dati usati nelle risposte restano sul computer. Verifica le risposte: Nami non salva ordini nell'Excel."} {status === "offline" && <a href="https://ollama.com/download/windows" target="_blank" rel="noreferrer">Scarica Ollama per Windows</a>}</p>}
    </Dialog>
  )
}
