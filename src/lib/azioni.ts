// Azioni sugli ordini salvati usate da più pagine (Ordini, Storico).
import type { Confirm } from "@/components/feedback"
import type { Fonte } from "@/hooks/use-fonte"
import { nf } from "./analitico"
import { PRODUCTS, writeOrder } from "./ordini"
import { loadOrders, saveOrders, type SavedOrder } from "./storage"

// Annulla un ordine: toglie i litri dal file aperto (stessa scrittura sicura, con backup) e lo segna annullato.
// null = l'utente ha detto no; un errore = messaggio da mostrare.
export async function cancelOrder(fonte: Fonte, confirm: Confirm, id: number): Promise<string | null> {
  const list = await loadOrders()
  const o = list.find((x) => x.id === id)
  if (!o || o.cancelledAt) return null
  if (o.file !== fonte.file?.name) throw new Error(`Per annullare questo ordine apri il file "${o.file}".`)
  const ok = await confirm({
    title: "Annullare l'ordine?",
    text: `Ordine di ${o.client}: ${nf.format(o.litri)} L, sett. ${o.week}.\nI litri vengono tolti dal file Excel, dopo una copia di backup.`,
    ok: "Annulla l'ordine",
    danger: true,
  })
  if (!ok) return null
  const r = await writeOrder(fonte.dir, fonte.currentHandle, o.kam, o.client, o.week, -o.litri, false)
  o.cancelledAt = new Date().toISOString()
  try { await saveOrders(list) } catch (e) {
    throw new Error(`L'ordine è stato annullato nell'Excel ma lo storico non è stato aggiornato. Non ripetere l'operazione: verifica il file. La copia precedente è in backup/${r.bname}.`, { cause: e })
  }
  await fonte.reloadFile(fonte.currentHandle!)
  return `Ordine annullato: tolti ${nf.format(o.litri)} L da ${o.client} (cella ${r.ref}).`
}

// Pedane di un ordine salvato, nell'ordine del catalogo (riconosciute da codice + nome).
export const pedsOf = (o: SavedOrder) =>
  PRODUCTS.map(([code, name]) => {
    const l = o.lines.find((x) => x.code === code && x.name === name)
    return l ? String(l.ped) : ""
  })
