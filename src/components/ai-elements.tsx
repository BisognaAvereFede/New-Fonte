// I pezzi della chat con la stessa struttura e gli stessi nomi di shadcn AI Elements (https://ui.shadcn.com/docs/ai-elements),
// scritti senza Tailwind con i token AffectUI e i suoi componenti dentro (scelta dell'utente: niente nuovi pacchetti).
// Solo i pezzi che servono a Fonte: Conversation, Message, Suggestion, PromptInput, Loader, Confirmation.
import { NamiFigure } from "@/components/nami-drop"
import * as React from "react"
import { ArrowUp02Icon } from "@hugeicons/core-free-icons"
import { Button, type ButtonProps } from "@/components/ui/button"
import { IconButton } from "@/components/ui/icon-button"
import { TextArea, type TextAreaProps } from "@/components/ui/text-area"
import { ThinkingLoader } from "@/components/ui/thinking-loader"
import { EmptyState } from "@/components/kit"
import type { HugeIcon } from "@/components/icon"

type Div = React.ComponentProps<"div">
const cx = (...c: (string | undefined | false)[]) => c.filter(Boolean).join(" ")

/* ---------- Conversation: l'elenco dei messaggi, scende da solo all'ultimo ---------- */
export function Conversation({ className, ...rest }: Div) {
  return <div role="log" aria-live="polite" className={cx("f-conv", className)} {...rest} />
}
export function ConversationContent({ children, className, ...rest }: Div) {
  const end = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => void end.current?.scrollIntoView({ block: "nearest" }))
  return (
    <div className={cx("f-conv__content", className)} {...rest}>
      {children}
      <div ref={end} className="f-conv__end" />
    </div>
  )
}
export function ConversationEmptyState({ title, description, icon, children }: { title: string; description?: string; icon?: HugeIcon; children?: React.ReactNode }) {
  return <EmptyState bare icon={icon ?? null} title={title} text={description} action={children} />
}

/* ---------- Message ---------- */
export function Message({ from, className, children, ...rest }: Div & { from: "user" | "assistant" }) {
  return (
    <div data-from={from} className={cx("f-chat-msg", className)} {...rest}>
      {from === "assistant" && (
        <span className="nami-avatar" role="img" aria-label="Nami">
          <NamiFigure look={{ x: 18, y: -3 }} />
        </span>
      )}
      {children}
    </div>
  )
}
export function MessageContent({ className, ...rest }: Div) {
  return <div className={cx("f-chat-msg__content", className)} {...rest} />
}
export function MessageActions({ className, ...rest }: Div) {
  return <div className={cx("f-chat-msg__actions", className)} {...rest} />
}
export function MessageAction({ icon, label, pressed, ...rest }: Omit<React.ComponentProps<typeof IconButton>, "icon" | "label" | "pressed"> & { icon: HugeIcon; label: string; pressed?: boolean }) {
  return <IconButton icon={icon} label={label} size="sm" pressed={pressed} {...rest} />
}

/* ---------- Suggestion ---------- */
export function Suggestions({ className, ...rest }: Div) {
  return <div className={cx("f-suggestions", className)} {...rest} />
}
export function Suggestion({ suggestion, onClick, ...rest }: Omit<ButtonProps, "onClick"> & { suggestion: string; onClick?: (s: string) => void }) {
  return <Button size="sm" variant="secondary" onClick={() => onClick?.(suggestion)} {...rest}>{rest.children ?? suggestion}</Button>
}

/* ---------- PromptInput: Invio manda, Maiusc+Invio va a capo ---------- */
export function PromptInput({ className, onSubmit, ...rest }: Omit<React.ComponentProps<"form">, "onSubmit"> & { onSubmit: () => void }) {
  return <form className={cx("f-prompt", className)} onSubmit={(e) => (e.preventDefault(), onSubmit())} {...rest} />
}
export function PromptInputTextarea({ onKeyDown, ...rest }: TextAreaProps) {
  return (
    <div className="f-prompt__body">
      <TextArea
        minRows={1}
        maxRows={6}
        onKeyDown={(e) => {
          onKeyDown?.(e)
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) (e.preventDefault(), e.currentTarget.form?.requestSubmit())
        }}
        {...rest}
      />
    </div>
  )
}
export function PromptInputSubmit({ disabled, className }: { disabled?: boolean; className?: string }) {
  return <IconButton type="submit" className={className} icon={ArrowUp02Icon} label="Invia" variant="primary" disabled={disabled} />
}

/* ---------- Loader: mentre l'assistente risponde ---------- */
export function Loader({ phases }: { phases: string[] }) {
  return <ThinkingLoader size="sm" phases={phases} />
}

/* ---------- Confirmation: un'azione che l'assistente propone e che decide la persona ---------- */
export function Confirmation({ className, ...rest }: Div) {
  return <div role="group" className={cx("f-confirm", className)} {...rest} />
}
export function ConfirmationTitle({ icon, title, description }: { icon?: React.ReactNode; title: string; description?: string }) {
  return (
    <div className="f-confirm__title">
      {icon}
      <div>
        <div style={{ fontWeight: 500 }}>{title}</div>
        {description && <div className="f-muted">{description}</div>}
      </div>
    </div>
  )
}
export function ConfirmationActions({ className, ...rest }: Div) {
  return <div className={cx("f-confirm__actions", className)} {...rest} />
}
