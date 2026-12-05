// Sidebar, header, ricerca ⌘K e menu account. AffectUI gratuito non ha App Shell né Command Menu (solo Pro):
// sono fatti qui con i token AffectUI; dentro si usano i suoi Select, DropdownMenu, Dialog, Button, Avatar, Kbd.
import * as React from "react"
import { UpdatesSettings } from "@/components/updates"
import {
  ArrowDown01Icon, ComputerIcon, DeliveryTruck01Icon, FileImportIcon, Folder01Icon, Moon02Icon,
  ImageUploadIcon, KeyboardIcon, Search01Icon, Calendar03Icon, FolderOpenIcon, RepeatIcon, Settings01Icon, UserSwitchIcon, PanelLeftCloseIcon, PanelLeftOpenIcon, StarIcon, Sun01Icon, UserIcon,
} from "@hugeicons/core-free-icons"
import { Avatar } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { DropdownMenu } from "@/components/ui/dropdown-menu"
import { IconButton } from "@/components/ui/icon-button"
import { Kbd } from "@/components/ui/kbd"
import { TextField } from "@/components/ui/text-field"
import { Icon, type HugeIcon } from "@/components/icon"
import { Logo } from "@/components/logo"
import { MOD_K, Tip } from "@/components/kit"
import { toast } from "@/components/feedback"
import { AssistenteSettings } from "@/components/assistente"
import { NAV_ALL, NAV_GROUPS, NAV_MAIN, type View } from "@/components/nav"
import type { Fonte } from "@/hooks/use-fonte"
import type { Favorites } from "@/hooks/use-favorites"
import { applyTheme, getDefaultKam, getProfileName, getProfilePhoto, getTheme, initials, photoFromFile, setDefaultKam, setProfileName, setProfilePhoto, type Theme } from "@/lib/profile"

const store = {
  get: (k: string) => {
    try {
      return localStorage.getItem(k)
    } catch {
      return null
    }
  },
  set: (k: string, v: string) => {
    try {
      localStorage.setItem(k, v)
    } catch {
      // senza localStorage vale solo per questa visita
    }
  },
}

export function Sidebar({ fonte, view, go, open, setOpen, shell, onOnboarding }: { fonte: Fonte; view: View; go: (v: View) => void; open: boolean; setOpen: (o: boolean) => void; shell: Shell; onOnboarding: () => void }) {
  const [savedCollapsed, setCollapsed] = React.useState(() => store.get("fonte-sidebar") === "closed")
  const nami = view === "assistente"
  const collapsed = nami || savedCollapsed
  const [groups, setGroups] = React.useState<Record<string, boolean>>({ Analisi: true, Strumenti: true })
  const [mobile, setMobile] = React.useState(() => typeof matchMedia !== "undefined" && matchMedia("(max-width: 767px)").matches)
  const sideRef = React.useRef<HTMLElement>(null)
  React.useEffect(() => {
    const query = matchMedia("(max-width: 767px)")
    const update = () => setMobile(query.matches)
    update()
    query.addEventListener("change", update)
    return () => query.removeEventListener("change", update)
  }, [])
  React.useEffect(() => {
    if (!mobile || !open) return
    requestAnimationFrame(() => sideRef.current?.querySelector<HTMLElement>(".f-side-search")?.focus())
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      event.preventDefault()
      setOpen(false)
      requestAnimationFrame(() => document.querySelector<HTMLElement>("[data-menu-trigger]")?.focus())
    }
    addEventListener("keydown", closeOnEscape)
    return () => removeEventListener("keydown", closeOnEscape)
  }, [mobile, open, setOpen])
  const toggle = () => {
    store.set("fonte-sidebar", collapsed ? "open" : "closed")
    setCollapsed(!collapsed)
  }
  const item = (n: (typeof NAV_ALL)[number]) => (
    <Tip key={n.view} tip={collapsed ? `${n.label}: ${n.tip.toLowerCase()}` : n.tip} shortcut={`G ${n.key.toUpperCase()}`} side="right">
      <button
        type="button"
        className="f-nav__item"
        aria-label={n.label}
        aria-current={view === n.view ? "page" : undefined}
        onClick={() => {
          go(n.view)
          setOpen(false)
        }}
      >
        <Icon icon={n.icon} size={18} />
        <span className="f-nav__label">{n.label}</span>
      </button>
    </Tip>
  )
  return (
    <>
      {open && <button type="button" className="f-scrim" aria-label="Chiudi menu" onClick={() => { setOpen(false); requestAnimationFrame(() => document.querySelector<HTMLElement>("[data-menu-trigger]")?.focus()) }} />}
      <aside id="mobile-navigation" ref={sideRef} className="f-side" data-collapsed={collapsed || undefined} data-open={open || undefined} aria-label="Menu" aria-hidden={mobile && !open ? true : undefined} inert={mobile && !open}>
        <div className="f-side__top">
          <Logo className="f-ws" markOnly={collapsed && !open} />
          {!nami && <span className="f-collapse-btn">
            <Tip tip={collapsed ? "Apri la barra laterale" : "Riduci la barra laterale"} side={collapsed ? "right" : "bottom"}>
              <IconButton size="sm" icon={collapsed ? PanelLeftCloseIcon : PanelLeftOpenIcon} label={collapsed ? "Apri la barra laterale" : "Chiudi la barra laterale"} title="" onClick={toggle} />
            </Tip>
          </span>}
        </div>
        <Tip tip="Cerca clienti, pagine e comandi" shortcut={MOD_K} side={collapsed ? "right" : "bottom"}>
        <button type="button" className="f-side-search" onClick={() => (shell.setCmd(true), setOpen(false))} aria-label="Cerca clienti, pagine e comandi">
          <Icon icon={Search01Icon} size={16} />
          <span className="f-side-search__label">Cerca…</span>
          <span className="f-kbd-hint">
            <Kbd keys={["mod", "K"]} />
          </span>
        </button>
        </Tip>
        <nav className="f-nav">
          {NAV_MAIN.map(item)}
          {NAV_GROUPS.map((g) => (
            <React.Fragment key={g.label}>
<Tip tip={groups[g.label] ? `Nascondi ${g.label}` : `Mostra ${g.label}`} side="right">
              <button
                type="button"
                className="f-nav__group"
                aria-expanded={groups[g.label]}
                onClick={() => setGroups((s) => ({ ...s, [g.label]: !s[g.label] }))}
              >
                <span>{g.label}</span>
                <Icon icon={ArrowDown01Icon} size={14} />
              </button>
              </Tip>
              {groups[g.label] && g.items.map(item)}
            </React.Fragment>
          ))}
        </nav>
        <div className="f-side__foot">
          <Account fonte={fonte} theme={shell.theme} setTheme={shell.setTheme} onHelp={() => shell.setHelp(true)} onOnboarding={onOnboarding} />
        </div>
      </aside>
    </>
  )
}

/* ---------- Ricerca ⌘K ---------- */
type Cmd = { id: string; group: string; label: string; hint?: string; icon: HugeIcon; run: () => void }

export function CommandMenu({ open, setOpen, fonte, favs, go, openClient, setTheme, onHelp }: {
  open: boolean
  setOpen: (o: boolean) => void
  fonte: Fonte
  favs: Favorites
  go: (v: View) => void
  openClient: (n: string) => void
  setTheme: (t: Theme) => void
  onHelp: () => void
}) {
  const [q, setQ] = React.useState("")
  const [act, setAct] = React.useState(0)
  const listRef = React.useRef<HTMLUListElement>(null)
  const k = fonte.file?.kams[fonte.kam]
  const all: Cmd[] = React.useMemo(() => {
    const clients = k?.clients.map((c) => c.name) ?? []
    const fav = clients.filter((c) => favs.isFav(fonte.kam, c))
    return [
      ...fav.map((c) => ({ id: "f" + c, group: "Preferiti", label: c, icon: StarIcon, run: () => openClient(c) })),
      ...NAV_ALL.map((n) => ({ id: "p" + n.view, group: "Pagine", label: n.label, hint: n.keywords, icon: n.icon, run: () => go(n.view) })),
      ...clients.filter((c) => !fav.includes(c)).map((c) => ({ id: "c" + c, group: "Clienti", label: c, icon: UserIcon, run: () => openClient(c) })),
      ...Object.keys(fonte.file?.kams ?? {}).map((v) => ({ id: "v" + v, group: "Venditori", label: v, icon: UserIcon, run: () => fonte.setKam(v) })),
      ...fonte.months.map((m) => ({ id: "m" + m.key, group: "Mesi", label: m.label, icon: Folder01Icon, run: () => fonte.openMonth(m.key) })),
      { id: "tl", group: "Comandi", label: "Tema chiaro", icon: Sun01Icon, run: () => setTheme("light") },
      { id: "td", group: "Comandi", label: "Tema scuro", icon: Moon02Icon, run: () => setTheme("dark") },
      { id: "ts", group: "Comandi", label: "Tema come il sistema", icon: ComputerIcon, run: () => setTheme("system") },
      { id: "kb", group: "Comandi", label: "Scorciatoie da tastiera", hint: "tasti", icon: KeyboardIcon, run: onHelp },
    ]
  }, [k, favs, fonte, go, openClient, setTheme, onHelp])
  const query = q.trim().toLowerCase()
  const list = (query ? all.filter((c) => (c.label + " " + (c.hint ?? "") + " " + c.group).toLowerCase().includes(query)) : all).slice(0, 60)
  const run = (c: Cmd | undefined) => {
    if (!c) return
    setOpen(false)
    setQ("")
    c.run()
  }
  React.useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" })
  }, [act])
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o)
        if (!o) setQ("")
      }}
      title="Cerca"
      description="Clienti, pagine, venditori, mesi e comandi"
      closeLabel="Chiudi"
    >
      <TextField
        autoFocus
        aria-label="Cerca"
        placeholder="Scrivi un cliente, una pagina…"
        value={q}
        role="combobox"
        aria-expanded
        aria-controls="f-cmd-list"
        aria-activedescendant={list[act] ? `f-cmd-${act}` : undefined}
        onChange={(e) => {
          setQ(e.target.value)
          setAct(0)
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") (e.preventDefault(), setAct((a) => Math.min(list.length - 1, a + 1)))
          if (e.key === "ArrowUp") (e.preventDefault(), setAct((a) => Math.max(0, a - 1)))
          if (e.key === "Enter") (e.preventDefault(), run(list[act]))
        }}
      />
      <ul className="f-cmd__list" role="listbox" id="f-cmd-list" aria-label="Risultati" ref={listRef}>
        {list.map((c, i) => (
          <React.Fragment key={c.id}>
            {(i === 0 || list[i - 1].group !== c.group) && (
              <li role="presentation" className="f-cmd__group">
                {c.group}
              </li>
            )}
            <li id={`f-cmd-${i}`} role="option" aria-selected={i === act} className="f-cmd__item" onMouseEnter={() => setAct(i)} onClick={() => run(c)}>
              <Icon icon={c.icon} size={16} />
              <span className="f-grow">{c.label}</span>
            </li>
          </React.Fragment>
        ))}
        {!list.length && <li className="f-cmd__group">Nessun risultato per "{q}"</li>}
      </ul>
    </Dialog>
  )
}

/* ---------- Account (niente login: tutto resta su questo PC) ---------- */
const THEME = { light: "Chiaro", dark: "Scuro", system: "Come il sistema" } as const
const HAS_FOLDER = typeof window !== "undefined" && (!!window.fonteFiles || "showDirectoryPicker" in window)

// Il profilo in fondo alla sidebar: agente e mese di adesso, nome, impostazioni e tema
function Account({ fonte, theme, setTheme, onHelp, onOnboarding }: { fonte: Fonte; theme: Theme; setTheme: (t: Theme) => void; onHelp: () => void; onOnboarding: () => void }) {
  const [name, setName] = React.useState(getProfileName)
  const [defKam, setDefKam] = React.useState(getDefaultKam)
  const [photo, setPhoto] = React.useState(getProfilePhoto)
  const [settings, setSettings] = React.useState(false)
  const photoInput = React.useRef<HTMLInputElement>(null)
  const kams = Object.keys(fonte.file?.kams ?? {})
  const kam = fonte.kam || defKam || "Vaccaro"
  const month = fonte.months.find((m) => m.key === fonte.monthKey)
  const rename = (v: string) => {
    setProfileName(v)
    setName(v)
  }
  const pickPhoto = async (f?: File) => {
    if (!f) return
    try {
      const url = await photoFromFile(f)
      if (!setProfilePhoto(url)) throw new Error("Il browser non ha spazio per salvare la foto.")
      setPhoto(url)
    } catch (e) {
      toast.error((e as Error).message)
    }
  }
  const dropPhoto = () => (setProfilePhoto(""), setPhoto(""))
  // l'agente scelto diventa anche quello predefinito alla prossima apertura
  const pickKam = (v: string) => {
    setDefaultKam(v)
    setDefKam(v)
    if (fonte.file?.kams[v]) fonte.setKam(v)
  }
  return (
    <>
      <DropdownMenu
        side="top"
        aria-label="Profilo"
        width={270}
        header={
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px" }}>
            <Avatar name={name || "Fonte"} src={photo || undefined} size={32} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 500 }}>{name || "Senza nome"}</div>
              <div className="f-muted" style={{ fontSize: 12 }}>{fonte.file ? `${kam} · ${month?.label ?? fonte.file.name}` : "Nessun file aperto"}</div>
            </div>
          </div>
        }
        items={[
          {
            label: "Agente",
            icon: UserSwitchIcon,
            description: kam,
            submenu: (kams.length ? kams : [kam]).map((v) => ({ label: v, type: "radio" as const, checked: kam === v, onSelect: () => pickKam(v) })),
          },
          {
            label: "Mese",
            icon: Calendar03Icon,
            description: month?.label ?? "—",
            disabled: !fonte.months.length,
            submenu: fonte.months.map((m) => ({ label: m.label, type: "radio" as const, checked: m.key === fonte.monthKey, onSelect: () => fonte.openMonth(m.key) })),
          },
          { label: "Impostazioni…", icon: Settings01Icon, divider: true, onSelect: () => setSettings(true) },
          { label: "Ripeti configurazione iniziale", icon: RepeatIcon, onSelect: onOnboarding },
          {
            label: "Tema",
            icon: theme === "dark" ? Moon02Icon : theme === "light" ? Sun01Icon : ComputerIcon,
            description: THEME[theme],
            submenu: (["light", "dark", "system"] as const).map((t) => ({ label: THEME[t], type: "radio" as const, checked: theme === t, onSelect: () => setTheme(t) })),
          },
          { label: "Scorciatoie da tastiera", icon: KeyboardIcon, shortcut: "?", onSelect: onHelp },
        ]}
        trigger={({ triggerProps }) => (
          <Tip tip="Agente, mese, impostazioni e tema" side="right">
          <button {...triggerProps} type="button" aria-label="Profilo" className="f-nav__item f-account">
            <Avatar name={initials(name)} src={photo || undefined} size={24} />
            <span className="f-nav__label f-grow">{name || "Profilo"}</span>
            <span className="f-hide-collapsed"><Icon icon={ArrowDown01Icon} size={14} /></span>
          </button>
          </Tip>
        )}
      />
      <Dialog
        open={settings}
        onOpenChange={setSettings}
        title="Impostazioni"
        description="Il tuo profilo e da dove Fonte legge i file del mese. Tutto resta su questo PC."
        size="md"
        closeLabel="Chiudi"
        footer={<Button variant="secondary" onClick={() => setSettings(false)}>Chiudi</Button>}
      >
        <ul className="f-list f-settings">
          <li style={{ alignItems: "flex-end" }}>
            <Avatar name={name || "Fonte"} src={photo || undefined} size={40} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <TextField label="Nome" value={name} placeholder="Il tuo nome" onChange={(e) => rename(e.target.value)} onBlur={() => rename(name.trim())} />
            </div>
          </li>
          <li>
            <div className="f-grow">
              <div style={{ fontWeight: 500 }}>Foto del profilo</div>
              <div className="f-muted">{photo ? "Al posto delle iniziali" : "Senza foto si vedono le iniziali"}</div>
            </div>
            <input ref={photoInput} type="file" accept="image/*" hidden onChange={(e) => (pickPhoto(e.target.files?.[0]), (e.target.value = ""))} />
            {photo && (
              <Tip tip="Torna alle iniziali"><Button size="sm" variant="ghost" onClick={dropPhoto}>Togli</Button></Tip>
            )}
            <Tip tip="Scegli un'immagine dal computer"><Button size="sm" variant="secondary" icon={<Icon icon={ImageUploadIcon} />} onClick={() => photoInput.current?.click()}>
              {photo ? "Cambia foto" : "Carica foto"}
            </Button></Tip>
          </li>
          <li>
            <div className="f-grow">
              <div style={{ fontWeight: 500 }}>Cartella dei file mensili</div>
              <div className="f-muted">
                {!HAS_FOLDER ? "Questo browser non apre le cartelle: usa Chrome o Edge." : fonte.dir ? `Collegata: ${fonte.dir.name || "senza nome"}` : "Nessuna cartella collegata"}
              </div>
            </div>
            <Tip tip={HAS_FOLDER ? "Scegli la cartella con un file Excel per ogni mese" : "Serve Chrome o Edge"} wrap={!HAS_FOLDER}>
              <Button size="sm" variant="secondary" icon={<Icon icon={FolderOpenIcon} />} disabled={!HAS_FOLDER} onClick={() => (setSettings(false), fonte.pickFolder())}>
                {fonte.dir ? "Cambia cartella" : "Scegli cartella"}
              </Button>
            </Tip>
          </li>
          <li>
            <div className="f-grow">
              <div style={{ fontWeight: 500 }}>File del mese</div>
              <div className="f-muted">{fonte.file ? `Aperto: ${fonte.file.name}` : "Un file Excel come «NOVEMBRE ANALITICO_SUD 2026»"}</div>
            </div>
            <Tip tip={fonte.dir ? "Copia il file nella cartella e lo apre" : "Apri un file Excel del mese"}>
              <Button size="sm" variant="secondary" icon={<Icon icon={FileImportIcon} />} onClick={() => (setSettings(false), fonte.importClick())}>
                Importa file
              </Button>
            </Tip>
          </li>
          <AssistenteSettings />
          <UpdatesSettings />
        </ul>
      </Dialog>
    </>
  )
}

/* ---------- Header ---------- */
/* ---------- Stato condiviso da sidebar e header: ricerca ⌘K e tema ---------- */
export function useShell() {
  const [cmd, setCmd] = React.useState(false)
  const [help, setHelp] = React.useState(false) // finestra delle scorciatoie (tasto ?)
  const [theme, setThemeState] = React.useState<Theme>(getTheme)
  const setTheme = React.useCallback((t: Theme) => {
    applyTheme(t)
    setThemeState(t)
  }, [])
  React.useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setCmd((o) => !o)
      }
    }
    addEventListener("keydown", key)
    // "come il sistema": segue il cambio del sistema
    const mq = matchMedia("(prefers-color-scheme: dark)")
    const sys = () => getTheme() === "system" && applyTheme("system")
    mq.addEventListener("change", sys)
    return () => {
      removeEventListener("keydown", key)
      mq.removeEventListener("change", sys)
    }
  }, [])
  return { cmd, setCmd, help, setHelp, theme, setTheme }
}
export type Shell = ReturnType<typeof useShell>

export function Header({ fonte, favs, go, openClient, newOrder, onMenu, shell }: {
  fonte: Fonte
  favs: Favorites
  go: (v: View) => void
  openClient: (n: string) => void
  newOrder: () => void
  onMenu: () => void
  shell: Shell
}) {
  const { cmd, setCmd, setTheme } = shell
  return (
    <>
      <header className="f-header">
        <div className="f-header__start">
          <span className="f-menu-btn">
            <Tip tip="Apri il menu delle pagine" side="bottom"><IconButton data-menu-trigger icon={PanelLeftOpenIcon} label="Apri menu" title="" aria-controls="mobile-navigation" onClick={onMenu} /></Tip>
          </span>
          <span className="f-menu-btn">
            <Tip tip="Cerca clienti, pagine e comandi" side="bottom"><IconButton icon={Search01Icon} label="Cerca clienti, pagine e comandi" title="" onClick={() => setCmd(true)} /></Tip>
          </span>
        </div>
        <div className="f-header__end">
          {fonte.file && (
            <Tip tip="Scrivi un nuovo ordine" shortcut="N" side="bottom">
              <Button size="sm" icon={<Icon icon={DeliveryTruck01Icon} size={16} />} onClick={newOrder} aria-label="Nuovo ordine">
                <span className="f-header__new-label">Nuovo ordine</span>
              </Button>
            </Tip>
          )}
        </div>
      </header>
      <CommandMenu open={cmd} setOpen={setCmd} fonte={fonte} favs={favs} go={go} openClient={openClient} setTheme={setTheme} onHelp={() => shell.setHelp(true)} />
    </>
  )
}
