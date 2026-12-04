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

## Aggiornamenti Windows

La versione desktop controlla gli aggiornamenti all'avvio e ogni sei ore. Quando il download è pronto, l'utente può riavviare dalle impostazioni. Serve un repository pubblico e una connessione Internet. La prima versione con questa funzione deve essere installata manualmente: le versioni precedenti non hanno un updater.

Dalla versione 1.1.0-beta.4, prima di installare un aggiornamento dall'app, Fonte salva e verifica una copia locale di profilo, onboarding, preferenze, note, ordini, bozze, conversazioni e dell'eventuale file importato. Se la copia non riesce, l'aggiornamento non parte. In Impostazioni si possono creare, aprire e ripristinare copie; il ripristino è disponibile anche nella configurazione iniziale. Prima del ripristino viene salvata un'altra copia dei dati attuali. Le copie sono nella cartella `%APPDATA%\\Fonte - copie di sicurezza`, separata dalla cartella del programma.

La copia dei dati dell'app non duplica la cartella Excel esterna né la sua sottocartella `backup`: conserva anche quelle su un altro supporto. Su un altro computer occorre ricollegare la cartella Excel. Una copia conservata solo sullo stesso disco non protegge da guasti o furti. Le versioni precedenti alla beta.4 non creano la copia prima dell'aggiornamento: prima del primo passaggio, chiudere Fonte e salvare separatamente `%APPDATA%\\fonte` e la cartella Excel, inclusa `backup`.

Per pubblicare una nuova versione, aggiornare la versione in `package.json` e `package-lock.json`, creare un tag Git `v` seguito dalla stessa versione e pubblicare una release GitHub per quel tag. Il workflow Windows allega installer e metadati di aggiornamento; il workflow deve essere presente nel branch predefinito. Incrementare sempre la versione rispetto a quella distribuita. Le prerelease sono per il canale di anteprima; le release stabili sono per il canale stabile.
