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

Per pubblicare una nuova versione, aggiornare la versione in `package.json` e `package-lock.json`, creare un tag Git `v` seguito dalla stessa versione e pubblicare una release GitHub per quel tag. Il workflow Windows allega installer e metadati di aggiornamento; il workflow deve essere presente nel branch predefinito. Incrementare sempre la versione rispetto a quella distribuita. Le prerelease sono per il canale di anteprima; le release stabili sono per il canale stabile.
