// Clienti preferiti (idea 11): salvati in IndexedDB su questo PC, per venditore + nome cliente.
import * as React from "react"
import { favKey, loadFavs, saveFavs } from "@/lib/storage"

export function useFavorites() {
  const [list, setList] = React.useState<string[]>([])
  React.useEffect(() => {
    loadFavs().then(setList)
  }, [])
  const isFav = React.useCallback((kam: string, client: string) => list.includes(favKey(kam, client)), [list])
  const toggleFav = React.useCallback(async (kam: string, client: string) => {
    const key = favKey(kam, client)
    const now = await loadFavs() // rilette: niente perdite se cambiate in un'altra scheda del browser
    const next = now.includes(key) ? now.filter((x) => x !== key) : [...now, key]
    await saveFavs(next)
    setList(next)
  }, [])
  return { isFav, toggleFav }
}
export type Favorites = ReturnType<typeof useFavorites>
