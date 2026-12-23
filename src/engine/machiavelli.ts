/** Machiavelli: il tavolo si scompone e si ricompone liberamente. Il risolutore trova la mossa che cala piu' carte. */
import { bySuit, deck, nms, rank, shuffle, suit } from './cards';
import { arrange, bestMelds, type MeldRules } from './melds';
import { NAMES, base, fail, log, who, type Base, type Game } from './types';

export const MR: MeldRules = { wild: () => false, distinct: true, maxSet: 4, aceAce: true };
export interface Mach extends Base { hands: number[][]; stock: number[]; table: number[][]; at: number; from: { table: number[][]; hand: number[] }; idle: number }

interface Pick { u: number; g: number; e: number; op: 0 | 1 | 2 | 3 }
interface Node { score: number; prev: Node | null; ch: Pick[]; st: number[] }
/**
 * Programmazione dinamica sui valori, dall'asso basso all'asso alto. Lo stato tiene, per ogni seme, la lunghezza
 * (fino a 3) delle due scale aperte e gli assi rinviati in cima. Le carte del tavolo sono obbligatorie, quelle in mano no.
 */
export function solve(table: number[], hand: number[]): { groups: number[][]; used: number[] } | null {
  const T: number[][][] = [], H: number[][][] = [];
  for (let s = 0; s < 4; s++) { T.push(Array.from({ length: 15 }, () => [])); H.push(Array.from({ length: 15 }, () => [])); }
  table.forEach((c) => T[suit(c)][rank(c)].push(c)); hand.forEach((c) => H[suit(c)][rank(c)].push(c));
  // stato: per seme [a, b, d] con a >= b
  let level = new Map<string, Node>([[Array(12).fill(0).join(''), { score: 0, prev: null, ch: [], st: Array(12).fill(0) }]]);
  for (let r = 1; r <= 14; r++) {
    const next = new Map<string, Node>();
    for (const node of level.values()) {
      const opts: { p: Pick; a: number; b: number; d: number; v: number }[][] = [];
      let dead = false;
      for (let s = 0; s < 4 && !dead; s++) {
        const a = node.st[s * 3], b = node.st[s * 3 + 1], d = node.st[s * 3 + 2], o: typeof opts[0] = [];
        const k = r === 14 ? d : T[s][r].length, h = r === 14 ? 0 : H[s][r].length, free = (x: number): boolean => x === 0 || x === 3;
        for (let u = k; u <= k + h; u++) for (let e = 0; e <= (r === 1 ? u : 0); e++) for (let g = 0; g <= (r === 14 ? 0 : u - e); g++) {
          const rr = u - e - g, nd = r === 1 ? e : r === 14 ? 0 : d, add = (op: 0 | 1 | 2 | 3, x: number, y: number): void => { o.push({ p: { u, g, e, op }, a: Math.max(x, y), b: Math.min(x, y), d: nd, v: u - k }); };
          const up = (x: number): number => Math.min(3, x + 1);
          if (rr === 0) { if (free(a) && free(b)) add(0, 0, 0); }
          else if (rr === 1) { if (free(b)) add(1, up(a), 0); if (a !== b && free(a)) add(2, up(b), 0); }
          else if (rr === 2) add(3, up(a), up(b));
        }
        if (!o.length) dead = true; opts.push(o);
      }
      if (dead) continue;
      const st = Array(12).fill(0), ch: Pick[] = [];
      const go = (s: number, sum: number, max: number, v: number): void => {
        if (s === 4) {
          if (!(sum === 0 || (max === 1 && sum >= 3) || (max === 2 && sum >= 6))) return;
          const key = st.join(''), old = next.get(key), score = node.score + v;
          if (!old || score > old.score) next.set(key, { score, prev: node, ch: ch.slice(), st: st.slice() });
          return;
        }
        for (const o of opts[s]) { st[s * 3] = o.a; st[s * 3 + 1] = o.b; st[s * 3 + 2] = o.d; ch[s] = o.p; go(s + 1, sum + o.p.g, Math.max(max, o.p.g), v + o.v); }
      };
      go(0, 0, 0, 0);
    }
    level = next;
  }
  let best: Node | null = null;
  for (const n of level.values()) if ([0, 1, 2, 3].every((s) => [0, 3].includes(n.st[s * 3]) && [0, 3].includes(n.st[s * 3 + 1])) && (!best || n.score > best.score)) best = n;
  if (!best) return null;
  const path: Pick[][] = []; for (let n: Node | null = best; n && n.prev; n = n.prev) path.unshift(n.ch);
  const groups: number[][] = [], used: number[] = [], open: number[][][] = [[[], []], [[], []], [[], []], [[], []]], later: number[][] = [[], [], [], []];
  path.forEach((ch, i) => {
    const r = i + 1, sets: number[][] = [[], []];
    for (let s = 0; s < 4; s++) {
      const p = ch[s], cs = r === 14 ? later[s] : [...T[s][r], ...H[s][r]].slice(0, p.u);
      if (r < 14) used.push(...cs.slice(T[s][r].length));
      const q = cs.slice(); if (r === 1) later[s] = q.splice(0, p.e);
      if (p.g === 2) { sets[0].push(q.shift()!); sets[1].push(q.shift()!); }
      let [A, Z] = open[s];
      const close = (x: number[]): number[] => { if (x.length) groups.push(x); return []; };
      if (p.g === 1) { const c = q.shift()!; (sets as number[][] & { one?: number[] }).one = [...((sets as { one?: number[] }).one ?? []), c]; }
      if (p.op === 0) { A = close(A); Z = close(Z); } else if (p.op === 1) { A = [...A, q[0]]; Z = close(Z); } else if (p.op === 2) { Z = [...Z, q[0]]; A = close(A); } else { A = [...A, q[0]]; Z = [...Z, q[1]]; }
      open[s] = Math.min(3, Z.length) > Math.min(3, A.length) ? [Z, A] : [A, Z];
    }
    const one = (sets as { one?: number[] }).one ?? [];
    if (!sets[0].length) { if (one.length) groups.push(one); } else { for (const c of one) (sets[0].length <= sets[1].length ? sets[0] : sets[1]).push(c); groups.push(sets[0], sets[1]); }
  });
  open.flat().forEach((x) => { if (x.length) groups.push(x); });
  return { groups, used };
}
/** Mossa semplice: combinazioni dalla mano e carte attaccate, senza toccare il resto del tavolo. */
function simple(table: number[][], hand: number[]): { groups: number[][]; used: number[] } {
  const groups = table.map((g) => g.slice()), used: number[] = [];
  let h = hand.slice();
  for (const m of bestMelds(h, MR, (x) => x.cards.length, false, 80, 8).melds) { groups.push(m.cards); used.push(...m.cards); h = h.filter((c) => !m.cards.includes(c)); }
  for (let again = true; again;) {
    again = false;
    for (const c of h) { const i = groups.findIndex((g) => arrange([...g, c], MR)); if (i >= 0) { groups[i] = arrange([...groups[i], c], MR)!.cards; used.push(c); h = h.filter((x) => x !== c); again = true; break; } }
  }
  return { groups, used };
}
export function bestPlay(table: number[][], hand: number[]): { groups: number[][]; used: number[] } {
  const a = simple(table, hand);
  if (a.used.length === hand.length) return a;
  const b = solve(table.flat(), hand);
  return b && b.used.length > a.used.length ? b : a;
}

const mark = (s: Mach): void => { s.from = { table: s.table.map((g) => g.slice()), hand: s.hands[s.at].slice() }; };
export const machiavelli: Game<Mach> = {
  start(n, opt, seed) {
    const s = { ...base(n, opt, seed), at: 0, table: [], idle: 0 } as unknown as Mach, d = shuffle(deck(2), s);
    s.hands = Array.from({ length: n }, () => d.splice(0, 13)); s.stock = d; mark(s); return s;
  },
  turn: (s) => (s.over ? -1 : s.at),
  play(s, a) {
    if (s.over) fail('La partita è finita.');
    const p = s.at, h = s.hands[p], end = (): void => {
      if (!s.hands[p].length || (s.idle >= s.n && !s.stock.length)) {
        const min = Math.min(...s.hands.map((x) => x.length)), w = s.hands.findIndex((x) => x.length === min);
        s.over = { title: min ? `Nessuno può più giocare: vince ${w ? NAMES[w] : 'la tua mano'} con meno carte` : `${who(p, 'finisci le carte e vinci', 'finisce le carte e vince')}`, rows: s.hands.map((x, i) => `${NAMES[i]}: ${x.length} carte in mano`), match: true, win: s.hands[0].length === min };
        return;
      }
      s.at = (p + 1) % s.n; mark(s);
    };
    const reset = (): void => { s.table = s.from.table.map((g) => g.slice()); s.hands[p] = s.from.hand.slice(); };
    if (a.t === 'move') {
      const cs = a.c ?? []; if (!cs.length) fail('Scegli prima le carte.');
      const inHand = cs.filter((c) => h.includes(c)), t = s.table.map((g) => g.filter((c) => !cs.includes(c)));
      s.hands[p] = h.filter((c) => !inHand.includes(c));
      if (a.g === undefined || a.g < 0) t.push(cs.slice()); else (t[a.g] ?? fail('Gruppo inesistente.')).push(...cs);
      s.table = t.filter((g) => g.length).map((g) => arrange(g, MR)?.cards ?? g.sort((x, y) => rank(x) - rank(y) || suit(x) - suit(y)));
    } else if (a.t === 'back') {
      const cs = (a.c ?? []).filter((c) => s.from.hand.includes(c) && !h.includes(c)); if (!cs.length) fail('Puoi riprendere solo le carte calate in questo turno.');
      s.table = s.table.map((g) => g.filter((c) => !cs.includes(c))).filter((g) => g.length); h.push(...cs);
    } else if (a.t === 'undo') reset();
    else if (a.t === 'set' || a.t === 'done') {
      if (a.t === 'set') { reset(); const u = a.c ?? []; s.hands[p] = s.hands[p].filter((c) => !u.includes(c)); s.table = (a.gs ?? []).map((g) => arrange(g, MR)?.cards ?? g); }
      const used = s.from.hand.filter((c) => !s.hands[p].includes(c));
      if (!used.length) fail('Cala almeno una carta dalla mano, oppure pesca.');
      const all = [...s.from.table.flat(), ...used].sort((x, y) => x - y).join(), now = s.table.flat().sort((x, y) => x - y).join();
      if (all !== now) fail('Le carte del tavolo devono restare sul tavolo.');
      const bad = s.table.find((g) => !arrange(g, MR)); if (bad) fail(`${nms(bad)} non è una combinazione valida.`);
      log(s, `${who(p, 'cali', 'cala')} ${nms(used)}.`); s.idle = 0;
      end();
    } else if (a.t === 'draw') {
      reset(); if (s.stock.length) { s.hands[p].push(s.stock.pop()!); s.idle = 0; log(s, `${who(p, 'peschi', 'pesca')} una carta.`); } else { s.idle++; log(s, `${who(p, 'passi', 'passa')}.`); }
      end();
    } else fail('Mossa non prevista.');
  },
  bot(s) {
    const b = bestPlay(s.from.table, s.from.hand);
    return b.used.length ? { t: 'set', c: b.used, gs: b.groups } : { t: 'draw' };
  },
  say: (s, a) => (a.t === 'draw' ? (s.stock.length ? 'Non puoi calare nulla: pesca.' : 'Non puoi calare nulla: passa.') : `Puoi calare ${nms(a.c!)}${s.from.table.length ? ' ricomponendo il tavolo' : ''}.`),
  view(s, sel) {
    const me = s.at === 0 && !s.over, changed = s.hands[0].length !== s.from.hand.length || JSON.stringify(s.table) !== JSON.stringify(s.from.table), fromTable = sel.some((c) => !s.hands[0].includes(c));
    return {
      seats: s.hands.map((h, i) => ({ name: NAMES[i], count: h.length, active: s.at === i && !s.over, cards: s.over && i ? h.slice().sort(bySuit) : undefined })).slice(1),
      zones: [{ label: 'Mazzo', cards: s.stock.length ? [-1] : [], count: s.stock.length, kind: 'pila', a: me && !changed ? { t: 'draw' } : undefined }],
      groups: s.table.map((g, i) => ({ cards: g, bad: !arrange(g, MR), a: me && sel.length && !sel.every((c) => g.includes(c)) ? { t: 'move', c: sel, g: i } : undefined })),
      hand: s.hands[0], pick: me ? [...s.hands[0], ...s.table.flat()] : [],
      prompt: s.over ? '' : !me ? `Tocca a ${NAMES[s.at]}` : sel.length ? 'Uniscile a un gruppo oppure fanne uno nuovo' : changed ? 'Quando ogni gruppo è valido, conferma' : 'Scegli carte dalla mano o dal tavolo, oppure pesca',
      buttons: me ? [
        { label: 'Nuovo gruppo', a: { t: 'move', c: sel, g: -1 }, off: !sel.length },
        ...(fromTable ? [{ label: 'Riprendi in mano', a: { t: 'back', c: sel }, off: !sel.every((c) => s.from.hand.includes(c)) }] : []),
        { label: 'Annulla turno', a: { t: 'undo' }, off: !changed },
        changed ? { label: 'Conferma', a: { t: 'done' }, main: true, off: s.hands[0].length === s.from.hand.length || s.table.some((g) => !arrange(g, MR)) } : { label: s.stock.length ? 'Pesca e passa' : 'Passa', a: { t: 'draw' }, main: true }
      ] : []
    };
  },
  cards: (s) => [...s.hands.flat(), ...s.stock, ...s.table.flat()]
};
