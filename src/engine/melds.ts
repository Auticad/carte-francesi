/** Combinazioni: gruppi di carte uguali e scale dello stesso seme, con al massimo una matta. */
import { hi, rank, suit } from './cards';

export interface Meld { kind: 'scala' | 'gruppo'; cards: number[]; /** valore che ogni carta assume: 1 = asso basso, 14 = asso alto */ at: number[]; suit: number; wild: number }
export interface MeldRules { wild: (c: number) => boolean; /** semi tutti diversi nei gruppi */ distinct: boolean; maxSet: number; /** scala da asso ad asso */ aceAce: boolean }

function run(nat: number[], w: number | null, r: MeldRules): Meld | null {
  if (!nat.length) return null;
  const s = suit(nat[0]);
  if (nat.some((c) => suit(c) !== s)) return null;
  const aces = nat.filter((c) => rank(c) === 1), rest = nat.filter((c) => rank(c) !== 1);
  if (aces.length > (r.aceAce ? 2 : 1)) return null;
  const tries: [number, number][][] = aces.length === 2 ? [[[1, aces[0]], [14, aces[1]]]] : aces.length === 1 ? [[[1, aces[0]]], [[14, aces[0]]]] : [[]];
  for (const t of tries) {
    const m = [...t, ...rest.map((c): [number, number] => [rank(c), c])].sort((a, b) => a[0] - b[0]);
    if (m.some((x, i) => i > 0 && x[0] === m[i - 1][0])) continue;
    const lo = m[0][0], top = m[m.length - 1][0], gaps = top - lo + 1 - m.length, len = m.length + (w === null ? 0 : 1);
    if (len < 3 || len > (r.aceAce ? 14 : 13) || gaps > (w === null ? 0 : 1)) continue;
    let wi = -1;
    if (w !== null) {
      let pos: number;
      if (gaps === 1) { pos = lo; while (m.some((x) => x[0] === pos)) pos++; }
      else if (top < 14) pos = top + 1; else if (lo > 1) pos = lo - 1; else continue;
      m.push([pos, w]); m.sort((a, b) => a[0] - b[0]); wi = m.findIndex((x) => x[1] === w);
    }
    return { kind: 'scala', cards: m.map((x) => x[1]), at: m.map((x) => x[0]), suit: s, wild: wi };
  }
  return null;
}
/** Riconosce e ordina una combinazione; null se le carte non ne formano una. */
export function arrange(cards: number[], r: MeldRules): Meld | null {
  if (cards.length < 3) return null;
  const w = cards.filter(r.wild), nat = cards.filter((c) => !r.wild(c));
  if (w.length <= 1 && nat.length >= 2 && nat.every((c) => rank(c) === rank(nat[0]))) {
    if (cards.length > r.maxSet || (r.distinct && new Set(nat.map(suit)).size < nat.length)) return null;
    const cs = [...nat.sort((a, b) => suit(a) - suit(b)), ...w];
    return { kind: 'gruppo', cards: cs, at: cs.map(() => rank(nat[0])), suit: -1, wild: w.length ? cs.length - 1 : -1 };
  }
  // un 2 del seme giusto al suo posto vale come carta naturale
  for (const two of w.filter((c) => rank(c) === 2)) {
    const o = w.filter((c) => c !== two);
    if (o.length <= 1) { const m = run([...nat, two], o[0] ?? null, r); if (m) return m; }
  }
  return w.length <= 1 ? run(nat, w[0] ?? null, r) : null;
}

/** Tutte le combinazioni possibili con le carte date (senza duplicare le copie equivalenti). */
export function candidates(hand: number[], r: MeldRules, useWild = true): Meld[] {
  const out: Meld[] = [], w = hand.filter(r.wild), nat = hand.filter((c) => !r.wild(c)), add = (cs: number[]): void => { const m = arrange(cs, r); if (m) out.push(m); };
  const jolly = useWild && w.length ? w.slice().sort((a, b) => rank(b) - rank(a))[0] : null;
  for (let v = 1; v <= 13; v++) {
    let g = nat.filter((c) => rank(c) === v);
    if (r.distinct) g = g.filter((c, i) => g.findIndex((d) => suit(d) === suit(c)) === i);
    if (g.length >= 3) add(g);
    if (g.length === 4 || (g.length > 4 && !r.distinct)) for (let i = 0; i < g.length; i++) add(g.filter((_, k) => k !== i));
    if (jolly !== null) for (let i = 0; i < g.length; i++) for (let k = i + 1; k < g.length; k++) add([g[i], g[k], jolly]);
    if (jolly !== null && g.length === 3) add([...g, jolly]);
  }
  for (let s = 0; s < 4; s++) {
    const at: (number | undefined)[] = Array(15);
    for (const c of hand) if (suit(c) === s) { if (rank(c) === 1) { if (at[1] === undefined) at[1] = c; at[14] = c; } else if (at[rank(c)] === undefined) at[rank(c)] = c; }
    for (let lo = 1; lo <= 12; lo++) {
      const cs: number[] = []; let miss = 0;
      for (let p = lo; p <= 14; p++) {
        const c = at[p];
        if (c === undefined || cs.includes(c)) { if (jolly === null || ++miss > 1) break; cs.push(jolly); } else cs.push(c);
        if (cs.length >= 3 && new Set(cs).size === cs.length && at[lo] !== undefined) add(cs);
      }
    }
  }
  return out;
}
/** Insieme di combinazioni disgiunte di valore massimo (ricerca con un tetto di tentativi). */
export function bestMelds(hand: number[], r: MeldRules, value: (m: Meld) => number, useWild = true, budget = 500, width = 14): { melds: Meld[]; v: number } {
  let left = budget;
  const memo = new Map<string, { melds: Meld[]; v: number }>();
  const go = (h: number[]): { melds: Meld[]; v: number } => {
    const k = h.join(), hit = memo.get(k);
    if (hit) return hit;
    let best: { melds: Meld[]; v: number } = { melds: [], v: 0 };
    if (left-- > 0) {
      const cs = candidates(h, r, useWild).map((m) => ({ m, v: value(m) })).sort((a, b) => b.v - a.v).slice(0, width);
      for (const { m, v } of cs) { if (v <= 0) continue; const o = go(h.filter((c) => !m.cards.includes(c))); if (v + o.v > best.v) best = { melds: [m, ...o.melds], v: v + o.v }; }
    }
    memo.set(k, best);
    return best;
  };
  return go(hand.slice().sort((a, b) => a - b));
}
/** Quanto una carta e' utile da tenere: vicine di scala e carte uguali. */
export function affinity(c: number, hand: number[], r: MeldRules): number {
  if (r.wild(c)) return 50;
  let v = 0;
  for (const d of hand) {
    if (d === c || r.wild(d)) continue;
    if (rank(d) === rank(c)) v += suit(d) === suit(c) && r.distinct ? 0 : 3;
    else if (suit(d) === suit(c)) { const g = Math.min(Math.abs(rank(c) - rank(d)), Math.abs(hi(c) - hi(d))); v += g === 1 ? 3 : g === 2 ? 1.8 : 0; }
  }
  return v;
}
