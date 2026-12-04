export function backupProblem(error: unknown, stage: "lettura" | "salvataggio"): string {
  const raw = error instanceof Error ? `${error.name}: ${error.message}` : String(error)
  if (/ENOSPC|QuotaExceededError/i.test(raw)) return "Spazio insufficiente per creare la copia. Libera spazio e riprova."
  if (/EACCES|EPERM|Access is denied/i.test(raw)) return "Permesso negato durante il salvataggio della copia. Controlla l'accesso alla cartella delle copie."
  if (/DataCloneError|could not be cloned/i.test(raw)) return "Un dato locale non può essere trasferito alla copia. I dati originali non sono stati modificati."
  if (stage === "lettura" && /UnknownError.*Internal error/i.test(raw)) return "Il database locale non è accessibile: potrebbe essere aperto da un'altra istanza di Fonte. Chiudi le altre istanze e riprova; se il problema persiste, chiedi assistenza."
  if (/Formato non supportato nella voce locale/.test(raw)) return raw
  if (stage === "lettura") return `Non riesco a leggere i dati per la copia. Dettaglio: ${raw.slice(0, 240)}`
  return `Non riesco a scrivere o verificare la copia. Dettaglio: ${raw.slice(0, 240)}`
}
