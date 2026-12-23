/** Carte come numeri interi: mazzo * 54 + seme * 13 + (valore - 1); 52 e 53 sono i jolly. -1 indica una carta coperta. */
export const PICCHE = 0, CUORI = 1, QUADRI = 2, FIORI = 3;
export const isJ = (c: number): boolean => c % 54 >= 52;
export const suit = (c: number): number => (isJ(c) ? 4 : Math.floor((c % 54) / 13));
/** 1 = asso ... 13 = re, 0 = jolly */
export const rank = (c: number): number => (isJ(c) ? 0 : ((c % 54) % 13) + 1);
/** Valore con l'asso alto (14) */
export const hi = (c: number): number => (rank(c) === 1 ? 14 : rank(c));
export const isRed = (c: number): boolean => suit(c) === CUORI || suit(c) === QUADRI;
export const card = (s: number, r: number, d = 0): number => d * 54 + s * 13 + ((r - 1) % 13);
export const SYM = ['♠', '♥', '♦', '♣', '★'];
export const SUIT_NAMES = ['picche', 'cuori', 'quadri', 'fiori'];
export const RL = ['Jolly', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
export const RANK_NAMES = ['jolly', 'assi', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove', 'dieci', 'fanti', 'donne', 're'];
export const nm = (c: number): string => (isJ(c) ? 'Jolly' : RL[rank(c)] + SYM[suit(c)]);
export const nms = (cs: number[]): string => cs.map(nm).join(' ');

export function deck(copies = 1, jolly = false): number[] {
  const out: number[] = [];
  for (let d = 0; d < copies; d++) for (let i = 0; i < (jolly ? 54 : 52); i++) out.push(d * 54 + i);
  return out;
}
/** Generatore pseudocasuale nello stato: la stessa mano si puo' ripetere uguale (mulberry32). */
export function rnd(s: { seed: number }): number {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export function shuffle(a: number[], s: { seed: number }): number[] {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(s) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
/** Ordine della mano: per seme (colori alternati) o per valore. */
const SO = [0, 1, 3, 2, 4];
export const bySuit = (a: number, b: number): number => SO[suit(a)] - SO[suit(b)] || rank(a) - rank(b) || a - b;
export const bySuitHi = (a: number, b: number): number => SO[suit(a)] - SO[suit(b)] || hi(b) - hi(a);
export const byRank = (a: number, b: number): number => rank(a) - rank(b) || SO[suit(a)] - SO[suit(b)] || a - b;
export function take(hand: number[], cs: number[]): void {
  for (const c of cs) { const i = hand.indexOf(c); if (i < 0) throw new Error('Questa carta non è nella tua mano.'); hand.splice(i, 1); }
}
