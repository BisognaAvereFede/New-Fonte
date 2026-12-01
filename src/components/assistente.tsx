// Installazione dell'assistente AI (simulata): riga delle Impostazioni e finestra di primo avvio.
import { Delete02Icon, Download04Icon } from "@hugeicons/core-free-icons"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { Icon } from "@/components/icon"
import { Bar, Tip } from "@/components/kit"
import { confirm, toast } from "@/components/feedback"
import { disinstalla, installa, nonOra, useAssistente } from "@/lib/assistente"

const fatto = () => toast.success("Anteprima di Nami attivata.")
export const avvia = () => installa(fatto)

export function Avanzamento({ progress }: { progress: number }) {
  return <Bar label="Installazione in corso…" value={progress} max={100} color="var(--aui-blue, #2563eb)" right={`${progress}%`} />
}

// Riga "Assistente AI" dentro Impostazioni
export function AssistenteSettings() {
  const { installed, progress } = useAssistente()
  const remove = async () => {
    const ok = await confirm({ title: "Disattivare Nami?", text: `Puoi riattivare l’anteprima di Nami quando vuoi dalle Impostazioni.`, ok: "Disinstalla", danger: true })
    if (ok) (disinstalla(), toast.success("Anteprima di Nami disattivata."))
  }
  return (
    <li style={{ flexWrap: "wrap" }}>
      <div className="f-grow">
        <div style={{ fontWeight: 500, display: "flex", gap: 8, alignItems: "center" }}>
          Nami
          <Badge tone={installed ? "success" : "neutral"} dot>{installed ? "Anteprima attiva" : "Non attiva"}</Badge>
        </div>
        <div className="f-muted">{installed ? "Installazione simulata: il modello AI non è ancora disponibile" : "Anteprima facoltativa, senza download"}</div>
      </div>
      {installed ? (
        <Tip tip="Disattiva l’anteprima"><Button size="sm" variant="secondary" icon={<Icon icon={Delete02Icon} />} onClick={remove}>Disinstalla</Button></Tip>
      ) : (
        <Tip tip="Prova: niente download vero"><Button size="sm" variant="secondary" icon={<Icon icon={Download04Icon} />} loading={progress != null} onClick={avvia}>Installa</Button></Tip>
      )}
      {progress != null && <div style={{ flexBasis: "100%" }}><Avanzamento progress={progress} /></div>}
    </li>
  )
}

// Al primo avvio chiede una volta sola se installarlo
export function PrimoAvvio() {
  const { asked, progress } = useAssistente()
  const open = !asked
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && progress == null && nonOra()}
      title="Vuoi attivare Nami?"
      description={`L’installazione è simulata: il modello AI non è ancora disponibile. Puoi attivare o disattivare l’anteprima dalle Impostazioni.`}
      size="sm"
      closeLabel="Chiudi"
      footer={
        <>
          <Button variant="secondary" disabled={progress != null} onClick={nonOra}>Non ora</Button>
          <Button variant="primary" icon={<Icon icon={Download04Icon} />} loading={progress != null} onClick={avvia}>Installa</Button>
        </>
      }
    >
      {progress != null ? <Avanzamento progress={progress} /> : <p className="f-muted">Ti aiuta a preparare ordini e riepiloghi. Non salva mai niente nell'Excel da solo: controlli e salvi sempre tu.</p>}
    </Dialog>
  )
}
