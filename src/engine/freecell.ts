/** Risolutore di FreeCell: ricerca guidata, con un tetto di posizioni esaminate. */
import { isRed, rank, suit } from './cards';
import type { Move, Sol } from './solitari';

interface N { cols: number[][]; cells: number[]; f: number[]; g: number; h: number; prev: N | null; mv: Move | null }
const key = (n: { cols: number[][]; cells: number[] }): string => n.cols.map((c) => c.join('.')).sort().join('|') + '#' + n.cells.filter((c) => c >= 0).sort((a, b) => a - b).join('.');
const exact = (s: Sol): string => JSON.stringify(s.piles.map((p) => p.c));
/** mosse gia' trovate, dalla posizione alla mossa: seguendo i consigli si arriva in fondo */
const known = new Map<string, Move>();

function score(n: { cols: number[][]; cells: number[]; f: number[] }, wc: number): number {
  let h = 0; for (let s = 0; s < 4; s++) h += (13 - n.f[s]) * 2;
  for (const c of n.cols) for (let i = 0; i < c.length; i++) { const over = c.length - 1 - i; if (rank(c[i]) === n.f[suit(c[i])] + 1) h += over * 2; if (i && !(rank(c[i - 1]) === rank(c[i]) + 1 && isRed(c[i - 1]) !== isRed(c[i]))) h += rank(c[i - 1]) < rank(c[i]) ? 1.5 : 0.7; }
  return h + n.cells.filter((c) => c >= 0).length * wc;
}
export function freecellHint(s: Sol): Move | null { return known.get(exact(s)) ?? search(s, 0.3, 3, 25000) ?? search(s, 0.1, 1.2, 40000); }
function search(s: Sol, wg: number, wc: number, limit: number): Move | null {
  const root: N = { cells: s.piles.slice(0, 4).map((p) => p.c[0] ?? -1), f: [0, 1, 2, 3].map((x) => s.piles.slice(4, 8).find((p) => p.c.length && suit(p.c[0]) === x)?.c.length ?? 0), cols: s.piles.slice(8).map((p) => p.c.slice()), g: 0, h: 0, prev: null, mv: null };
  root.h = score(root, wc);
  // ogni seme usa la base che gia' occupa, oppure la prima libera
  const heap: N[] = [root], seen = new Set([key(root)]), less = (a: N, b: N): boolean => a.g * wg + a.h < b.g * wg + b.h;
  const push = (n: N): void => { let i = heap.push(n) - 1; while (i) { const p = (i - 1) >> 1; if (!less(heap[i], heap[p])) break; [heap[i], heap[p]] = [heap[p], heap[i]]; i = p; } };
  const pop = (): N => { const t = heap[0], l = heap.pop()!; if (heap.length) { heap[0] = l; let i = 0; for (;;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && less(heap[c], heap[m])) m = c; if (m === i) break; [heap[i], heap[m]] = [heap[m], heap[i]]; i = m; } } return t; };
  let win: N | null = null;
  for (let k = 0; k < limit && heap.length; k++) {
    const n = pop(); if (n.f.every((x) => x === 13)) { win = n; break; }
    const add = (from: number, i: number, to: number): void => {
      const cols = n.cols.slice(), cells = n.cells.slice(), f = n.f.slice(); let cs: number[];
      if (from < 4) { cs = [cells[from]]; cells[from] = -1; } else { cs = cols[from - 8].slice(i); cols[from - 8] = cols[from - 8].slice(0, i); }
      if (to < 4) cells[to] = cs[0]; else if (to < 8) f[suit(cs[0])]++; else cols[to - 8] = [...cols[to - 8], ...cs];
      const o = { cols, cells, f }, q = key(o); if (seen.has(q)) return; seen.add(q); push({ ...o, g: n.g + 1, h: score(o, wc), prev: n, mv: { from, i, to } });
    };
    const free = n.cells.indexOf(-1), nFree = n.cells.filter((c) => c < 0).length, empty = n.cols.findIndex((c) => !c.length), nEmpty = n.cols.filter((c) => !c.length).length;
    const tops: [number, number, number][] = []; n.cells.forEach((c, i) => { if (c >= 0) tops.push([i, 0, c]); }); n.cols.forEach((c, i) => { if (c.length) tops.push([i + 8, c.length - 1, c[c.length - 1]]); });
    let safe = false;
    for (const [from, i, c] of tops) if (rank(c) === n.f[suit(c)] + 1) { if (rank(c) <= Math.min(...n.f) + 2) { add(from, i, 4); safe = true; break; } add(from, i, 4); }
    if (safe) continue;
    for (const [from, i, c] of tops) {
      if (from >= 8) { // sequenze intere e parti di sequenza
        const col = n.cols[from - 8]; let a = i; while (a > 0 && rank(col[a - 1]) === rank(col[a]) + 1 && isRed(col[a - 1]) !== isRed(col[a])) a--;
        for (let b = a; b <= i; b++) { const len = col.length - b; n.cols.forEach((t, j) => { if (j === from - 8 || !t.length) return; const x = t[t.length - 1]; if (rank(x) === rank(col[b]) + 1 && isRed(x) !== isRed(col[b]) && len <= (nFree + 1) * 2 ** nEmpty) add(from, b, j + 8); }); if (empty >= 0 && b > 0 && len <= (nFree + 1) * 2 ** (nEmpty - 1)) add(from, b, empty + 8); }
        if (free >= 0) add(from, i, free);
      } else { n.cols.forEach((t, j) => { if (!t.length) return; const x = t[t.length - 1]; if (rank(x) === rank(c) + 1 && isRed(x) !== isRed(c)) add(from, 0, j + 8); }); if (empty >= 0) add(from, 0, empty + 8); }
    }
  }
  if (!win) return null;
  const path: Move[] = []; for (let n: N | null = win; n && n.mv; n = n.prev) path.unshift(n.mv);
  if (known.size > 5000) known.clear();
  // si ripercorre la soluzione sui mucchi veri, scegliendo la base giusta per ogni seme
  const P = s.piles.map((p) => p.c.slice()); let first: Move | null = null;
  for (const m of path) {
    const c = P[m.from][m.i], to = m.to >= 4 && m.to < 8 ? [4, 5, 6, 7].find((b) => (P[b].length ? suit(P[b][0]) === suit(c) : rank(c) === 1))! : m.to, mv = { ...m, to };
    known.set(JSON.stringify(P), mv); first ??= mv; P[to].push(...P[m.from].splice(m.i));
  }
  return first;
}
