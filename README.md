# Carte francesi

17 giochi con il mazzo francese, contro il computer o in solitario. React + TypeScript + Vite, installabile come PWA, utilizzabile con mouse, tastiera e dito, anche senza rete.

![La pagina iniziale](docs/img/home.jpg)

| Famiglia | Giochi |
| --- | --- |
| Combinazione e scala | Scala 40, Burraco, Machiavelli, Pinnacolo, Gin Rummy |
| Veloci e di gruppo | Dubito, Presidente, 8 Americano, Asso che fugge |
| Strategia | Texas Hold'em, Blackjack, Bridge, Cuori |
| Solitari | Klondike, Spider, FreeCell, Piramide |

## Avvio

Serve Node.js 22.

```
npm install
npm run dev        # sviluppo, http://localhost:5177
npm run build      # build di produzione in dist/
npm run preview    # prova della build, http://localhost:4177
npm test           # regole e partite automatiche, circa un minuto
```

Su Windows basta un doppio clic su `Carte-Francesi.bat`.

## Che cosa offre

- Consiglio in ogni gioco, con la spiegazione della mossa.
- Schede delle regole con esempi di carte, tabelle e suggerimenti per chi comincia. Quella del Bridge parte da zero, e in partita l'app spiega che cosa promette ogni dichiarazione del compagno.
- Partite salvate nel browser e riprese dal punto in cui erano, statistiche per gioco.
- Avversari che non vedono le carte altrui, con ritmo regolabile.
- Mazzo a due o quattro colori.
- I gettoni di poker e blackjack sono finti.

![Una mano di Burraco](docs/img/burraco.jpg)

## Struttura

```
src/engine/   regole e avversari, senza interfaccia: un file per gioco o famiglia,
              types.ts (contratto comune), catalogo.ts (elenco e opzioni), regole.ts (schede)
src/ui/       Table.tsx (tutti i giochi con avversari), Solitaire.tsx, Card.tsx (carte in SVG)
tests/        partite automatiche e controlli sulle regole
e2e/          prove e schermate nel browser (Python + Playwright)
public/       manifest, service worker, icone
docs/         guida HTML
```

## Pubblicazione su GitHub Pages

I flussi sono in `.github/workflows/`: ogni push su `main` esegue i test e pubblica. In Settings, Pages, scegliere "GitHub Actions".
Il percorso `/carte-francesi/` è in `vite.config.ts`: va cambiato se il repository ha un altro nome. A ogni nuova versione va aumentato il numero di `CACHE` in `public/sw.js`.

## Licenza

MIT. Le carte sono disegni originali. Caratteri Inter e Zilla Slab con licenza OFL 1.1.
