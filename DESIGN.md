# DESIGN.md — Fonte

Fonte non ha scelte di design sue. L'aspetto e i componenti vengono **sempre da AffectUI e shadcn/ui**; le parti non disponibili nei registry seguono gli stessi pattern e token.

## Regole

- **Componenti**: usa sempre elementi AffectUI gratuiti (MIT) e shadcn/ui, in `src/components/ui/`, installati tramite il registry shadcn. Per AffectUI:
  `npx shadcn@latest add https://www.affectui.com/r/<slug>.json`. Non si riscrivono i loro stili: si cambiano solo contenuti e props.
- **Colori, raggi, font, ombre, movimento**: i token `--aui-*` di AffectUI con i loro valori predefiniti
  (es. `--aui-ink`, `--aui-muted`, `--aui-surface`, `--aui-subtle`, `--aui-border`, `--aui-radius`, `--aui-font`, `--aui-ease`).
  Fonte non li cambia. Le parti costruite a mano (sidebar, tabelle, grafici, toast, ricerca ⌘K) usano gli stessi token
  con gli stessi valori di riserva, in `src/index.css`.
- **Tema scuro**: come AffectUI, classe `dark` su `<html>`. Chiaro / scuro / sistema dal menu account.
- **Icone**: Hugeicons gratuite (`@hugeicons/core-free-icons`), le stesse che usano i componenti AffectUI.
- **Movimento**: quello dentro i componenti. Con `prefers-reduced-motion` si ferma, come in AffectUI.
- **Colori delle serie**: token AffectUI fissi in tutta l'app — consuntivo `--aui-blue`, stima `--aui-green`,
  2025 `--aui-border-strong` (grigio), previsione `--aui-amber`.

## Pezzi che AffectUI gratuito non ha

Esistono solo in Pro (App Shell, Toaster, Command Menu, Combobox, Data Table, Stat Card, Trend Chart). La shell segue App Shell "inset": finestra grigia, sidebar senza bordo con ricerca e account, pagina in un pannello bianco arrotondato.
L'utente ha scelto di non usare Pro: sono costruiti in `src/components/` con i token sopra.

## Assistente AI
La chat (`src/components/ai-elements.tsx`) segue la struttura e i nomi di shadcn AI Elements
(Conversation, Message, Suggestion, PromptInput, Loader, Confirmation), scelta dell'utente, ma senza Tailwind:
dentro usa i componenti AffectUI e i token `--aui-*`. Il "motore" è `rispondi()` in `src/lib/assistente.ts` (oggi finto).
