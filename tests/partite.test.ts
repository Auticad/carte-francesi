import { describe, expect, it } from 'vitest';
import { CATALOG, defaults } from '../src/engine/catalogo';
import { hint, move, newSol, tapStock, undo, type SolId } from '../src/engine/solitari';
import type { Action, Base } from '../src/engine/types';

const sig = (c: number[]): string => c.slice().sort((a, b) => a - b).join();
const RUNS: Record<string, number> = { bridge: 6, cuori: 3, poker: 6, burraco: 6, pinnacolo: 6, scala40: 6, machiavelli: 6, gin: 6 };

describe('partite automatiche: finiscono e nessuna carta si perde', () => {
  for (const g of CATALOG.filter((x) => x.game)) for (const n of g.players) it(`${g.name} in ${n}`, () => {
    const G = g.game!, runs = RUNS[g.id] ?? 25;
    for (let seed = 1; seed <= runs; seed++) {
      const s = G.start(n, defaults(g), seed * 7717) as Base; let all = sig(G.cards(s)), k = 0, hands = 0;
      expect(new Set(G.cards(s)).size).toBe(G.cards(s).length);
      for (; k < 60000; k++) {
        const v = G.view(s, []); expect(v.seats.length).toBe(g.id === 'blackjack' ? n - 2 : n - 1);
        if (s.over) { hands++; expect(s.over.rows.length).toBeGreaterThan(0); if (s.over.match || (hands >= 25)) break; G.play(s, { t: 'next' }); all = sig(G.cards(s)); continue; }
        const p = G.turn(s); expect(p).toBeGreaterThanOrEqual(0);
        const a: Action = G.bot(s, p); expect(typeof G.say(s, a)).toBe('string');
        try { G.play(s, a); } catch (e) { throw new Error(`${g.name} n=${n} seme ${seed} passo ${k} posto ${p}: ${JSON.stringify(a)} → ${(e as Error).message}\n${s.log.slice(-6).join('\n')}`); }
        if (k % 7 === 0 || s.over) expect(sig(G.cards(s))).toBe(all);
      }
      expect(k, `seme ${seed}: ${s.log.slice(-8).join(' ')}`).toBeLessThan(60000);
    }
  }, 180000);
});

describe('solitari', () => {
  for (const [id, opt, total] of [['klondike', { pesca: 1 }, 52], ['klondike', { pesca: 3 }, 52], ['spider', { semi: 1 }, 104], ['spider', { semi: 2 }, 104], ['spider', { semi: 4 }, 104], ['freecell', {}, 52], ['piramide', {}, 52]] as [SolId, Record<string, number>, number][]) it(`${id} ${JSON.stringify(opt)}`, () => {
    let won = 0;
    for (let d = 1; d <= 60; d++) {
      let s = newSol(id, opt, d); const cs = s.piles.flatMap((p) => p.c); expect(cs.length).toBe(total); expect(new Set(cs).size).toBe(total); const all = sig(cs), seen = new Set<string>();
      for (let k = 0; k < 400 && !s.won; k++) {
        const h = hint(s); if (!h) break; const t = h === 'mazzo' ? tapStock(s) : move(s, h); expect(t).not.toBe(s); expect(undo(t).piles).toEqual(s.piles); s = t;
        expect(sig(s.piles.flatMap((p) => p.c))).toBe(all); const key = JSON.stringify(s.piles); if (seen.has(key)) break; seen.add(key);
      }
      if (s.won) won++;
    }
    console.log(id, JSON.stringify(opt), 'vinti dal consiglio', won, 'su 60');
  }, 60000);
});
