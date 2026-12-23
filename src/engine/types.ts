/** Contratto comune dei giochi al tavolo: un solo tavolo grafico li mostra tutti. */
export interface Action { t: string; c?: number[]; g?: number; n?: number; gs?: number[][] }
export interface Over { title: string; rows: string[]; match: boolean; win: boolean }
export interface Base { seed: number; n: number; opt: Record<string, number>; log: string[]; over: Over | null; scores: number[] }

export interface SeatView { name: string; count: number; cards?: number[]; info?: string; tag?: string; active?: boolean; out?: boolean; back?: boolean }
export interface Zone { label: string; cards: number[]; kind: 'pila' | 'riga'; count?: number; a?: Action; hot?: boolean; note?: string }
export interface GroupView { cards: number[]; owner?: string; note?: string; a?: Action; bad?: boolean; mine?: boolean }
export interface Btn { label: string; a: Action; main?: boolean; off?: boolean; red?: boolean }
export interface View {
  seats: SeatView[]; zones: Zone[]; groups?: GroupView[]; hand: number[]; handInfo?: string; prompt: string; buttons: Btn[];
  /** pulsantiera (dichiarazioni, semi, valori) */
  grid?: { cols: number; cells: Btn[] };
  range?: { min: number; max: number; step: number; label: string; t: string };
  /** carte selezionabili; assente = tutta la mano */
  pick?: number[];
  /** un tocco gioca subito la carta */
  tap?: boolean;
  /** numero massimo di carte selezionate insieme */
  max?: number;
  /** punteggi da mostrare nella testata */
  score?: string;
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface Game<S extends Base = any> {
  start(n: number, opt: Record<string, number>, seed: number): S;
  /** posto che deve agire, -1 se la mano e' finita */
  turn(s: S): number;
  /** esegue la mossa modificando lo stato; se non e' valida solleva un errore con la spiegazione */
  play(s: S, a: Action): void;
  /** mossa del computer per il posto p, scelta solo con cio' che quel posto vede */
  bot(s: S, p: number): Action;
  view(s: S, sel: number[]): View;
  /** descrizione della mossa, per il consiglio */
  say(s: S, a: Action): string;
  /** tutte le carte in gioco, per i test */
  cards(s: S): number[];
}
export const NAMES = ['Tu', 'Ada', 'Bruno', 'Carla', 'Dino', 'Elsa', 'Fausto', 'Gina', 'Ivo', 'Lia'];
/** who(p, 'scarti', 'scarta') → «Tu scarti» / «Ada scarta» */
export const who = (p: number, tu: string, lui: string): string => `${NAMES[p]} ${p === 0 ? tu : lui}`;
export const clone = <T>(x: T): T => structuredClone(x);
export function log(s: Base, m: string): void { s.log.push(m); if (s.log.length > 40) s.log.shift(); }
export const base = (n: number, opt: Record<string, number>, seed: number): Base => ({ seed, n, opt, log: [], over: null, scores: Array(n).fill(0) });
export function apply<S extends Base>(g: Game<S>, s: S, a: Action): S { const t = clone(s); g.play(t, a); return t; }
export function legal<S extends Base>(g: Game<S>, s: S, a: Action): boolean { try { g.play(clone(s), a); return true; } catch { return false; } }
export const fail = (m: string): never => { throw new Error(m); };
