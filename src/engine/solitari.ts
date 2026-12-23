/** Solitari: Klondike, Spider, FreeCell e Piramide sullo stesso modello di mucchi. */
import { card, deck, isRed, nm, rank, shuffle, suit } from './cards';
import { freecellHint } from './freecell';

export type SolId = 'klondike' | 'spider' | 'freecell' | 'piramide';
export interface Pile { k: 'mazzo' | 'scarto' | 'base' | 'col' | 'cella' | 'pir'; c: number[]; /** carte scoperte, contate dalla cima */ up: number }
export interface Sol { game: SolId; seed: number; opt: Record<string, number>; deal: number; piles: Pile[]; moves: number; hist: string[]; passes: number; won: boolean }
export interface Move { from: number; i: number; to: number }
const P = (k: Pile['k'], c: number[] = [], up = c.length): Pile => ({ k, c, up });
const last = (p: Pile): number | undefined => p.c[p.c.length - 1];

export function newSol(game: SolId, opt: Record<string, number>, deal: number): Sol {
  const s: Sol = { game, seed: deal, opt, deal, piles: [], moves: 0, hist: [], passes: 0, won: false };
  if (game === 'spider') {
    const suits = opt.semi === 1 ? [0] : opt.semi === 2 ? [0, 1] : [0, 1, 2, 3], d: number[] = [];
    for (let k = 0; k < 8 / suits.length; k++) for (const x of suits) for (let r = 1; r <= 13; r++) d.push(card(x, r, k));
    shuffle(d, s); const cols = Array.from({ length: 10 }, (_, i) => P('col', d.splice(0, i < 4 ? 6 : 5), 1)); s.piles = [P('mazzo', d, 0), P('base'), ...cols]; return s;
  }
  const d = shuffle(deck(), s);
  if (game === 'klondike') { const cols = Array.from({ length: 7 }, (_, i) => P('col', d.splice(0, i + 1), 1)); s.piles = [P('mazzo', d, 0), P('scarto'), P('base'), P('base'), P('base'), P('base'), ...cols]; }
  else if (game === 'freecell') s.piles = [...Array.from({ length: 4 }, () => P('cella')), ...Array.from({ length: 4 }, () => P('base')), ...Array.from({ length: 8 }, (_, i) => P('col', d.splice(0, i < 4 ? 7 : 6)))];
  else { const pir = Array.from({ length: 28 }, () => P('pir', [d.pop()!])); s.piles = [P('mazzo', d, 0), P('scarto'), P('base'), ...pir]; }
  return s;
}
/** Piramide: la carta e' libera se le due che la coprono non ci sono piu' */
export function freePir(s: Sol, i: number): boolean {
  const p = s.piles[i]; if (p.k !== 'pir') return p.k === 'scarto'; const n = i - 3; let r = 0; while (((r + 1) * (r + 2)) / 2 <= n) r++;
  return r === 6 || (!s.piles[3 + n + r + 1].c.length && !s.piles[3 + n + r + 2].c.length);
}
const chain = (s: Sol, a: number, b: number): boolean => rank(a) === rank(b) + 1 && (s.game === 'spider' ? true : isRed(a) !== isRed(b));
export function canPick(s: Sol, from: number, i: number): boolean {
  const p = s.piles[from]; if (i < 0 || i >= p.c.length || i < p.c.length - p.up) return false;
  if (p.k === 'mazzo' || (p.k === 'base' && s.game !== 'klondike' && s.game !== 'freecell')) return false;
  if (p.k === 'pir') return freePir(s, from);
  if (p.k !== 'col') return i === p.c.length - 1;
  for (let k = i; k < p.c.length - 1; k++) if (!chain(s, p.c[k], p.c[k + 1]) || (s.game === 'spider' && suit(p.c[k]) !== suit(p.c[k + 1]))) return false;
  return true;
}
/** FreeCell: quante carte si possono spostare insieme con celle e colonne libere */
export const maxRun = (s: Sol, to: number): number => { const cells = s.piles.filter((p) => p.k === 'cella' && !p.c.length).length, cols = s.piles.filter((p, i) => p.k === 'col' && !p.c.length && i !== to).length; return (cells + 1) * 2 ** cols; };
export function canMove(s: Sol, m: Move): boolean {
  if (!canPick(s, m.from, m.i)) return false; const a = s.piles[m.from], b = s.piles[m.to], c = a.c[m.i], n = a.c.length - m.i, t = last(b);
  if (s.game === 'piramide') { if (rank(c) === 13) return b.k === 'base'; return m.from !== m.to && t !== undefined && (b.k === 'pir' || b.k === 'scarto') && freePir(s, m.to) && rank(c) + rank(t) === 13; }
  if (m.from === m.to) return false;
  if (b.k === 'base') return s.game !== 'spider' && n === 1 && (t === undefined ? rank(c) === 1 : suit(t) === suit(c) && rank(c) === rank(t) + 1);
  if (b.k === 'cella') return n === 1 && t === undefined && a.k !== 'cella';
  if (b.k !== 'col') return false;
  if (s.game === 'freecell' && n > maxRun(s, m.to)) return false;
  if (t === undefined) return s.game !== 'klondike' || rank(c) === 13;
  return chain(s, t, c);
}
const snap = (s: Sol): void => { s.hist.push(JSON.stringify([s.piles, s.passes])); if (s.hist.length > 400) s.hist.shift(); s.moves++; };
function settle(s: Sol): void {
  for (const p of s.piles) if (p.k === 'col') {
    p.up = Math.min(p.up, p.c.length);
    if (s.game === 'spider' && p.up >= 13) { const r = p.c.slice(-13); if (rank(r[0]) === 13 && r.every((c, i) => suit(c) === suit(r[0]) && rank(c) === 13 - i)) { p.c.splice(-13); p.up -= 13; s.piles[1].c.push(...r); s.piles[1].up += 13; } }
    if (!p.up && p.c.length) p.up = 1;
  }
  s.won = s.game === 'spider' ? s.piles[1].c.length === 104 : s.game === 'piramide' ? s.piles.every((p) => p.k !== 'pir' || !p.c.length) : s.piles.filter((p) => p.k === 'base').every((p) => p.c.length === 13);
}
export function move(s0: Sol, m: Move): Sol {
  if (!canMove(s0, m)) return s0; const s = structuredClone(s0); snap(s); const a = s.piles[m.from], b = s.piles[m.to], cs = a.c.splice(m.i); a.up = Math.max(0, a.up - cs.length);
  if (s.game === 'piramide') { const out = s.piles[2]; out.c.push(...cs); if (b !== out) { out.c.push(b.c.pop()!); b.up--; } out.up = out.c.length; if (a.k === 'scarto') a.up = a.c.length; } else { b.c.push(...cs); b.up += cs.length; }
  settle(s); return s;
}
export function tapStock(s0: Sol): Sol {
  const s = structuredClone(s0), st = s.piles[0], w = s.piles[1]; if (st.k !== 'mazzo') return s0;
  if (s.game === 'spider') { if (!st.c.length || s.piles.some((p) => p.k === 'col' && !p.c.length)) return s0; snap(s); for (const p of s.piles) if (p.k === 'col') { p.c.push(st.c.pop()!); p.up++; } settle(s); return s; }
  if (st.c.length) { snap(s); const k = s.game === 'klondike' ? s.opt.pesca : 1; for (let i = 0; i < k && st.c.length; i++) w.c.push(st.c.pop()!); w.up = w.c.length; return s; }
  if (!w.c.length || (s.game === 'piramide' && s.passes >= 2)) return s0;
  snap(s); st.c = w.c.reverse(); w.c = []; w.up = 0; s.passes++; return s;
}
export function undo(s0: Sol): Sol { if (!s0.hist.length) return s0; const s = structuredClone(s0), [p, k] = JSON.parse(s.hist.pop()!) as [Pile[], number]; s.piles = p; s.passes = k; s.moves++; s.won = false; return s; }
export const stockBlocked = (s: Sol): string => (s.game === 'spider' && s.piles[0].c.length && s.piles.some((p) => p.k === 'col' && !p.c.length) ? 'Prima di distribuire riempi le colonne vuote.' : s.game === 'piramide' && !s.piles[0].c.length && s.passes >= 2 ? 'Hai già girato il mazzo tre volte.' : 'Il mazzo è vuoto.');

function all(s: Sol): Move[] { const out: Move[] = []; s.piles.forEach((p, from) => { for (let i = Math.max(0, p.c.length - Math.max(p.up, 1)); i < p.c.length; i++) if (canPick(s, from, i)) s.piles.forEach((_, to) => { if (canMove(s, { from, i, to })) out.push({ from, i, to }); }); }); return out; }
/** Preferenza della mossa: carte in base, carte coperte da girare, sequenze piu' lunghe. */
function worth(s: Sol, m: Move): number {
  const a = s.piles[m.from], b = s.piles[m.to], c = a.c[m.i], n = a.c.length - m.i, t = last(b);
  if (s.game === 'piramide') return 10 + (a.k === 'pir' ? 2 : 0) + (b.k === 'pir' ? 2 : 0);
  if (a.k === 'base') return -10;
  if (b.k === 'base') { const low = Math.min(...s.piles.filter((p) => p.k === 'base').map((p) => p.c.length)); return rank(c) <= low + 2 ? 60 : 24; }
  const flips = a.k === 'col' && a.c.length > a.up && n === a.up, prev = m.i > 0 ? a.c[m.i - 1] : undefined, linked = a.k === 'col' && prev !== undefined && m.i > a.c.length - a.up && chain(s, prev, c) && (s.game !== 'spider' || suit(prev) === suit(c));
  if (b.k === 'cella') return linked ? -8 : 1;
  if (s.game === 'spider') { let v = t === undefined ? (m.i === 0 ? -20 : 3) : suit(t) === suit(c) ? 30 + n : 8; if (linked) v -= 40; if (prev !== undefined && t !== undefined && !linked && m.i > a.c.length - a.up && chain(s, prev, c) && suit(t) !== suit(c)) v -= 12; if (flips) v += 12; return v; }
  if (t === undefined) return m.i === 0 && a.k === 'col' ? -20 : s.game === 'klondike' ? (flips || a.k === 'scarto' ? 20 : -5) : linked ? -5 : 4;
  if (linked) return -6; return a.k === 'cella' ? 26 : flips ? 40 + a.c.length - a.up : a.k === 'scarto' ? 22 : s.game === 'klondike' ? (a.c.length === n ? 14 : 2) : 14;
}
export function hint(s: Sol): Move | 'mazzo' | null {
  if (s.game === 'freecell') { const m = freecellHint(s); if (m) return m; }
  const ms = all(s).map((m) => ({ m, v: worth(s, m) })).sort((a, b) => b.v - a.v);
  if (ms.length && ms[0].v > 2) return ms[0].m; if (tapStock(s) !== s) return 'mazzo'; return ms.length && ms[0].v > -8 ? ms[0].m : null;
}
/** Destinazione migliore per il tocco semplice */
export function best(s: Sol, from: number, i: number): Move | null { const ms = s.piles.map((_, to) => ({ from, i, to })).filter((m) => canMove(s, m)).sort((a, b) => worth(s, b) - worth(s, a)); return ms[0] ?? null; }
export const canFinish = (s: Sol): boolean => (s.game === 'klondike' || s.game === 'freecell') && !s.won && s.piles.every((p) => (p.k === 'col' ? p.up === p.c.length && (s.game === 'klondike' || p.c.every((c, i) => i === 0 || rank(p.c[i - 1]) >= rank(c))) : p.k === 'mazzo' || p.k === 'scarto' ? !p.c.length : true));
export function finishStep(s: Sol): Sol { const m = all(s).filter((x) => s.piles[x.to].k === 'base' && s.piles[x.from].k !== 'base').sort((a, b) => rank(s.piles[a.from].c[a.i]) - rank(s.piles[b.from].c[b.i]))[0]; return m ? move(s, m) : s; }
export function sayMove(s: Sol, h: Move | 'mazzo' | null): string {
  if (!h) return 'Non vedo mosse utili: annulla qualche mossa o ricomincia.'; if (h === 'mazzo') return s.game === 'spider' ? 'Distribuisci dal mazzo.' : s.piles[0].c.length ? 'Gira dal mazzo.' : 'Rigira il mazzo.';
  const c = nm(s.piles[h.from].c[h.i]), b = s.piles[h.to], t = last(b);
  if (s.game === 'piramide') return b.k === 'base' ? `Togli ${c}.` : `Togli ${c} con ${nm(t!)}.`;
  return b.k === 'base' ? `Porta ${c} in base.` : b.k === 'cella' ? `Parcheggia ${c} in una cella.` : t === undefined ? `Sposta ${c} nella colonna vuota.` : `Sposta ${c} sotto ${nm(t)}.`;
}
