# Fonte

Applicazione web locale per la gestione e l'analisi di clienti, ordini e dati commerciali.

## Requisiti

- Node.js 20 o successivo
- npm

## Avvio locale

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

I file Excel e gli altri dati aziendali usati localmente non fanno parte della repository.

## Nami locale

Nami è facoltativa. Per usarla su Windows, installa e avvia Ollama (https://ollama.com/download/windows), poi seleziona **Attiva Nami** in Fonte: il modello `qwen3:4b-instruct-2507-q4_K_M` viene scaricato tramite Ollama (circa 2,5 GB). Serve una connessione per il download; le richieste successive sono inviate soltanto a Ollama sul computer locale. Le risposte possono contenere errori e vanno verificate; gli allegati e la dettatura non sono supportati. Le proposte non vengono scritte nel file Excel senza l'azione dell'utente.

Fonte invia a Nami i totali calcolati e i dettagli di un massimo di 100 clienti alla volta, indicando quando i dettagli sono incompleti. Disattivare Nami in Fonte non cancella il modello condiviso da Ollama. I requisiti di RAM e le prestazioni dipendono dal computer.

## Aggiornamenti Windows

La versione desktop controlla gli aggiornamenti all'avvio e ogni sei ore. Quando il download è pronto, l'utente può riavviare dalle impostazioni. Serve un repository pubblico e una connessione Internet. La prima versione con questa funzione deve essere installata manualmente: le versioni precedenti non hanno un updater.

Dalla versione 1.1.0-beta.4, prima di installare un aggiornamento dall'app, Fonte salva e verifica una copia locale di profilo, onboarding, preferenze, note, ordini, bozze, conversazioni e dell'eventuale file importato. Se la copia non riesce, l'aggiornamento non parte. In Impostazioni si possono creare, aprire e ripristinare copie; il ripristino è disponibile anche nella configurazione iniziale. Prima del ripristino viene salvata un'altra copia dei dati attuali. Le copie sono nella cartella `%APPDATA%\\Fonte - copie di sicurezza`, separata dalla cartella del programma.

Dalla beta.6, Fonte evita di aprire due istanze sullo stesso profilo e interrompe la copia pre-aggiornamento se non riesce a leggere la configurazione completata. Le versioni precedenti non applicano questi controlli: chiudere eventuali vecchie istanze e verificare una copia separata prima di aggiornarle.

La copia dei dati dell'app non duplica la cartella Excel esterna né la sua sottocartella `backup`: conserva anche quelle su un altro supporto. Su un altro computer occorre ricollegare la cartella Excel. Una copia conservata solo sullo stesso disco non protegge da guasti o furti. Le versioni precedenti alla beta.4 non creano la copia prima dell'aggiornamento: prima del primo passaggio, chiudere Fonte e salvare separatamente `%APPDATA%\\fonte` e la cartella Excel, inclusa `backup`.

Per pubblicare una nuova versione, aggiornare la versione in `package.json` e `package-lock.json`, creare un tag Git `v` seguito dalla stessa versione e pubblicare una release GitHub per quel tag. Il workflow Windows allega installer e metadati di aggiornamento; il workflow deve essere presente nel branch predefinito. Incrementare sempre la versione rispetto a quella distribuita. Le prerelease sono per il canale di anteprima; le release stabili sono per il canale stabile.
