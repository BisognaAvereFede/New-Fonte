import * as React from "react"
import { nf, totals, type Kam } from "@/lib/analitico"
import { norm, type OrderLine } from "@/lib/ordini"
import { lastOrder, type SavedOrder } from "@/lib/storage"

export const AI_SIZE = "circa 2,5 GB"
type EngineState = { status: "idle" | "offline" | "missing" | "downloading" | "ready" | "error"; progress: number | null; error: string | null }
type NamiAPI = { status(): Promise<EngineState>; install(): Promise<EngineState>; cancel(): Promise<void>; chat(question: string, context: string): Promise<string>; subscribe(callback: (state: EngineState) => void): () => void }
declare global { interface Window { fonteNami?: NamiAPI } }
type AiState = { saved: string | null; engine: EngineState }
const KEY = "fonte-ai-real"
const read = () => { try { return localStorage.getItem(KEY) } catch { return null } }
const write = (value: string) => { try { localStorage.setItem(KEY, value); return true } catch { return false } }
let state: AiState = { saved: read(), engine: { status: "idle", progress: null, error: null } }
const subs = new Set<() => void>()
const set = (next: Partial<AiState>) => { state = { ...state, ...next }; subs.forEach((f) => f()) }
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
if (typeof window !== "undefined" && window.fonteNami) {
  window.fonteNami.subscribe((engine) => set({ engine }))
  void window.fonteNami.status().then((engine) => set({ engine })).catch(() => set({ engine: { status: "offline", progress: null, error: "Ollama non è disponibile." } }))
}
export function useAssistente() {
  const s = React.useSyncExternalStore(subscribe, () => state)
  return { installed: s.saved === "installed" && s.engine.status === "ready", enabled: s.saved === "installed", asked: s.saved != null, progress: s.engine.status === "downloading" ? s.engine.progress ?? 0 : null, status: s.engine.status, error: s.engine.error }
}
export async function installa(onDone?: () => void) {
  if (!window.fonteNami) { set({ engine: { status: "offline", progress: null, error: "Nami è disponibile nell'app desktop per Windows." } }); return }
  try {
    const current = await window.fonteNami.status()
    if (current.status === "offline") { set({ engine: current }); return }
    const result = current.status === "ready" ? current : await window.fonteNami.install()
    set({ engine: result })
    if (result.status === "ready") {
      if (!write("installed")) { set({ engine: { status: "error", progress: null, error: "Modello scaricato, ma non riesco a salvare l'attivazione. Controlla lo spazio disponibile." } }); return }
      set({ saved: "installed" }); onDone?.()
    }
  } catch { set({ engine: { status: "error", progress: null, error: "Impossibile avviare Nami. Controlla Ollama e riprova." } }) }
}
export const annullaInstallazione = () => window.fonteNami?.cancel()
export const nonOra = () => { write("no"); set({ saved: "no" }) }
// The model can be shared by other applications, so disabling does not delete it.
export const disinstalla = nonOra

export type Proposta = { client: string; orderId: number; date: string; lines: OrderLine[]; litri: number }
export type Risposta = { text: string; proposta?: Proposta }
export type Contesto = { kam: Kam; orders: SavedOrder[]; history?: Array<{ from: "user" | "assistant"; text: string }> }
function trovaCliente(q: string, kam: Kam) {
  const t = norm(q)
  return [...kam.clients].sort((a, b) => b.name.length - a.name.length).find((c) => t.includes(norm(c.name)))
}
export async function rispondi(domanda: string, { kam, orders, history = [] }: Contesto): Promise<Risposta> {
  if (!window.fonteNami || state.saved !== "installed") throw new Error("Attiva Nami nelle impostazioni.")
  const q = domanda.toLowerCase(), c = trovaCliente(domanda, kam)
  if (/\b(ordine|ordini|riordina)\b/.test(q) && /\b(nuovo|ripeti|prepara|crea|riordina)\b/.test(q)) {
    if (!c) return { text: `Per quale cliente? Scrivi il nome come nel file, per esempio «Nuovo ordine per ${kam.clients[0]?.name ?? "…"}».` }
    const o = lastOrder(orders, kam.name, c.name)
    if (!o) return { text: `Per ${c.name} non ci sono ordini salvati con Fonte da cui partire. Puoi aprire Ordini e scriverlo tu.` }
    const quando = new Date(o.date || o.savedAt).toLocaleDateString("it-IT")
    return { text: `Ho preparato una proposta per ${c.name} uguale all'ultimo ordine (${quando}). Controllala in Ordini: la salvi soltanto tu.`, proposta: { client: o.client, orderId: o.id, date: quando, lines: o.lines.filter((l) => l.ped > 0), litri: o.litri } }
  }
  const selected = c ? [c, ...kam.clients.filter((x) => x !== c)] : kam.clients
  let sample = selected.slice(0, 100)
  const relevantOrders = orders.filter((o) => o.kam === kam.name && (!c || norm(o.client) === norm(c.name)))
  let recentOrders = relevantOrders.slice(-30)
  const t = totals(kam.clients)
  const buildContext = () => JSON.stringify({ agente: kam.name, totaleClienti: kam.clients.length, clientiInclusi: sample.length, datiClientiIncompleti: sample.length < kam.clients.length, totaliCalcolati: t, clienti: sample, ordiniDisponibili: relevantOrders.length, ordiniInclusi: recentOrders.length, storicoOrdiniIncompleto: recentOrders.length < relevantOrders.length, ordini: recentOrders, cronologiaRecente: history.slice(-4).map((m) => ({ ruolo: m.from, testo: m.text.slice(0, 800) })) })
  let context = buildContext()
  while (context.length > 20000 && (sample.length > 1 || recentOrders.length > 0)) {
    if (recentOrders.length > 0) recentOrders = recentOrders.slice(1)
    else sample = sample.slice(0, -1)
    context = buildContext()
  }
  if (context.length > 20000) throw new Error("I dati disponibili sono troppo lunghi per il modello locale. Riduci la domanda o il file e riprova.")
  const answer = await window.fonteNami.chat(domanda, context)
  const limits = [sample.length < kam.clients.length ? `dettagli di ${nf.format(sample.length)} clienti su ${nf.format(kam.clients.length)} (totali completi)` : "", recentOrders.length < relevantOrders.length ? `${nf.format(recentOrders.length)} ordini recenti su ${nf.format(relevantOrders.length)}` : ""].filter(Boolean)
  return { text: answer + (limits.length ? `\n\nDati disponibili a Nami: ${limits.join("; ")}.` : "") }
}
