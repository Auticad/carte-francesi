/** Giochi di prese: regole comuni e simulazione delle carte nascoste, usate da Bridge e Cuori. */
import { hi, rnd, suit } from './cards';

export interface Played { p: number; c: number }
export const follow = (hand: number[], led: number): number[] => { const f = hand.filter((c) => suit(c) === led); return f.length ? f : hand; };
/** indice nella presa della carta vincente; trump = -1 senza atout */
export function winning(t: Played[], trump: number): number {
  let w = 0;
  for (let i = 1; i < t.length; i++) { const a = t[i].c, b = t[w].c; if (suit(a) === suit(b) ? hi(a) > hi(b) : suit(a) === trump) w = i; }
  return w;
}
/** Distribuisce a caso le carte non viste, rispettando il numero di carte e i semi che ogni giocatore ha mostrato di non avere. */
export function guess(unseen: number[], need: { p: number; k: number; not: boolean[] }[], r: { seed: number }): number[][] {
  for (let t = 0; t < 25; t++) {
    const out: number[][] = need.map(() => []), cs = unseen.map((c) => ({ c, o: need.filter((n) => !n.not[suit(c)]).length + rnd(r) * 0.9 })).sort((a, b) => a.o - b.o); let ok = true;
    for (const { c } of cs) {
      const can = need.map((n, i) => ({ i, left: n.k - out[i].length })).filter((x) => x.left > 0 && !need[x.i].not[suit(c)]); if (!can.length) { ok = false; break; }
      let z = rnd(r) * can.reduce((a, x) => a + x.left, 0), k = 0; while (k < can.length - 1 && (z -= can[k].left) > 0) k++; out[can[k].i].push(c);
    }
    if (ok) return out;
  }
  const cs = unseen.slice(); for (let i = cs.length - 1; i > 0; i--) { const j = Math.floor(rnd(r) * (i + 1)); [cs[i], cs[j]] = [cs[j], cs[i]]; }
  return need.map((n) => cs.splice(0, n.k));
}
export type Policy = (hands: number[][], t: Played[], p: number) => number;
/** Porta a termine la mano con la stessa tecnica semplice per tutti; done riceve ogni presa. */
export function playout(hands: number[][], t: Played[], p: number, first: number, trump: number, pol: Policy, done: (w: number, t: Played[]) => void): void {
  let c = first;
  for (;;) {
    const h = hands[p]; h.splice(h.indexOf(c), 1); t.push({ p, c });
    if (t.length === 4) { p = t[winning(t, trump)].p; done(p, t); t = []; if (!hands[p].length) return; } else p = (p + 1) % 4;
    c = pol(hands, t, p);
  }
}
