/** Elenco dei giochi: nomi, giocatori, opzioni e regole mostrate nell'app. */
import { asso, dubito, otto, presidente } from './veloci';
import { blackjack } from './blackjack';
import { bridge } from './bridge';
import { cuori } from './cuori';
import { gin } from './gin';
import { machiavelli } from './machiavelli';
import { poker } from './poker';
import { burraco, pinnacolo, scala40 } from './rummy';
import { RULES, type Section } from './regole';
import type { Game } from './types';

export interface Opt { id: string; label: string; values: [number, string][]; def: number }
export interface Info { id: string; name: string; /** seme della famiglia: 1 combinazione, 0 veloci, 2 strategia, 3 solitari */ suit: number; players: number[]; def: number; opts: Opt[]; blurb: string; rules: Section[]; game?: Game; mine?: boolean }
export const FAMILIES: Record<number, string> = { 1: 'Combinazione e scala', 0: 'Veloci e di gruppo', 2: 'Strategia', 3: 'Solitari' };
const upTo = (a: number, b: number): number[] => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const pts = (label: string, v: number[], def: number): Opt => ({ id: 'punti', label, values: v.map((x) => [x, String(x)]), def });

export const CATALOG: Info[] = [
  { id: 'scala40', name: 'Scala 40', suit: 1, players: upTo(2, 6), def: 3, game: scala40, opts: [pts('Si esce a', [101, 201], 101)], blurb: 'Apri con almeno 40 punti e resta senza carte prima degli altri.', rules: RULES.scala40 },
  { id: 'burraco', name: 'Burraco', suit: 1, players: [2, 3, 4], def: 4, game: burraco, opts: [pts('Si vince a', [505, 1005, 2005], 1005)], blurb: 'A coppie, con pozzetti e combinazioni di almeno sette carte.', rules: RULES.burraco },
  { id: 'machiavelli', name: 'Machiavelli', suit: 1, players: upTo(2, 5), def: 3, game: machiavelli, opts: [], blurb: 'Il tavolo è di tutti: scomponi e ricomponi i gruppi per calare le tue carte.', rules: RULES.machiavelli },
  { id: 'pinnacolo', name: 'Pinnacolo', suit: 1, players: [2, 3, 4], def: 4, game: pinnacolo, opts: [pts('Si vince a', [500, 1000, 1500], 1000)], blurb: 'Parente del Burraco: contano le scale pulite e i gruppi di carte uguali.', rules: RULES.pinnacolo },
  { id: 'gin', name: 'Gin Rummy', suit: 1, players: [2], def: 2, game: gin, mine: true, opts: [pts('Si vince a', [50, 100], 100)], blurb: 'Duello rapido: riduci i punti scoperti e bussa al momento giusto.', rules: RULES.gin },

  { id: 'dubito', name: 'Dubito', suit: 0, players: upTo(3, 8), def: 4, game: dubito, opts: [], blurb: 'Dichiara, bluffa, smaschera. Vince chi si libera di tutte le carte.', rules: RULES.dubito },
  { id: 'presidente', name: 'Presidente', suit: 0, players: upTo(4, 7), def: 4, game: presidente, opts: [{ id: 'mani', label: 'Mani', values: [[3, '3'], [5, '5'], [8, '8']], def: 5 }], blurb: 'Liberati in fretta delle carte: chi finisce prima comanda la mano dopo.', rules: RULES.presidente },
  { id: 'otto', name: '8 Americano', suit: 0, players: upTo(2, 6), def: 4, game: otto, opts: [pts('Fine partita a', [100, 200], 100)], blurb: 'Rispondi per seme o valore; assi, 2 e 8 cambiano le carte in tavola.', rules: RULES.otto },
  { id: 'asso', name: 'Asso che fugge', suit: 0, players: upTo(3, 10), def: 5, game: asso, opts: [{ id: 'vite', label: 'Vite', values: [[1, '1'], [2, '2'], [3, '3']], def: 3 }], blurb: 'Una carta sola: tienila o passala al vicino, purché non sia la più bassa.', rules: RULES.asso },

  { id: 'poker', name: 'Texas Hold’em', suit: 2, players: upTo(2, 10), def: 6, game: poker, opts: [{ id: 'gettoni', label: 'Gettoni', values: [[500, '500'], [1000, '1000'], [2000, '2000']], def: 1000 }], blurb: 'Due carte coperte, cinque comuni, puntate senza limite.', rules: RULES.poker },
  { id: 'blackjack', name: 'Blackjack', suit: 2, players: upTo(2, 7), def: 2, game: blackjack, opts: [{ id: 'gettoni', label: 'Gettoni', values: [[200, '200'], [500, '500']], def: 200 }], blurb: 'Avvicinati a 21 più del mazziere, senza superarlo.', rules: RULES.blackjack },
  { id: 'bridge', name: 'Bridge', suit: 2, players: [4], def: 4, game: bridge, opts: [], blurb: 'Licita e gioco della carta in coppia con Bruno, quattro smazzate.', rules: RULES.bridge },
  { id: 'cuori', name: 'Cuori', suit: 2, players: [4], def: 4, game: cuori, mine: true, opts: [pts('Fine partita a', [50, 100], 50)], blurb: 'Gioco di prese al contrario: evita i cuori e la donna di picche.', rules: RULES.cuori },

  { id: 'klondike', name: 'Klondike', suit: 3, players: [1], def: 1, opts: [{ id: 'pesca', label: 'Carte girate', values: [[1, 'una'], [3, 'tre']], def: 1 }], blurb: 'Il solitario classico: colori alternati in colonna, semi ordinati in base.', rules: RULES.klondike },
  { id: 'spider', name: 'Spider', suit: 3, players: [1], def: 1, opts: [{ id: 'semi', label: 'Semi', values: [[1, 'uno'], [2, 'due'], [4, 'quattro']], def: 1 }], blurb: 'Due mazzi, dieci colonne, scale complete dello stesso seme.', rules: RULES.spider },
  { id: 'freecell', name: 'FreeCell', suit: 3, players: [1], def: 1, mine: true, opts: [], blurb: 'Tutte le carte scoperte e quattro celle libere: quasi solo ragionamento.', rules: RULES.freecell },
  { id: 'piramide', name: 'Piramide', suit: 3, players: [1], def: 1, mine: true, opts: [], blurb: 'Togli le carte a coppie che fanno 13 finché la piramide sparisce.', rules: RULES.piramide }
];
export const info = (id: string): Info => CATALOG.find((x) => x.id === id)!;
export const defaults = (i: Info): Record<string, number> => Object.fromEntries(i.opts.map((o) => [o.id, o.def]));
