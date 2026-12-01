// Backup: le copie in backup/ fatte prima di ogni scrittura ("<nome> AAAA-MM-GG HH-MM-SS[ (n)].xlsx").
import * as React from "react"
import { DatabaseRestoreIcon, Download01Icon, Folder01Icon } from "@hugeicons/core-free-icons"
import { Button } from "@/components/ui/button"
import { PageSectionHeader } from "@/components/page-section"
import { ContextMenu } from "@/components/ui/context-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { Icon } from "@/components/icon"
import { confirm, toast } from "@/components/feedback"
import { EmptyState, Tip } from "@/components/kit"
import { monthOf, nf } from "@/lib/analitico"
import { backup, openInExcel } from "@/lib/ordini"
import type { PageProps } from "@/pages/types"

type Item = { handle: FileSystemFileHandle; name: string; orig: string; month: string; date: Date; size: number; exists: boolean }

const origName = (name: string) => name.replace(/ \d{4}-\d{2}-\d{2} \d{2}-\d{2}-\d{2}( \(\d+\))?(?=\.\w+$)/, "")
const when = (d: Date) => `${d.toLocaleDateString("it-IT")} ${d.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`
const size = (b: number) => `${nf.format(Math.max(1, Math.round(b / 1024)))} KB`

async function list(dir: FileSystemDirectoryHandle): Promise<Item[]> {
  const bdir = await dir.getDirectoryHandle("backup").catch(() => null)
  if (!bdir) return []
  const items: Item[] = []
  for await (const h of bdir.values()) {
    if (h.kind !== "file" || h.name.startsWith("~$") || !/\.xls[xm]?$/i.test(h.name)) continue
    const f = await (h as FileSystemFileHandle).getFile()
    const orig = origName(h.name)
    items.push({
      handle: h as FileSystemFileHandle, name: h.name, orig,
      month: monthOf(orig, f.lastModified)?.label ?? "—",
      date: new Date(f.lastModified), size: f.size,
      exists: await dir.getFileHandle(orig).then(() => true, () => false),
    })
  }
  return items.sort((a, b) => +b.date - +a.date)
}

export function Backup({ fonte }: PageProps) {
  const { dir } = fonte
  const [items, setItems] = React.useState<Item[] | null>(null)
  const [busy, setBusy] = React.useState("")
  const [n, setN] = React.useState(0)

  React.useEffect(() => {
    if (!dir) return
    let off = false
    list(dir).then(
      (x) => !off && setItems(x),
      (e) => !off && (setItems([]), toast.error("Non riesco a leggere la cartella backup: " + (e as Error).message))
    )
    return () => {
      off = true
    }
  }, [dir, n, fonte.file?.lastModified])

  const download = async (it: Item) => {
    const url = URL.createObjectURL(await it.handle.getFile())
    const a = document.createElement("a")
    a.href = url
    a.download = it.name
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  // Backup del file di adesso, poi la copia scelta al suo posto, poi verifica byte per byte e rilettura.
  const restore = async (it: Item) => {
    if (!dir) return
    const ok = await confirm({
      title: "Ripristinare questa copia?",
      text: `"${it.orig}" verrà sostituito con la copia del ${when(it.date)}.\nPrima Fonte salva in backup/ una copia del file di adesso, così puoi tornare indietro.`,
      ok: "Ripristina",
    })
    if (!ok) return
    setBusy(it.name)
    try {
      if ((await dir.queryPermission({ mode: "readwrite" })) !== "granted" && (await dir.requestPermission({ mode: "readwrite" })) !== "granted")
        throw new Error("Il browser non ha dato il permesso di scrivere nella cartella.")
      if (await openInExcel(dir, it.orig)) throw new Error(`"${it.orig}" è aperto in Excel: chiudilo e riprova. Non è stato cambiato nulla.`)
      const target = await dir.getFileHandle(it.orig)
      const cur = await (await target.getFile()).arrayBuffer()
      const data = await (await it.handle.getFile()).arrayBuffer()
      const bname = await backup(dir, cur, it.orig)
      try {
        const w = await target.createWritable()
        await w.write(data)
        await w.close()
      } catch (e) {
        throw new Error(`Non riesco a scrivere "${it.orig}" (forse è aperto in Excel): ${(e as Error).message}. Non è stato cambiato nulla.`, { cause: e })
      }
      const back = new Uint8Array(await (await target.getFile()).arrayBuffer())
      const want = new Uint8Array(data)
      if (back.length !== want.length || back.some((b, i) => b !== want[i])) {
        const w = await target.createWritable()
        await w.write(cur)
        await w.close()
        throw new Error(`Il controllo dopo il ripristino non torna: ho rimesso il file com'era. Copia di sicurezza in backup/${bname}.`)
      }
      if (it.orig === fonte.file?.name) await fonte.reloadFile(target)
      toast.success(`Ripristinato "${it.orig}". Il file di prima è in backup/${bname}.`)
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setBusy("")
      setN((x) => x + 1)
    }
  }

  if (!dir)
    return (
      <section className="f-section">
        <div>
          <EmptyState bare icon={Folder01Icon} title="Nessuna cartella collegata" text="Le copie di sicurezza si vedono solo con la cartella dei file mensili collegata (Chrome o Edge)." />
        </div>
      </section>
    )

  return (
    <section className="f-section">
      <PageSectionHeader
        title="Copie di sicurezza"
        description='Fonte ne fa una nella cartella "backup" prima di ogni salvataggio. Le più recenti in alto.'
        action={items && <span className="f-muted">{items.length} {items.length === 1 ? "copia" : "copie"}</span>}
      />
      <div>
        {!items ? (
          <div className="f-stack">
            <Skeleton height={40} />
            <Skeleton height={40} />
            <Skeleton height={40} />
          </div>
        ) : !items.length ? (
          <EmptyState bare icon={DatabaseRestoreIcon} title="Ancora nessuna copia" text="La prima arriva con il primo ordine salvato." />
        ) : (
          <ContextMenu
            aria-label="Azioni sulla copia"
            items={(t) => {
              const it = items.find((x) => x.name === t.closest<HTMLElement>("[data-backup]")?.dataset.backup)
              if (!it) return []
              return [
                { label: "Ripristina questa copia", icon: DatabaseRestoreIcon, disabled: !!busy || !it.exists, description: it.exists ? undefined : "il file non c'è più", onSelect: () => restore(it) },
                { label: "Scarica sul computer", icon: Download01Icon, onSelect: () => download(it) },
              ]
            }}
          >
          <ul className="f-list">
            {items.map((it) => (
              <li key={it.name} data-backup={it.name} style={{ flexWrap: "wrap" }}>
                <div className="f-grow" style={{ flexBasis: 240, whiteSpace: "normal" }}>
                  <div style={{ overflowWrap: "anywhere" }}>{it.orig}</div>
                  <div className="f-muted f-num" style={{ fontSize: 12 }}>{it.month} · {when(it.date)} · {size(it.size)}</div>
                </div>
                <div className="f-row">
                  <Tip tip="Scarica questa copia sul computer"><Button size="sm" variant="secondary" icon={<Icon icon={Download01Icon} />} onClick={() => download(it)}>Scarica</Button></Tip>
                  <Tip tip={it.exists ? "Rimette questa copia al posto del file" : `"${it.orig}" non è più nella cartella`} wrap={!it.exists || (!!busy && busy !== it.name)}>
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={busy === it.name}
                    disabled={(!!busy && busy !== it.name) || !it.exists}
                    icon={<Icon icon={DatabaseRestoreIcon} />}
                    onClick={() => restore(it)}
                  >
                    Ripristina
                  </Button>
                  </Tip>
                </div>
              </li>
            ))}
          </ul>
          </ContextMenu>
        )}
      </div>
    </section>
  )
}
