// Le pagine di Fonte: una sola lista per sidebar, ricerca ⌘K e titolo.
// about = cosa dice il sottotitolo: "kam" = mese · venditore, "trend" = venditore su tutti i mesi, "area" = mese · tutti i venditori.
import {
  AiMagicIcon, ChampionIcon, ChartLineData01Icon, DashboardSquare01Icon, DatabaseRestoreIcon,
  MapsLocation01Icon, Note01Icon, PackageIcon, ShoppingCart01Icon, UserGroupIcon,
} from "@hugeicons/core-free-icons"
import type { HugeIcon } from "@/components/icon"

export type View = "dash" | "clienti" | "orders" | "andamento" | "top-flop" | "area-sud" | "prodotti" | "riepilogo" | "backup" | "assistente"
// key = la lettera dopo G per aprire la pagina dalla tastiera (G poi C = Clienti)
export type NavItem = { view: View; key: string; label: string; icon: HugeIcon; keywords: string; tip: string; about?: "kam" | "trend" | "area" }

export const NAV_MAIN: NavItem[] = [
  { about: "kam", view: "dash", key: "p", tip: "Totali del mese, settimane e famiglie", label: "Panoramica", icon: DashboardSquare01Icon, keywords: "dashboard home" },
  { view: "assistente", key: "i", tip: "Chiedi a Nami (anteprima)", label: "Nami", icon: AiMagicIcon, keywords: "nami assistente ai intelligenza artificiale chat domanda" },
  { about: "kam", view: "clienti", key: "c", tip: "Tutti i clienti con consuntivo e stima", label: "Clienti", icon: UserGroupIcon, keywords: "elenco clienti note" },
  { about: "kam", view: "orders", key: "o", tip: "Bozze e ordini salvati", label: "Ordini", icon: ShoppingCart01Icon, keywords: "nuovo ordine commissione storico annulla" },
]
export const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Analisi",
    items: [
      { about: "trend", view: "andamento", key: "a", tip: "Il venditore mese per mese, con la previsione", label: "Andamento", icon: ChartLineData01Icon, keywords: "mesi previsione grafico" },
      { about: "kam", view: "top-flop", key: "t", tip: "I clienti che crescono e quelli che calano", label: "Top e flop", icon: ChampionIcon, keywords: "crescono calano persi nuovi" },
      { about: "area", view: "area-sud", key: "v", tip: "Tutti i venditori a confronto", label: "Area Sud", icon: MapsLocation01Icon, keywords: "venditori confronto" },
    ],
  },
  {
    label: "Strumenti",
    items: [
      { view: "prodotti", key: "d", tip: "Il catalogo del modulo d'ordine", label: "Prodotti", icon: PackageIcon, keywords: "catalogo codici" },
      { about: "kam", view: "riepilogo", key: "r", tip: "Testo da copiare e foglio da stampare", label: "Riepilogo", icon: Note01Icon, keywords: "whatsapp email stampa pdf" },
      { view: "backup", key: "b", tip: "Le copie fatte prima di ogni salvataggio", label: "Backup", icon: DatabaseRestoreIcon, keywords: "copie ripristina" },
    ],
  },
]
export const NAV_ALL = [...NAV_MAIN, ...NAV_GROUPS.flatMap((g) => g.items)]
export const navItem = (v: View) => NAV_ALL.find((n) => n.view === v)!
