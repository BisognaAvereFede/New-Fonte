import * as React from "react"
import { Search01Icon } from "@hugeicons/core-free-icons"
import { PageSectionHeader } from "@/components/page-section"
import { ClientTable, EmptyState, SearchField } from "@/components/kit"
import { loadNotes, noteOf } from "@/lib/note"
import type { PageProps } from "@/pages/types"

export function Clienti({ fonte, favs, openClient }: PageProps) {
  const k = fonte.file!.kams[fonte.kam]
  const [q, setQ] = React.useState("")
  const [notes, setNotes] = React.useState<Record<string, string>>({})
  // le note si scrivono nella scheda cliente: saveNote avvisa con l'evento "fonte-notes"
  React.useEffect(() => {
    const load = () => loadNotes().then(setNotes)
    load()
    addEventListener("fonte-notes", load)
    return () => removeEventListener("fonte-notes", load)
  }, [])
  const query = q.trim().toLowerCase()
  const list = k.clients.filter((c) => !query || c.name.toLowerCase().includes(query) || noteOf(notes, k.name, c.name).toLowerCase().includes(query))
  const showBudget = k.clients.some((c) => c.budget > 0)
  return (
    <section className="f-section">
      <PageSectionHeader
        title={`${list.length} ${list.length === 1 ? "cliente" : "clienti"}`}
        description="Preferiti in cima. Clic su una riga per la scheda cliente, dove scrivere anche una nota."
        action={<SearchField value={q} onChange={setQ} placeholder="Cerca cliente o nota…" label="Cerca cliente" />}
      />
      <div>
        <ClientTable
          clients={list}
          showBudget={showBudget}
          isFav={(n) => favs.isFav(k.name, n)}
          toggleFav={(n) => favs.toggleFav(k.name, n)}
          onOpen={openClient}
          note={(n) => noteOf(notes, k.name, n)}
          empty={<EmptyState icon={Search01Icon} title="Nessun cliente trovato" text={`Nessun nome o nota contiene "${q}".`} />}
        />
      </div>
    </section>
  )
}
