// Top e flop: una lettura immediata dei movimenti rispetto al 2025.
import { ChartDecreaseIcon, ChartIncreaseIcon, UserAdd01Icon, UserRemove01Icon } from "@hugeicons/core-free-icons"
import { Badge, type BadgeTone } from "@/components/ui/badge"
import { Icon } from "@/components/icon"
import { L, Tip } from "@/components/kit"
import { nf, type Client } from "@/lib/analitico"
import type { PageProps } from "@/pages/types"

type Group = {
  key: "up" | "down" | "lost" | "fresh"
  title: string
  desc: string
  tone: BadgeTone
  icon: typeof ChartIncreaseIcon
  items: { c: Client; value: number; right: string }[]
}

const signedLitres = (value: number) => `${value > 0 ? "+" : ""}${nf.format(value)} L`

export function TopFlop({ fonte, openClient }: PageProps) {
  const clients = fonte.file!.kams[fonte.kam].clients
  const diff = (client: Client) => client.stima - client.y25
  const up = clients.filter((client) => diff(client) > 0).sort((a, b) => diff(b) - diff(a)).slice(0, 5)
  const down = clients.filter((client) => diff(client) < 0).sort((a, b) => diff(a) - diff(b)).slice(0, 5)
  const lost = clients.filter((client) => client.y25 > 0 && !client.stima && !client.cons).sort((a, b) => b.y25 - a.y25)
  const fresh = clients.filter((client) => !client.y25 && client.stima > 0).sort((a, b) => b.stima - a.stima)
  const balance = clients.reduce((total, client) => total + diff(client), 0)
  const moving = clients.filter((client) => diff(client) !== 0).length

  const groups: Group[] = [
    {
      key: "up", title: "In crescita", desc: "I 5 incrementi più forti", tone: "success", icon: ChartIncreaseIcon,
      items: up.map((c) => ({ c, value: diff(c), right: signedLitres(diff(c)) })),
    },
    {
      key: "down", title: "In calo", desc: "Le 5 riduzioni più importanti", tone: "danger", icon: ChartDecreaseIcon,
      items: down.map((c) => ({ c, value: Math.abs(diff(c)), right: signedLitres(diff(c)) })),
    },
    {
      key: "lost", title: "Clienti persi", desc: "Attivi nel 2025, oggi senza stima né ordini", tone: "warning", icon: UserRemove01Icon,
      items: lost.map((c) => ({ c, value: c.y25, right: L(c.y25) })),
    },
    {
      key: "fresh", title: "Nuovi clienti", desc: "Senza storico 2025, oggi con una stima", tone: "info", icon: UserAdd01Icon,
      items: fresh.map((c) => ({ c, value: c.stima, right: L(c.stima) })),
    },
  ]

  return (
    <div className="f-stack f-movers">
      <header className="f-movers-summary">
          <div className="f-movers-summary__copy">
            <p className="f-movers-summary__eyebrow">CONFRONTO CON IL 2025</p>
            <h2>Il portafoglio {balance > 0 ? "è in crescita" : balance < 0 ? "è in calo" : "è stabile"}</h2>
            <p>{moving} {moving === 1 ? "cliente ha" : "clienti hanno"} una stima diversa dallo scorso anno.</p>
          </div>
          <div className="f-movers-summary__value">
            <span>Saldo stimato</span>
            <strong className="f-num" data-direction={balance > 0 ? "up" : balance < 0 ? "down" : undefined}>{signedLitres(balance)}</strong>
          </div>
      </header>

      <div className="f-grid f-grid--2 f-movers-grid">
        {groups.map((group) => {
          const max = Math.max(1, ...group.items.map((item) => item.value))
          return (
            <section key={group.key} className="f-mover-card" data-kind={group.key}>
              <header className="f-mover-heading">
                <span className="f-mover-card__icon"><Icon icon={group.icon} size={17} /></span>
                <div><h3>{group.title}</h3><p>{group.desc}</p></div>
                <Badge tone={group.tone}>{nf.format(group.items.length)}</Badge>
              </header>
                {group.items.length ? (
                  <ol className="f-mover-list">
                    {group.items.map(({ c, value, right }, index) => (
                      <li key={c.name} data-client={c.name}>
                        <span className="f-mover-list__rank f-num" aria-hidden="true">{index + 1}</span>
                        <div className="f-mover-list__main">
                          <div className="f-mover-list__line">
                            <Tip tip="Apri la scheda del cliente">
                              <button type="button" className="f-plain f-mover-list__name" onClick={() => openClient(c.name)}>{c.name}</button>
                            </Tip>
                            <strong className="f-num">{right}</strong>
                          </div>
                          <div className="f-mover-list__track" aria-hidden="true">
                            <span style={{ width: `${Math.max(4, (value / max) * 100)}%` }} />
                          </div>
                        </div>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <div className="f-mover-empty">
                    <span className="f-mover-card__icon"><Icon icon={group.icon} size={17} /></span>
                    <div><strong>Nessun cliente</strong><p>Non ci sono movimenti in questa categoria.</p></div>
                  </div>
                )}
            </section>
          )
        })}
      </div>
    </div>
  )
}
