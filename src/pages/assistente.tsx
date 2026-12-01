// Assistente AI: solo la grafica della chat. Le risposte arrivano da rispondi() in lib/assistente (oggi finto).
import * as React from "react"
import { createPortal } from "react-dom"
import Markdown from "react-markdown"
import remarkGfm from "remark-gfm"
import { AiMagicIcon, Attachment01Icon, Chat01Icon, Copy01Icon, Delete02Icon, PlusSignIcon, Refresh01Icon, ShoppingCart01Icon, ThumbsDownIcon, ThumbsUpIcon, Tick02Icon } from "@hugeicons/core-free-icons"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Icon } from "@/components/icon"
import { NamiDrop } from "@/components/nami-drop"
import { NamiDictation } from "@/components/nami-dictation"
import { PromptComposer } from "@/components/prompt-composer"
import { IconButton } from "@/components/ui/icon-button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { EmptyState, L, Tip } from "@/components/kit"
import { Avanzamento, avvia } from "@/components/assistente"
import {
  Confirmation, ConfirmationActions, ConfirmationTitle, Conversation, ConversationContent, ConversationEmptyState, Loader,
  Message, MessageAction, MessageActions, MessageContent,
} from "@/components/ai-elements"
import { rispondi, useAssistente, type Proposta } from "@/lib/assistente"
import { loadOrders } from "@/lib/storage"
import type { PageProps } from "@/pages/types"

type Msg = { id: number; from: "user" | "assistant"; text: string; attachments?: string[]; proposta?: Proposta; chiusa?: "annullata" | "aperta" }
type Chat = { id: string; title: string; updatedAt: number; messages: Msg[] }

const CHATS_KEY = "fonte-ai-chats"
const newChat = (): Chat => ({ id: crypto.randomUUID?.() ?? String(Date.now()), title: "Nuova chat", updatedAt: Date.now(), messages: [] })
const readChats = (): Chat[] => {
  try {
    const saved = JSON.parse(localStorage.getItem(CHATS_KEY) ?? "[]")
    if (Array.isArray(saved) && saved.length) return saved
  } catch {
    // Se i dati locali non sono leggibili, si riparte da una chat vuota.
  }
  return [newChat()]
}
const chatTitle = (text: string) => {
  const clean = text.replace(/\s+/g, " ").trim()
  return clean.length > 38 ? `${clean.slice(0, 38).trim()}…` : clean || "Chat con allegati"
}

function NamiMarkdown({ text }: { text: string }) {
  return (
    <div className="nami-markdown">
      <Markdown remarkPlugins={[remarkGfm]} skipHtml disallowedElements={["img"]}>{text}</Markdown>
    </div>
  )
}

export function Assistente({ fonte, newOrder }: PageProps) {
  const [rail, setRail] = React.useState<HTMLElement | null>(null)
  React.useLayoutEffect(() => {
    setRail(document.getElementById("nami-chat-rail"))
  }, [])
  const { installed, progress } = useAssistente()
  const [chats, setChats] = React.useState<Chat[]>(readChats)
  const [activeId, setActiveId] = React.useState(() => chats[0].id)
  const [text, setText] = React.useState("")
  const [files, setFiles] = React.useState<File[]>([])
  const [busy, setBusy] = React.useState(false)
  const [copied, setCopied] = React.useState<number | null>(null)
  const [rating, setRating] = React.useState<Record<number, "up" | "down" | undefined>>({})
  const composer = React.useRef<HTMLDivElement>(null)
  const kam = fonte.file!.kams[fonte.kam]
  const active = chats.find((chat) => chat.id === activeId) ?? chats[0]
  const msgs = active?.messages ?? []

  React.useEffect(() => {
    try { localStorage.setItem(CHATS_KEY, JSON.stringify(chats)) } catch { /* La cronologia resta disponibile per questa visita. */ }
  }, [chats])

  const setMsgs = React.useCallback((update: React.SetStateAction<Msg[]>) => {
    setChats((current) => current.map((chat) => {
      if (chat.id !== activeId) return chat
      const messages = typeof update === "function" ? update(chat.messages) : update
      return { ...chat, messages, updatedAt: Date.now() }
    }))
  }, [activeId])

  const createChat = () => {
    const chat = newChat()
    setChats((current) => [chat, ...current])
    setActiveId(chat.id)
    setText("")
    setFiles([])
    window.setTimeout(() => composer.current?.querySelector<HTMLElement>('[role="textbox"]')?.focus(), 0)
  }
  const removeChat = (id: string) => {
    setChats((current) => {
      const remaining = current.filter((chat) => chat.id !== id)
      const next = remaining.length ? remaining : [newChat()]
      if (id === activeId) setActiveId(next[0].id)
      return next
    })
  }

  if (!installed)
    return (
      <section className="f-section">
        <div>
          <EmptyState
            bare
            tall
            icon={AiMagicIcon}
            title="L’anteprima di Nami non è attiva"
            text={`Attiva l’anteprima di Nami. L’installazione è simulata e il modello AI non è ancora disponibile.`}
            action={progress != null ? <div style={{ width: 260 }}><Avanzamento progress={progress} /></div> : <Button size="sm" onClick={avvia}>Installa</Button>}
          />
        </div>
      </section>
    )

  async function send(q: string) {
    q = q.trim()
    if ((!q && !files.length) || busy) return
    const attachments = files.map((f) => f.name)
    const shownText = q || "Ho allegato dei file."
    setText("")
    setFiles([])
    setChats((current) => current.map((chat) => chat.id === activeId ? {
      ...chat,
      title: chat.messages.length ? chat.title : chatTitle(shownText),
      updatedAt: Date.now(),
      messages: [...chat.messages, { id: chat.messages.length, from: "user", text: shownText, attachments }],
    } : chat))
    setBusy(true)
    try {
      const r = await rispondi(q, { kam, orders: await loadOrders() })
      setMsgs((m) => [...m, { id: m.length, from: "assistant", ...r }])
    } finally {
      setBusy(false)
    }
  }
  const close = (id: number, chiusa: Msg["chiusa"]) => setMsgs((m) => m.map((x) => (x.id === id ? { ...x, chiusa } : x)))
  const copy = async (id: number, value: string) => {
    let ok = await navigator.clipboard?.writeText(value).then(() => true, () => false)
    if (!ok) {
      const area = document.createElement("textarea")
      area.value = value
      area.style.position = "fixed"
      area.style.opacity = "0"
      document.body.append(area)
      area.select()
      ok = document.execCommand("copy")
      area.remove()
    }
    if (!ok) return
    setCopied(id)
    window.setTimeout(() => setCopied((current) => current === id ? null : current), 2000)
  }
  const retry = (id: number) => {
    const index = msgs.findIndex((m) => m.id === id)
    const question = [...msgs.slice(0, index)].reverse().find((m) => m.from === "user")?.text
    if (question) void send(question)
  }
  return (
    <div className="f-ai">
      {rail && createPortal(<aside className="f-ai-history" aria-label="Chat di Nami">
        <div className="f-ai-history__head">
          <div>
            <strong>Chat</strong>
            <span>{chats.length} {chats.length === 1 ? "conversazione" : "conversazioni"}</span>
          </div>
          <IconButton size="sm" variant="secondary" icon={PlusSignIcon} label="Nuova chat" onClick={createChat} />
        </div>
        <ScrollArea className="f-ai-history__scroll" orientation="both" fade aria-label="Cronologia chat">
          <nav className="f-ai-history__list" aria-label="Cronologia chat">
            {[...chats].sort((a, b) => b.updatedAt - a.updatedAt).map((chat) => (
              <div className="f-ai-history__row" data-active={chat.id === activeId || undefined} key={chat.id}>
                <Button variant="ghost" size="sm" className="f-ai-history__chat" aria-current={chat.id === activeId ? "page" : undefined} icon={<Icon icon={Chat01Icon} size={16} />} onClick={() => setActiveId(chat.id)}>
                  <span>
                  <strong>{chat.title}</strong>
                  <small>{chat.messages.length ? `${chat.messages.length} messaggi` : "Ancora vuota"}</small>
                  </span>
                </Button>
                <IconButton className="f-ai-history__delete" size="sm" icon={Delete02Icon} label={`Elimina ${chat.title}`} onClick={() => removeChat(chat.id)} />
              </div>
            ))}
          </nav>
        </ScrollArea>
      </aside>, rail)}
      <div className="f-ai__conversation" aria-label="Chat con Nami">
        <Conversation>
          {!msgs.length ? (
            <div className="nami-welcome"><NamiDrop /><ConversationEmptyState title="Ciao, sono Nami. Cosa prepariamo?" description="Scrivi una domanda per iniziare. Le proposte non vengono mai salvate nell'Excel senza il tuo intervento." /></div>
          ) : (
            <ConversationContent>
              {msgs.map((m) => (
                <Message key={m.id} from={m.from}>
                  <MessageContent>
                    {m.from === "assistant" && <Badge tone="warning">Anteprima</Badge>}
                    <NamiMarkdown text={m.text} />
                    {!!m.attachments?.length && <div className="f-ai__attachments">{m.attachments.map((name, i) => <span className="f-ai__file" key={`${name}-${i}`}><Icon icon={Attachment01Icon} size={14} />{name}</span>)}</div>}
                    {m.proposta && (
                      <Confirmation>
                        <ConfirmationTitle icon={<Icon icon={ShoppingCart01Icon} />} title="Ordine proposto" description={`${m.proposta.client} · come l'ordine del ${m.proposta.date}`} />
                        <ul className="f-list">
                          {m.proposta.lines.map((l) => (
                            <li key={l.code + l.name}>
                              <span className="f-grow">{l.name}</span>
                              <span className="f-muted f-num">{l.ped} ped.</span>
                              <span className="f-num">{L(l.litri)}</span>
                            </li>
                          ))}
                        </ul>
                        <ConfirmationActions>
                          <span className="f-num">Totale {L(m.proposta.litri)}</span>
                          {m.chiusa ? (
                            <Badge tone={m.chiusa === "aperta" ? "info" : "neutral"}>{m.chiusa === "aperta" ? "Aperto in Ordini" : "Annullato"}</Badge>
                          ) : (
                            <span style={{ display: "flex", gap: 8 }}>
                              <Button size="sm" variant="ghost" onClick={() => close(m.id, "annullata")}>Annulla</Button>
                              <Tip tip="Lo controlli e lo salvi tu in Ordini">
                                <Button size="sm" onClick={() => (close(m.id, "aperta"), newOrder(m.proposta!.client, true, m.proposta!.orderId))}>Apri in Ordini</Button>
                              </Tip>
                            </span>
                          )}
                        </ConfirmationActions>
                      </Confirmation>
                    )}
                    {m.from === "assistant" && (
                      <MessageActions>
                        <MessageAction icon={copied === m.id ? Tick02Icon : Copy01Icon} label={copied === m.id ? "Copiato" : "Copia risposta"} onClick={() => void copy(m.id, m.text)} />
                        <MessageAction icon={ThumbsUpIcon} label="Risposta utile" pressed={rating[m.id] === "up"} onClick={() => setRating((current) => ({ ...current, [m.id]: current[m.id] === "up" ? undefined : "up" }))} />
                        <MessageAction icon={ThumbsDownIcon} label="Risposta poco utile" pressed={rating[m.id] === "down"} onClick={() => setRating((current) => ({ ...current, [m.id]: current[m.id] === "down" ? undefined : "down" }))} />
                        <MessageAction icon={Refresh01Icon} label="Rigenera risposta" disabled={busy} onClick={() => retry(m.id)} />
                      </MessageActions>
                    )}
                  </MessageContent>
                </Message>
              ))}
              {busy && (
                <Message from="assistant">
                  <Loader phases={["Leggo il file", "Preparo la risposta"]} />
                </Message>
              )}
            </ConversationContent>
          )}
        </Conversation>
        <div className="f-ai__composer" ref={composer}>
          <PromptComposer
            inlineMarkdownLists
            className="nami-composer"
            placeholder="Chiedi a Nami…"
            value={text}
            onValueChange={setText}
            onSubmit={send}
            status={busy ? "submitted" : "ready"}
            toolbar={!busy && (
              <NamiDictation key={activeId} onText={(dictated) => {
                setText((draft) => draft.trimEnd() ? `${draft.trimEnd()} ${dictated}` : dictated)
                composer.current?.querySelector<HTMLElement>('[role="textbox"]')?.focus()
              }} />
            )}
            allowEmpty={files.length > 0}
            onFilesSelected={(added) => setFiles((current) => [...current, ...added])}
            attachments={files.length > 0 && files.map((file, i) => (
              <span className="f-ai__file" key={`${file.name}-${i}`}>
                <Icon icon={Attachment01Icon} size={14} />
                {file.name}
                <button type="button" aria-label={`Rimuovi ${file.name}`} onClick={() => setFiles((current) => current.filter((_, n) => n !== i))}>×</button>
              </span>
            ))}
          />
          <p className="f-muted f-ai__note">Invio per mandare · Maiusc+Invio per andare a capo</p>
        </div>
      </div>
    </div>
  )
}
