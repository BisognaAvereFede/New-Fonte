import * as React from "react"
import { AiMagicIcon, ArrowLeft01Icon, ArrowRight01Icon, Download04Icon, FileImportIcon, FolderOpenIcon, ImageUploadIcon } from "@hugeicons/core-free-icons"
import { Avatar } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { TextField } from "@/components/ui/text-field"
import { Icon } from "@/components/icon"
import { Logo } from "@/components/logo"
import { BackupRestore } from "@/components/updates"
import { Avanzamento } from "@/components/assistente"
import { AI_SIZE, annullaInstallazione, installa, nonOra, useAssistente } from "@/lib/assistente"
import { completeOnboarding, getProfileName, getProfilePhoto, photoFromFile, setProfileName, setProfilePhoto } from "@/lib/profile"
import type { Fonte } from "@/hooks/use-fonte"

type Step = 1 | 2 | 3
type Source = "folder" | "file" | null

export function Onboarding({ fonte, onComplete, replay = false }: { fonte: Fonte; onComplete: () => void; replay?: boolean }) {
  const [step, setStep] = React.useState<Step>(1)
  const [name, setName] = React.useState(getProfileName)
  const [photo, setPhoto] = React.useState(getProfilePhoto)
  const [error, setError] = React.useState("")
  const [source, setSource] = React.useState<Source>(null)
  const { installed, progress, error: aiError, status: aiStatus } = useAssistente()
  const photoInput = React.useRef<HTMLInputElement>(null)
  const fileInput = React.useRef<HTMLInputElement>(null)
  const hasFolder = !!window.fonteFiles || "showDirectoryPicker" in window

  React.useEffect(() => {
    if (step === 2 && source && fonte.file && !fonte.loading && !fonte.error) { setSource(null); setStep(3) }
  }, [fonte.dir, fonte.file, source, step])

  const finish = React.useCallback(() => {
    if (!completeOnboarding()) { setError("Non riesco a salvare la configurazione. Controlla lo spazio disponibile e riprova."); return }
    setError("")
    onComplete()
  }, [onComplete])

  const saveProfile = () => {
    const trimmed = name.trim()
    if (!trimmed) return setError("Scrivi il nome che vuoi vedere nell'app.")
    if (!setProfileName(trimmed)) return setError("Non riesco a salvare il profilo. Controlla lo spazio disponibile e riprova.")
    setName(trimmed)
    setError("")
    setStep(2)
  }
  const pickPhoto = async (file: File | undefined) => {
    if (!file) return
    try {
      const next = await photoFromFile(file)
      if (!setProfilePhoto(next)) throw new Error("Non c'è spazio per salvare la foto.")
      setPhoto(next)
      setError("")
    } catch (e) {
      setError((e as Error).message)
    }
  }
  const chooseFolder = () => {
    setSource("folder")
    void fonte.pickFolder()
  }
  const chooseFile = (file: File | undefined) => {
    if (!file) return
    setSource("file")
    void fonte.importFile(file)
  }

  return (
    <main className="f-onboard">
      <section className="f-onboard__aside" aria-label="Avanzamento configurazione">
        <div className="f-onboard__visual" aria-hidden="true"><Logo markOnly /></div>
        <ol className="f-onboard__steps">
          <li aria-current={step === 1 ? "step" : undefined} data-done={step > 1 || undefined}><b>1</b><span><strong>Il tuo profilo</strong><small>Nome e foto</small></span></li>
          <li aria-current={step === 2 ? "step" : undefined} data-done={step > 2 || undefined}><b>2</b><span><strong>I tuoi file</strong><small>Cartella o file Excel</small></span></li>
          <li aria-current={step === 3 ? "step" : undefined}><b>3</b><span><strong>Nami</strong><small>Installazione facoltativa</small></span></li>
        </ol>
      </section>
      <section className="f-onboard__main">
        {replay && <button className="f-onboard__exit" type="button" onClick={onComplete}>Esci dalla configurazione</button>}
        <div className="f-onboard__card">
          <Logo className="f-onboard__brand" />
          {step === 1 ? (
            <>
              <p className="f-onboard__eyebrow">Passaggio 1 di 3</p>
              <h1>Come vuoi comparire in Fonte?</h1>
              <p className="f-onboard__intro">Questi dati restano soltanto su questo computer.</p>
              <div className="f-onboard__profile">
                <Avatar name={name || "Profilo"} src={photo || undefined} size={40} />
                <input ref={photoInput} type="file" accept="image/*" hidden onChange={(e) => { void pickPhoto(e.target.files?.[0]); e.target.value = "" }} />
                <Button size="sm" variant="secondary" icon={<Icon icon={ImageUploadIcon} />} onClick={() => photoInput.current?.click()}>{photo ? "Cambia foto" : "Aggiungi foto"}</Button>
              </div>
              <TextField autoFocus label="Nome" placeholder="Il tuo nome" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && saveProfile()} error={error || undefined} />
              <div className="f-onboard__footer"><span /><Button iconRight={<Icon icon={ArrowRight01Icon} />} onClick={saveProfile}>Continua</Button></div>
              {!replay && <div style={{ marginTop: 20 }}><BackupRestore /></div>}
            </>
          ) : step === 2 ? (
            <>
              <p className="f-onboard__eyebrow">Passaggio 2 di 3</p>
              <h1>Dove sono i file del mese?</h1>
              <p className="f-onboard__intro">Puoi collegare una cartella per ritrovare automaticamente ogni mese, oppure importare un singolo file Excel.</p>
              <div className="f-onboard__choices">
                <button type="button" className="f-onboard__choice" onClick={chooseFolder} disabled={!hasFolder || fonte.loading}>
                  <Icon icon={FolderOpenIcon} size={22} />
                  <span><strong>Collega una cartella</strong><small>{hasFolder ? "Fonte la ricorderà e troverà i mesi futuri." : "Disponibile in Chrome o Edge."}</small></span>
                </button>
                <button type="button" className="f-onboard__choice" onClick={() => fileInput.current?.click()} disabled={fonte.loading}>
                  <Icon icon={FileImportIcon} size={22} />
                  <span><strong>Importa un file Excel</strong><small>Fonte ne conserva una copia locale per la prossima apertura.</small></span>
                </button>
                <input ref={fileInput} type="file" accept=".xlsx,.xlsm,.xls" hidden onChange={(e) => { chooseFile(e.target.files?.[0]); e.target.value = "" }} />
              </div>
              {source && fonte.loading && <p className="f-onboard__status">Apro i dati…</p>}
              {fonte.error && <p className="f-onboard__status" role="alert">{fonte.error}</p>}
              {fonte.empty && source === "folder" && <p className="f-onboard__status" role="status">{fonte.empty.text}</p>}
              <div className="f-onboard__footer"><Button variant="ghost" icon={<Icon icon={ArrowLeft01Icon} />} onClick={() => setStep(1)}>Indietro</Button>{replay && fonte.file && <Button variant="secondary" onClick={() => { setSource(null); setStep(3) }}>Usa il file attuale</Button>}</div>
            </>
          ) : (
            <>
              <p className="f-onboard__eyebrow">Passaggio 3 di 3</p>
              <h1>Vuoi aggiungere Nami?</h1>
              <p className="f-onboard__intro">Nami usa Qwen3 4B sul tuo computer per aiutarti con ordini e riepiloghi. Richiede Ollama avviato; i dati restano in locale.</p>
              <div className="f-onboard__ai">
                <span><Icon icon={AiMagicIcon} size={22} /></span>
                <div><strong>Nami locale</strong><small>{installed ? "Nami è attiva." : `Facoltativo · download del modello ${AI_SIZE}`}</small></div>
              </div>
              {progress != null && <Avanzamento progress={progress} />}
              {progress != null && <Button variant="ghost" size="sm" onClick={() => void annullaInstallazione()}>Annulla download</Button>}
              {aiError && <p className="f-onboard__status" role="alert">{aiError} {aiStatus === "offline" && <a href="https://ollama.com/download/windows" target="_blank" rel="noreferrer">Scarica Ollama per Windows</a>}</p>}
              {error && <p className="f-onboard__status" role="alert">{error}</p>}
              <div className="f-onboard__footer">
                <Button variant="ghost" icon={<Icon icon={ArrowLeft01Icon} />} disabled={progress != null} onClick={() => setStep(2)}>Indietro</Button>
                {installed ? (
                  <Button iconRight={<Icon icon={ArrowRight01Icon} />} onClick={finish}>Apri Fonte</Button>
                ) : (
                  <span className="f-onboard__actions"><Button variant="secondary" disabled={progress != null} onClick={() => (nonOra(), finish())}>Non ora</Button><Button icon={<Icon icon={Download04Icon} />} loading={progress != null} onClick={() => installa(finish)}>Installa</Button></span>
                )}
              </div>
            </>
          )}
        </div>
      </section>
    </main>
  )
}
