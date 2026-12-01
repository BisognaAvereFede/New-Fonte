import * as React from "react"
import { FileImportIcon, Folder01Icon } from "@hugeicons/core-free-icons"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Icon } from "@/components/icon"
import { ConfirmHost, Toaster, confirm } from "@/components/feedback"
import { EmptyState, PageHeader, Tip, countOnOpen } from "@/components/kit"
import { navItem, type View } from "@/components/nav"
import { Header, Sidebar, useShell } from "@/components/shell"
import { PageMenu, ShortcutsDialog, useShortcuts } from "@/components/menu"
import { SchedaCliente } from "@/components/scheda-cliente"
import { PrimoAvvio } from "@/components/assistente"
import { Onboarding } from "@/components/onboarding"
import { useFonte } from "@/hooks/use-fonte"
import { useFavorites } from "@/hooks/use-favorites"
import { monthOf } from "@/lib/analitico"
import { isOnboardingComplete } from "@/lib/profile"
import type { PageProps, Preset } from "@/pages/types"

// Ogni pagina è un file a parte, caricato solo quando la si apre.
const lazy = <K extends string>(load: () => Promise<Record<K, React.ComponentType<PageProps>>>, name: K) =>
  React.lazy(() => load().then((m) => ({ default: m[name] })))
const PAGES: Record<View, React.ComponentType<PageProps>> = {
  dash: lazy(() => import("@/pages/panoramica"), "Panoramica"),
  clienti: lazy(() => import("@/pages/clienti"), "Clienti"),
  orders: lazy(() => import("@/pages/ordini"), "Ordini"),
  andamento: lazy(() => import("@/pages/andamento"), "Andamento"),
  "top-flop": lazy(() => import("@/pages/top-flop"), "TopFlop"),
  "area-sud": lazy(() => import("@/pages/area-sud"), "AreaSud"),
  prodotti: lazy(() => import("@/pages/prodotti"), "Prodotti"),
  riepilogo: lazy(() => import("@/pages/riepilogo"), "Riepilogo"),
  backup: lazy(() => import("@/pages/backup"), "Backup"),
  assistente: lazy(() => import("@/pages/assistente"), "Assistente"),
}

function PageSkeleton() {
  return (
    <div className="f-stack" aria-busy="true" aria-label="Caricamento">
      <div className="f-grid f-grid--kpi">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} height={110} radius={16} />
        ))}
      </div>
      <Skeleton height={260} radius={16} />
    </div>
  )
}

// la pagina scorre nel pannello .f-main sul computer, nella finestra sul telefono
const toTop = () => (document.querySelector(".f-main")?.scrollTo({ top: 0 }), scrollTo({ top: 0 }))

export default function App() {
  const fonte = useFonte(confirm)
  const favs = useFavorites()
  const [view, setView] = React.useState<View>("dash")
  const [menu, setMenu] = React.useState(false)
  const shell = useShell()
  const [dragging, setDragging] = React.useState(false)
  const [card, setCard] = React.useState<string | null>(null)
  const [preset, setPreset] = React.useState<Preset | null>(null)
  const [orderNavigation, setOrderNavigation] = React.useState(0)
  const [pageClient, setPageClient] = React.useState<{ name: string; n: number } | null>(null)
  const [onboarded, setOnboarded] = React.useState(isOnboardingComplete)
  const [replayOnboarding, setReplayOnboarding] = React.useState(false)
  const previousView = React.useRef<View>(view)

  const go = React.useCallback((v: View, client?: string) => {
    setPreset(null)
    if (v === "orders") setOrderNavigation((n) => n + 1)
    setPageClient(client ? { name: client, n: Date.now() } : null)
    setCard(null)
    setView(v)
    toTop()
  }, [])
  const newOrder = React.useCallback((name?: string, repeat = false, from?: number) => {
    setCard(null)
    setPageClient(null)
    setPreset({ name: name ?? "", n: Date.now(), repeat, from })
    setOrderNavigation((n) => n + 1)
    setView("orders")
    toTop()
  }, [])

  useShortcuts({ go, newOrder, shell })

  // Dopo un cambio pagina il focus segue anche la navigazione visiva.
  React.useEffect(() => {
    if (previousView.current === view) return
    previousView.current = view
    requestAnimationFrame(() => document.getElementById("page-title")?.focus({ preventScroll: true }))
  }, [view])

  const { file, kam, loading } = fonte
  const k = file?.kams[kam]
  const mo = file && monthOf(file.name, file.lastModified)
  const item = navItem(view)
  const subtitle = !k || !item.about ? item.tip
    : item.about === "trend" ? `${k.name} su tutti i mesi della cartella`
    : `${mo?.label ?? file!.name} · ${item.about === "area" ? "tutti i venditori" : k.name}`
  const Page = PAGES[view]

  // i numeri salgono da zero solo quando si apre un file
  React.useLayoutEffect(() => {
    if (file?.name) countOnOpen()
  }, [file?.name])

  // trascinare un file sulla pagina lo importa
  const { importFile } = fonte
  React.useEffect(() => {
    const over = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes("Files")) return
      e.preventDefault()
      setDragging(true)
    }
    const leave = (e: DragEvent) => !e.relatedTarget && setDragging(false)
    const drop = (e: DragEvent) => {
      if (!e.dataTransfer?.files.length) return
      e.preventDefault()
      setDragging(false)
      importFile(e.dataTransfer.files[0])
    }
    addEventListener("dragover", over)
    addEventListener("dragleave", leave)
    addEventListener("drop", drop)
    return () => {
      removeEventListener("dragover", over)
      removeEventListener("dragleave", leave)
      removeEventListener("drop", drop)
    }
  }, [importFile])

  const e = fonte.empty
  if (!onboarded || replayOnboarding) return <Onboarding fonte={fonte} replay={replayOnboarding} onComplete={() => { setOnboarded(true); setReplayOnboarding(false); setView("dash") }} />
  return (
    <div className={`f-app${dragging ? " f-drop" : ""}`}>
      <a className="f-skip-link" href="#main-content">Vai al contenuto principale</a>
      <Sidebar fonte={fonte} view={view} go={go} open={menu} setOpen={setMenu} shell={shell} onOnboarding={() => setReplayOnboarding(true)} />
      <div className="f-main">
        {view === "assistente" && <div id="nami-chat-rail" />}
        <Header fonte={fonte} favs={favs} go={go} openClient={setCard} newOrder={() => newOrder()} onMenu={() => setMenu(true)} shell={shell} />
        <PageMenu fonte={fonte} favs={favs} go={go} newOrder={newOrder} openClient={setCard}>
        <main className="f-page" id="main-content" tabIndex={-1}>
          <PageHeader title={item.label} subtitle={subtitle} />
          {loading ? (
            <PageSkeleton />
          ) : !k || fonte.error ? (
            <Card>
              <CardContent>
                <EmptyState
                  bare
                  icon={Folder01Icon}
                  title={fonte.error ? "Non riesco ad aprire il file" : (e?.title ?? "Nessun file aperto")}
                  text={fonte.error || e?.text}
                  action={
                    <Tip tip={e?.btn === "Scegli cartella" ? "Collega la cartella con i file dei mesi" : "Apri un file Excel del mese"}>
                    <Button variant="secondary" size="sm" icon={<Icon icon={e?.btn === "Scegli cartella" ? Folder01Icon : FileImportIcon} />} onClick={e?.action ?? fonte.importClick}>
                      {e?.btn ?? "Importa file"}
                    </Button>
                    </Tip>
                  }
                />
              </CardContent>
            </Card>
          ) : (
            <React.Suspense fallback={<PageSkeleton />}>
              <div className="f-fade" key={view === "orders" ? `orders-${file?.name}-${kam}-${orderNavigation}` : `${view}-${fonte.monthKey}-${kam}-${pageClient?.n ?? ""}`}>
                <Page fonte={fonte} favs={favs} openClient={setCard} newOrder={newOrder} go={go} pageClient={pageClient?.name ?? null} preset={preset} />
              </div>
            </React.Suspense>
          )}
        </main>
        </PageMenu>
      </div>
      <SchedaCliente fonte={fonte} favs={favs} name={card} onClose={() => setCard(null)} newOrder={newOrder} go={go} />
      <input
        ref={fonte.inputRef}
        type="file"
        accept=".xlsx,.xlsm,.xls"
        hidden
        onChange={(ev) => {
          fonte.importFile(ev.target.files?.[0])
          ev.target.value = ""
        }}
      />
      <ShortcutsDialog open={shell.help} setOpen={shell.setHelp} />
      <Toaster />
      <ConfirmHost />
      <PrimoAvvio />
    </div>
  )
}
