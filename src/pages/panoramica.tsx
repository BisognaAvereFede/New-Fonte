import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { L, Tip } from "@/components/kit"
import type { View } from "@/components/nav"
import { FamiliesCard, Kpis, WeeksCard } from "@/components/stats"
import { totals } from "@/lib/analitico"
import type { PageProps } from "@/pages/types"

// Il pulsante in fondo a una card: porta alla pagina che approfondisce quella card.
// È una funzione, non un componente: la Card mette sulla fascia grigia solo un CardFooter figlio diretto.
const goFooter = (text: string, label: string, tip: string, onClick: () => void) => {
  return (
    <CardFooter>
      {text}
      <Tip tip={tip}>
        <Button size="sm" variant="secondary" style={{ marginInlineStart: "auto" }} onClick={onClick}>
          {label}
        </Button>
      </Tip>
    </CardFooter>
  )
}

export function Panoramica({ fonte, openClient, go }: PageProps) {
  const to = (v: View) => () => go(v)
  const k = fonte.file!.kams[fonte.kam]
  const t = totals(k.clients)
  const top = [...k.clients].sort((a, b) => b.stima - a.stima).slice(0, 5)

  return (
    <div className="f-stack" style={{ gap: 16 }}>
      <div className="f-overview-intro"><div><p className="f-overview-intro__label">IL TUO RIEPILOGO</p><p className="f-muted">{new Date().toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" })}</p></div><div className="f-row"><Button size="sm" variant="secondary" onClick={to("clienti")}>Apri clienti</Button><Button size="sm" variant="secondary" onClick={to("orders")}>Storico ordini</Button></div></div>
      <p className="f-source-note">Dati da {fonte.file!.name} · Aggiornati il {new Date(fonte.file!.lastModified).toLocaleString("it-IT")}</p>
      <Kpis t={t} />
      <div className="f-grid f-grid--2">
        <WeeksCard t={t} footer={goFooter("Come chiuderà il mese?", "Andamento", "Previsione di fine mese e i mesi a confronto", to("andamento"))} />
        <FamiliesCard t={t} names={k.famNames} />
      </div>
      <Card>
        <CardHeader title="I 5 clienti principali" description="Per stima di chiusura" />
        <CardContent>
          <ol className="f-list">
            {top.map((c, i) => (
              <li key={c.name} data-client={c.name}>
                <span className="f-muted f-num">{i + 1}</span>
                <span className="f-grow">
                  <Tip tip="Apri la scheda del cliente"><button type="button" className="f-plain" onClick={() => openClient(c.name)}>{c.name}</button></Tip>
                </span>
                <span className="f-num">{L(c.stima)}</span>
              </li>
            ))}
          </ol>
        </CardContent>
        {goFooter(`${k.clients.length} clienti in tutto`, "Tutti i clienti", "L'elenco completo, con preferiti e note", to("clienti"))}
      </Card>
    </div>
  )
}
