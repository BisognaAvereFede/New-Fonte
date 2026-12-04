// Stato di Fonte: cartella dei file mensili, mesi trovati, file aperto, venditore scelto.
// Stesso comportamento di old/app.js (start, openFolder, pickFolder, importFile, openMonth).
import * as React from "react"
import { toast, type Confirm } from "@/components/feedback"
import { DEFAULT_KAM, groupByMonth, monthOf, readKams, type Kams, type Month, type MonthFile } from "@/lib/analitico"
import { loadFolder, loadOpenFile, saveFolder, saveOpenFile } from "@/lib/storage"
import { getDefaultKam } from "@/lib/profile"
import { chooseDesktopFolder, restoreDesktopFolder, hasFolderAccess } from "@/lib/desktop-files"

export type OpenFile = { name: string; lastModified: number; kams: Kams }
export type Empty = { title: string; text: string; btn: string; action: () => void }

const HAS_FOLDER = hasFolderAccess()

export function useFonte(confirm: Confirm) {
  const [dir, setDir] = React.useState<FileSystemDirectoryHandle | null>(null)
  const [months, setMonths] = React.useState<Month[]>([])
  const [monthKey, setMonthKey] = React.useState("")
  const [file, setFile] = React.useState<OpenFile | null>(null)
  const [kam, setKam] = React.useState("")
  const [empty, setEmpty] = React.useState<Empty | null>(null)
  const [error, setError] = React.useState("")
  const [loading, setLoading] = React.useState(true)
  const inputRef = React.useRef<HTMLInputElement>(null)
  // per le funzioni asincrone: valori sempre aggiornati
  const live = React.useRef({ dir, months, file, kam })
  React.useEffect(() => {
    live.current = { dir, months, file, kam }
  })

  const showError = React.useCallback((msg: string) => {
    setLoading(false)
    if (live.current.file) return void toast.error(msg) // dashboard già aperta: non nasconderla per un errore d'importazione
    setError(msg)
  }, [])

  // Rende il file letto. Unico punto d'ingresso per cartella, importazione e test.
  const loadBuffer = React.useCallback(
    (buf: ArrayBuffer, name: string, lastModified: number) => {
      try {
        const kams = readKams(buf, name)
        const prev = live.current.kam
        setFile({ name, lastModified, kams })
        const def = getDefaultKam() // venditore predefinito scelto nel menu account, altrimenti Vaccaro
        setKam(kams[prev] ? prev : kams[def] ? def : kams[DEFAULT_KAM] ? DEFAULT_KAM : Object.keys(kams)[0])
        setError("")
        setEmpty(null)
        setLoading(false)
      } catch (e) {
        showError((e as Error).message)
      }
    },
    [showError]
  )

  const openMonth = React.useCallback(
    async (m: Month | undefined) => {
      if (!m) return
      setMonthKey(m.key)
      setLoading(true)
      const f = m.handle ? await m.handle.getFile() : m.file!
      loadBuffer(await f.arrayBuffer(), f.name, f.lastModified)
    },
    [loadBuffer]
  )

  const importClick = React.useCallback(() => inputRef.current?.click(), [])

  const openFolder = React.useCallback(
    async (d: FileSystemDirectoryHandle, selectKey?: string) => {
      setDir(d)
      const files: MonthFile[] = []
      for await (const h of d.values()) {
        if (h.kind === "file" && /\.xls[xm]?$/i.test(h.name)) {
          const f = await (h as FileSystemFileHandle).getFile()
          files.push({ name: h.name, lastModified: f.lastModified, handle: h as FileSystemFileHandle })
        }
      }
      const ms = groupByMonth(files)
      setMonths(ms)
      if (!ms.length) {
        setLoading(false)
        setFile(null)
        return setEmpty({
          title: "Nessun file mensile in questa cartella",
          text: `Nella cartella "${d.name}" non c'è nessun file Excel con il nome di un mese. Importa il file del mese: verrà copiato lì.`,
          btn: "Importa file",
          action: importClick,
        })
      }
      await openMonth(ms.find((m) => m.key === selectKey) ?? ms[0])
    },
    [importClick, openMonth]
  )

  const pickFolder = React.useCallback(async () => {
    try {
      const d = window.fonteFiles ? await chooseDesktopFolder() : await window.showDirectoryPicker({ id: "fonte", mode: "readwrite" })
      if (!d) return
      if (!window.fonteFiles) await saveFolder(d)
      await openFolder(d)
    } catch (e) {
      if ((e as Error).name !== "AbortError") showError("Non riesco ad aprire la cartella: " + (e as Error).message)
    }
  }, [openFolder, showError])

  // Importa: copia il file scelto nella cartella (senza toccare l'originale) e lo apre.
  const importFile = React.useCallback(
    async (f: File | undefined) => {
      if (!f) return
      const mo = monthOf(f.name, f.lastModified)
      if (!mo) return showError(`Nel nome "${f.name}" non trovo il mese (es. "NOVEMBRE …"). Rinomina il file e riprova.`)
      const d = live.current.dir
      if (!d) {
        // senza cartella (Safari/Firefox): lo apre e basta
        const ms = [...live.current.months.filter((m) => m.key !== mo.key), ...groupByMonth([{ name: f.name, lastModified: f.lastModified, file: f }])].sort((a, b) =>
          b.key.localeCompare(a.key)
        )
        setMonths(ms)
        void saveOpenFile(f)
        return openMonth(ms.find((m) => m.key === mo.key))
      }
      try {
        if ((await d.queryPermission({ mode: "readwrite" })) !== "granted" && (await d.requestPermission({ mode: "readwrite" })) !== "granted") return
        const exists = await d.getFileHandle(f.name).then(() => true, () => false)
        if (exists && !(await confirm({ title: "Sostituire il file?", text: `Nella cartella c'è già "${f.name}". Vuoi sostituirlo con quello che stai importando?`, ok: "Sostituisci" })))
          return
        const w = await (await d.getFileHandle(f.name, { create: true })).createWritable()
        await w.write(f)
        await w.close()
        await openFolder(d, mo.key)
      } catch (e) {
        showError(`Non riesco a copiare "${f.name}" nella cartella: ${(e as Error).message}`)
      }
    },
    [confirm, openMonth, showError, openFolder]
  )

  // Dopo un salvataggio: rilegge il file dalla cartella.
  const reloadFile = React.useCallback(
    async (handle: FileSystemFileHandle) => {
      const f = await handle.getFile()
      setMonths((ms) => ms.map((m) => (m.name === f.name ? { ...m, lastModified: f.lastModified } : m)))
      loadBuffer(await f.arrayBuffer(), f.name, f.lastModified)
    },
    [loadBuffer]
  )

  React.useEffect(() => {
    let off = false
    let cleanup = () => {}
    ;(async () => {
      const savedFile = await loadOpenFile()
      if (!HAS_FOLDER) {
        if (savedFile) return void importFile(savedFile)
        setLoading(false)
        return setEmpty({
          title: "Importa il file del mese",
          text: "Questo browser non permette a Fonte di usare una cartella: il file va scelto ogni volta. Per trovarlo da sola usa Chrome o Edge.",
          btn: "Importa file",
          action: importClick,
        })
      }
      const d = window.fonteFiles ? await restoreDesktopFolder() : await loadFolder()
      if (off) return
      if (!d && savedFile) return void importFile(savedFile)
      if (!d) {
        setLoading(false)
        return setEmpty({
          title: "Scegli la cartella dei file mensili",
          text: "Fonte trova da sola i file di ogni mese dentro questa cartella. I file importati vengono copiati lì. Fonte li modifica solo quando salvi un ordine, e prima ne fa una copia di backup.",
          btn: "Scegli cartella",
          action: pickFolder,
        })
      }
      if ((await d.queryPermission({ mode: "readwrite" })) === "granted") return openFolder(d)
      // Il browser vuole un clic prima di ridare il permesso: il primo clic ovunque nella pagina lo chiede.
      // Se nel messaggio del browser si sceglie "Consenti a ogni visita", le volte dopo si apre da sola.
      let asking = false
      const reopen = async () => {
        if (asking) return
        asking = true
        removeEventListener("pointerdown", reopen)
        try {
          if ((await d.requestPermission({ mode: "readwrite" })) === "granted") return void openFolder(d)
        } catch {
          // permesso non chiesto (es. nessun clic valido): resta il bottone
        }
        asking = false
      }
      addEventListener("pointerdown", reopen)
      cleanup = () => removeEventListener("pointerdown", reopen)
      setLoading(false)
      setEmpty({
        title: `Riapri la cartella "${d.name}"`,
        text: 'Per sicurezza il browser chiede di confermare l\'accesso alla cartella. Scegli "Consenti a ogni visita": le prossime volte Fonte la aprirà da sola.',
        btn: "Apri cartella",
        action: reopen,
      })
    })()
    return () => {
      off = true
      cleanup()
    }
  }, [importClick, importFile, pickFolder, openFolder])

  // per i test: usa una cartella qualsiasi (es. OPFS)
  React.useEffect(() => {
    ;(window as unknown as { fonteUseFolder: typeof openFolder }).fonteUseFolder = openFolder
  }, [openFolder])

  const currentHandle = months.find((m) => m.name === file?.name)?.handle

  return {
    dir, months, monthKey, file, kam, setKam, empty, error, loading, inputRef, currentHandle,
    openMonth: (key: string) => openMonth(months.find((m) => m.key === key)),
    pickFolder, importClick, importFile, reloadFile,
  }
}
export type Fonte = ReturnType<typeof useFonte>
