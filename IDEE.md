# Fonte: 47 idee per farla sembrare un vero programma

Solo idee. Nessun file dell'app è stato cambiato.
Componenti: tutti **gratuiti** su AffectUI (controllati con l'MCP `affectui`, `list_components`). "A mano" = AffectUI gratis non ha il pezzo; si fa con i token `--aui-*`, come la sidebar.
Già esistono e non li ripeto: ricerca ⌘K, Ripeti ultimo ordine, note, preferiti, trascina file, annulla dopo il salvataggio, stampa.

## 1. Lavoro di ogni giorno

| # | Idea: cosa fa | Perché sembra un programma | Componente | Difficoltà |
|---|---|---|---|---|
| 1 | **Pagina "Oggi"** come prima pagina: visite, promemoria, clienti da chiamare | Apri e sai cosa fare, come Outlook | Card, Change Summary, Badge | media |
| 2 | **Da chiamare**: clienti senza ordini da 3+ settimane, con "Fatto" / "Rimanda" | Ti dice cosa fare, non solo numeri | Decision Inbox | facile |
| 3 | **Agenda visite**: scegli giorno e ora per ogni cliente | Un calendario vero dentro l'app | Date Picker, Time Picker, Card | media |
| 4 | **Giro del giorno**: lista dei clienti di oggi con spunta | Lista di lavoro da chiudere | Checkbox | facile |
| 5 | **Promemoria per cliente** ("richiama giovedì"), compare all'apertura | L'app si ricorda per te | Notification Stack, Date Picker | media |
| 6 | **Obiettivo del mese**: quanto manca al budget, al giorno | Ti guida verso il traguardo | Change Summary, Badge | facile |
| 7 | **Etichette clienti** (bar, pizzeria, lido, zona) e filtro | Organizzi tu i clienti | Tag Input, Filter Menu | media |
| 8 | **Cliente stagionale** (lidi): d'inverno non conta come "perso" | Capisce il tuo mestiere | Switch | facile |

## 2. Comportamento da app desktop

| # | Idea: cosa fa | Perché sembra un programma | Componente | Difficoltà |
|---|---|---|---|---|
| 9 | **Scorciatoie da tastiera**: N nuovo ordine, G+C Clienti, ⌘S salva, ⌘P stampa | Si usa senza mouse | Kbd | facile |
| 10 | **Finestra "Scorciatoie"** col tasto ? | Come Gmail o Figma | Dialog, Kbd | facile |
| 11 | **Più comandi in ⌘K**: salva, stampa, copia riepilogo, "nuovo ordine per Bar X" | Una palette dei comandi vera | (⌘K c'è già, a mano) | facile |
| 12 | **Tasto destro** su clienti e ordini: apri, nuovo ordine, preferito, nota, copia nome | Il gesto più "desktop" che c'è | Context Menu | facile |
| 13 | **Annulla / Ripeti globale (⌘Z / ⇧⌘Z)** per note, preferiti, etichette, bozze | Sbagli senza paura | Kbd + toast (c'è) | difficile |
| 14 | **App installabile (PWA)**: icona nel Dock, finestra sua, parte anche senza internet | Non sembra più un sito | nessuno (file manifest + service worker) | media |
| 15 | **Pannelli ridimensionabili**: elenco clienti a sinistra, scheda a destra, come Mail | Layout da programma | Resizable | media |
| 16 | **Barra di stato in basso**: file aperto, ultimo salvataggio, ultimo backup, cartella ok | Come Word o Excel | Badge, Tooltip | facile |
| 17 | **Avanti / indietro** (⌘[ ⌘]) e percorso della pagina | Navighi come nel Finder | Breadcrumb | media |
| 18 | **Avviso se Fonte è aperta in due schede**, per non salvare due volte | Protegge come un programma serio | Notification Stack | facile |
| 19 | **Schede in alto**: più clienti aperti insieme | Multi-documento | a mano + Icon Button | difficile |
| 20 | **Trascina e rilascia**: cliente sul giorno dell'agenda, righe del giro in ordine | Si muove con le mani | a mano | media |
| 21 | **Densità e testo**: tabelle compatte o comode, testo più grande | Si adatta a te | Toggle Group | facile |

## 3. Ordini più ricchi

| # | Idea: cosa fa | Perché sembra un programma | Componente | Difficoltà |
|---|---|---|---|---|
| 22 | **Bozze automatiche**: l'ordine non salvato resta se chiudi la pagina | Non perdi mai lavoro | Badge, Notification Stack | facile |
| 23 | **Controllo prima di salvare**: avviso se una quantità è molto fuori dal solito (30 pedane invece di 3) | Ti ferma prima dell'errore | Dialog (AlertDialog), Badge | facile |
| 24 | **Modelli d'ordine** ("Lido estate"): salvi prodotti e pedane, li usi per ogni cliente | Lavoro ripetuto in un clic | Dropdown Menu, Dialog | media |
| 25 | **Ordini ricorrenti**: "ogni 2 settimane" → promemoria con ordine già pronto. Mai salvato da solo | Pianifica per te, ma decidi tu | Smart Recommendation | media |
| 26 | **Ordine suggerito** dalle quantità passate del cliente | Ti aiuta a riempire il modulo | Smart Recommendation | media |
| 27 | **Duplica ordine** dallo storico su altro cliente o altra data | Copia e incolla da programma | Context Menu | facile |
| 28 | **Stato ordine**: da confermare / confermato / consegnato | Segui l'ordine fino in fondo | Badge, Select | media |
| 29 | **Incolla la commissione** da un testo WhatsApp ("3 pedane naturale 1L") → righe | Niente riscrittura | Text Area | difficile |
| 30 | **Ordine a voce** | Mani libere in auto | Text Area | difficile, vedi rischio |
| 31 | **Ordine da foto** della commissione | Scatti e hai l'ordine | nessuno | difficile, vedi rischio |

Rischio 30: in Chrome la dettatura manda l'audio ai server di Google. Il file resta sul PC, ma la voce no. Da decidere.
Rischio 31: leggere una foto sul PC serve un pacchetto nuovo e pesante (OCR). Lenta e sbaglia spesso con la scrittura a mano.

## 4. Analisi

| # | Idea: cosa fa | Perché sembra un programma | Componente | Difficoltà |
|---|---|---|---|---|
| 32 | **Cosa è cambiato** dall'ultimo file aperto, cliente per cliente | Ti racconta le novità | Change Summary | media |
| 33 | **Confronta due mesi** a scelta | Analisi su misura | Change Summary, Select | media |
| 34 | **Avvisi in app**: cliente sotto del 30% rispetto al 2025 | Segnala i problemi da sola | Notification Stack, Badge | facile |
| 35 | **Cosa compra il cliente** e cosa non compra più (idee di vendita) | Consiglia, non solo mostra | Hover Card, Badge | media |
| 36 | **Simulatore "e se"**: +2 pedane a Bar X → nuova stima | Strumento da giocarci | Number Input | media |
| 37 | **Esporta tabella** in CSV/Excel nuovo, salvato sul PC | Dati fuori quando servono | Button | facile |
| 38 | **Clienti per zona** (comune, se il file lo ha) | Vista del territorio | a mano (AffectUI non ha una mappa d'Italia) | difficile |

## 5. Dati e sicurezza sul PC

| # | Idea: cosa fa | Perché sembra un programma | Componente | Difficoltà |
|---|---|---|---|---|
| 39 | **Salva / carica i dati di Fonte** (note, preferiti, storico) in un file sul PC, per cambiare PC | I tuoi dati sono tuoi | Button, Dialog | facile |
| 40 | **Cronologia modifiche**: ogni scrittura nel file, cella per cella, prima → dopo | Sai sempre cosa è successo | Tool Call Card (riga che si apre) | media |
| 41 | **Confronta versioni del file** (backup vs adesso): celle cambiate | Come "confronta" in Word | Tree View | difficile |
| 42 | **Controllo del file all'apertura**: colonne mancanti, clienti doppi, file aperto in Excel | Si accorge dei problemi | Notification Stack, Badge | media |
| 43 | **Pulizia backup vecchi**: tieni gli ultimi N, con conferma | Gestisce lo spazio | Number Input, Dialog | facile |

## 6. Primo avvio e impostazioni

| # | Idea: cosa fa | Perché sembra un programma | Componente | Difficoltà |
|---|---|---|---|---|
| 44 | **Primo avvio guidato**: cartella, nome, venditore, fatto | Accoglie come un programma installato | Progress Tracker | media |
| 45 | **Impostazioni a sezioni**: Generale, Ordini, Backup, Scorciatoie, Dati | Pannello preferenze vero | Segmented Control, Switch, Number Input | facile |
| 46 | **Consigli in app** ("Prova il tasto destro") | Ti insegna da sola | Tips Panel | facile |
| 47 | **"Cosa c'è di nuovo"** dopo un aggiornamento | Sembra un prodotto vivo | Dialog | facile |

## Le 5 da fare per prime

1. **#22 Bozze automatiche**: non perdi mai un ordine a metà. Facile.
2. **#23 Controllo prima di salvare**: blocca l'errore che costa di più (quantità sbagliata nell'Excel). Facile.
3. **#39 Salva / carica i dati di Fonte**: note e storico vivono solo nel browser; se lo pulisci li perdi. Facile.
4. **#12 Tasto destro + #9/#10 scorciatoie**: il salto più grande da "sito" a "programma". Facile.
5. **#1 Pagina "Oggi" con #2 Da chiamare**: Fonte ti dice cosa fare. Media.

Subito dopo: #14 app installabile.
