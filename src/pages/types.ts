// Quello che ogni pagina riceve da App.tsx.
import type { Fonte } from "@/hooks/use-fonte"
import type { Favorites } from "@/hooks/use-favorites"
import type { View } from "@/components/nav"

export type Preset = { name: string; n: number; repeat?: boolean; from?: number } // from = id di un ordine salvato da ripetere
export type PageProps = {
  fonte: Fonte
  favs: Favorites
  openClient: (name: string) => void // apre la scheda cliente
  newOrder: (name?: string, repeat?: boolean, from?: number) => void // pagina Ordini con il cliente già scelto
  go: (view: View, client?: string) => void // cambia pagina; client = filtro degli ordini
  pageClient: string | null
  preset: Preset | null // solo per Ordini
}
