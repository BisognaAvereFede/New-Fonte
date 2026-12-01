// Assistente AI: per ora solo la grafica. Due pezzi separati dalla chat:
// 1) lo stato dell'installazione (simulato, salvato in localStorage);
// 2) il "motore" rispondi(): oggi finto, domani un modello locale (node-llama-cpp nell'app desktop).
import * as React from "react"
import { nf, pf, totals, type Kam } from "@/lib/analitico"
import { norm, type OrderLine } from "@/lib/ordini"
import { lastOrder, type SavedOrder } from "@/lib/storage"

/* ---------- Installazione (finta: nessun download) ---------- */
export const AI_SIZE = "circa 2-3 GB"
const KEY = "fonte-ai" // "installed" | "no" (ha detto Non ora o ha disinstallato) | assente = mai chiesto
type AiState = { saved: string | null; progress: number | null } // progress: 0-100 mentre installa

const read = () => {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}
const write = (v: string) => {
  try {
    localStorage.setItem(KEY, v)
  } catch {
    // senza localStorage la scelta vale solo per questa visita
  }
}

let state: AiState = { saved: read(), progress: null }
const subs = new Set<() => void>()
const set = (s: Partial<AiState>) => ((state = { ...state, ...s }), subs.forEach((f) => f()))
const subscribe = (f: () => void) => (subs.add(f), () => void subs.delete(f))

export function useAssistente() {
  const s = React.useSyncExternalStore(subscribe, () => state)
  return { installed: s.saved === "installed", asked: s.saved != null, progress: s.progress }
}

// shortcut: barra a tempo, quando ci sarà il download vero arriva dal suo avanzamento
export function installa(onDone?: () => void) {
  if (state.progress != null) return
  set({ progress: 0 })
  const t = setInterval(() => {
    const p = Math.min(100, (state.progress ?? 0) + 4)
    if (p < 100) return set({ progress: p })
    clearInterval(t)
    write("installed")
    set({ saved: "installed", progress: null })
    onDone?.()
  }, 200)
}
export const nonOra = () => (write("no"), set({ saved: "no" }))
export const disinstalla = () => nonOra()

/* ---------- Motore finto ---------- */
// Ordine proposto: sempre un ordine già salvato con Fonte (dati veri), mai numeri inventati.
export type Proposta = { client: string; orderId: number; date: string; lines: OrderLine[]; litri: number }
export type Risposta = { text: string; proposta?: Proposta }
export type Contesto = { kam: Kam; orders: SavedOrder[] }

const ANTEPRIMA = "Nami non è ancora attiva: questa è una risposta d'esempio fatta con i dati del file aperto."

function trovaCliente(q: string, kam: Kam) {
  const t = norm(q)
  // il nome più lungo vince ("BAR ROMA 2" prima di "BAR ROMA")
  return [...kam.clients].sort((a, b) => b.name.length - a.name.length).find((c) => t.includes(norm(c.name)))
}

export async function rispondi(domanda: string, { kam, orders }: Contesto): Promise<Risposta> {
  await new Promise((r) => setTimeout(r, 1200)) // il modello vero ci metterà un po'
  const q = domanda.toLowerCase()
  const c = trovaCliente(domanda, kam)

  if (/ordin/.test(q)) {
    if (!c) return { text: `${ANTEPRIMA}\n\nPer quale cliente? Scrivi il nome come nel file, per esempio «Nuovo ordine per ${kam.clients[0]?.name ?? "…"}».` }
    const o = lastOrder(orders, kam.name, c.name)
    if (!o) return { text: `${ANTEPRIMA}\n\nPer ${c.name} non ci sono ordini salvati con Fonte da cui partire. Puoi aprire Ordini e scriverlo tu.` }
    const quando = new Date(o.date || o.savedAt).toLocaleDateString("it-IT")
    return {
      text: `${ANTEPRIMA}\n\nHo preparato un ordine per ${c.name} uguale all'ultimo (${quando}). Controllalo in Ordini: lì lo salvi tu.`,
      proposta: { client: o.client, orderId: o.id, date: quando, lines: o.lines.filter((l) => l.ped > 0), litri: o.litri },
    }
  }
  if (/chiam/.test(q)) {
    // clienti che l'anno scorso compravano e questo mese non hanno ancora ordinato
    const fermi = kam.clients.filter((x) => x.cons === 0 && x.y25 > 0).sort((a, b) => b.y25 - a.y25).slice(0, 3)
    return {
      text: fermi.length
        ? `${ANTEPRIMA}\n\nQuesto mese non hanno ancora ordinato:\n${fermi.map((x) => `• ${x.name} (${nf.format(x.y25)} L nel 2025)`).join("\n")}`
        : `${ANTEPRIMA}\n\nTutti i clienti hanno già ordinato questo mese.`,
    }
  }
  if (/mese|come va/.test(q)) {
    const t = totals(kam.clients)
    return { text: `${ANTEPRIMA}\n\nFinora ${nf.format(t.cons)} L, stima di chiusura ${nf.format(t.stima)} L${t.vs25 != null ? ` (${pf.format(t.vs25 * 100)}% sul 2025)` : ""}.` }
  }
  if (/whatsapp|riepilog/.test(q)) {
    const t = totals(kam.clients)
    return { text: `${ANTEPRIMA}\n\n${kam.name}: ${nf.format(t.cons)} L finora, stima ${nf.format(t.stima)} L. Il testo completo da copiare è nella pagina Riepilogo.` }
  }
  return { text: `${ANTEPRIMA}\n\nPer ora so rispondere solo agli esempi qui sotto. Quando Nami sarà attiva potrai chiedere quello che vuoi sui tuoi clienti.` }
}
