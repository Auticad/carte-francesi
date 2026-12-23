import { describe, expect, it } from 'vitest';
import { card, deck, rank, rnd, shuffle, suit } from '../src/engine/cards';
import { arrange, type MeldRules } from '../src/engine/melds';
import { RULES, burraco, burracoBonus, pinnaPoints, pts40, scala40, type Rummy } from '../src/engine/rummy';
import { MR, machiavelli, solve } from '../src/engine/machiavelli';
import { dead } from '../src/engine/gin';
import { HANDS, evaluate, handKind, payout } from '../src/engine/poker';
import { basic, total } from '../src/engine/blackjack';
import { bidCode, bridge, bridgeScore, canBid, type Bridge } from '../src/engine/bridge';
import { cuori, pen, type Cuori } from '../src/engine/cuori';
import { dubito, otto, presidente, type Dubito, type Otto, type Presid } from '../src/engine/veloci';
import { CATALOG } from '../src/engine/catalogo';
import { parse } from '../src/engine/regole';
import { bidBot, explain } from '../src/engine/bridge';
import { canMove, hint, move, newSol } from '../src/engine/solitari';

/** 'KS' = re di picche, 'JK' = jolly, un apostrofo indica il secondo mazzo */
const C = (x: string): number[] => x.split(' ').map((t) => { const d = t.endsWith("'") ? 1 : 0, k = t.replace("'", ''); if (k === 'JK') return d * 54 + 52; const v = k.slice(0, -1), r = ({ A: 1, J: 11, Q: 12, K: 13 } as Record<string, number>)[v] ?? Number(v); return card('SHDC'.indexOf(k.slice(-1)), r, d); });
const A = (x: string, r: MeldRules) => arrange(C(x), r);

describe('combinazioni', () => {
  it('Scala 40', () => {
    const r = RULES.scala40;
    expect(A('7S 7H 7D', r)?.kind).toBe('gruppo'); expect(A("7S 7S' 7D", r)).toBeNull(); expect(A('5H 6H 7H', r)?.kind).toBe('scala'); expect(A('5H 6S 7H', r)).toBeNull();
    expect(A('QH KH AH', r)?.at).toEqual([12, 13, 14]); expect(A('KH AH 2H', r)).toBeNull(); expect(A("7S JK JK'", r)).toBeNull(); expect(A("5H JK 7H JK'", r)).toBeNull();
    expect(pts40(A('KS KH KD', r)!)).toBe(30); expect(pts40(A('QH KH AH', r)!)).toBe(31); expect(pts40(A('AH 2H 3H', r)!)).toBe(6); expect(pts40(A('AS AH AD', r)!)).toBe(33); expect(pts40(A('9H JK JH', r)!)).toBe(29); expect(pts40(A('JS JH JD JC', r)!)).toBe(40);
  });
  it('Burraco: pinelle, 2 naturale, premi', () => {
    const r = RULES.burraco;
    expect(A("7S 7S' 7D", r)?.kind).toBe('gruppo'); expect(A('AS 2S 3S', r)?.wild).toBe(-1); expect(A('5H 2S 7H', r)?.wild).toBe(1); expect(A("AS 2S 3S 2H 5S", r)?.wild).toBe(3); expect(A('5H 2S JK 8H', r)).toBeNull(); expect(A('2S 2H 2D', r)).toBeNull();
    expect(burracoBonus(A('3H 4H 5H 6H 7H 8H 9H', r)!)).toBe(200); expect(burracoBonus(A('3H 4H 5H JK 7H 8H 9H', r)!)).toBe(100); expect(burracoBonus(A('3H 4H 5H 6H 7H 8H 9H JK', r)!)).toBe(150); expect(burracoBonus(A('3H 4H 5H', r)!)).toBe(0);
  });
  it('Pinnacolo: 2 neri matte, 2 rossi no, doppi e pinnacola', () => {
    const r = RULES.pinnacolo;
    expect(A('5H 2S 7H', r)?.wild).toBe(1); expect(A('5H 2D 7H', r)).toBeNull(); expect(pinnaPoints(A('KS KH KD', r)!)).toBe(30); expect(pinnaPoints(A('KS KH KD KC', r)!)).toBe(80);
    expect(pinnaPoints(A("AH 2H 3H 4H 5H 6H 7H 8H 9H 10H JH QH KH AH'", r)!)).toBe((30 + 5 * 5 + 7 * 10) * 2 + 500);
  });
  it('Gin: punti scoperti minimi, asso solo basso', () => { expect(dead(C('AS 2S 3S 7H 7D 7C KS KH KD 4C')).pts).toBe(4); expect(dead(C('QH KH AH')).pts).toBe(21); expect(dead(C('5H 6H 7H 7S 7D 2C')).pts).toBe(13); });
});

describe('flusso dei giochi di combinazione', () => {
  it('Scala 40: apertura a 40, scarto bloccato sotto soglia, jolly riscattato', () => {
    const s = scala40.start(2, { punti: 101 }, 1) as Rummy; s.at = 0; s.phase = 'gioca'; s.table = []; s.hands[0] = C("KS KH KD 5H 6H 7H 9C 9D JK 10S 3C"); 
    scala40.play(s, { t: 'meld', c: C('KS KH KD') }); expect(s.open[0]).toBe(false); expect(() => scala40.play(s, { t: 'discard', c: C('3C') })).toThrow(/40/);
    scala40.play(s, { t: 'meld', c: C('5H 6H 7H') }); expect(s.open[0]).toBe(true); scala40.play(s, { t: 'meld', c: C('9C 9D JK') }); s.hands[0].push(...C('9S'));
    scala40.play(s, { t: 'add', c: C('9S'), g: 2 }); expect(s.hands[0]).toContain(C('JK')[0]); expect(s.table[2].m.wild).toBe(-1);
  });
  it('Burraco: pozzetto al volo, niente chiusura senza burraco o con una matta', () => {
    const s = burraco.start(2, { punti: 505 }, 3) as Rummy; s.at = 0; s.phase = 'gioca'; s.hands[0] = C('5H 6H 7H'); burraco.play(s, { t: 'meld', c: C('5H 6H 7H') }); expect(s.hands[0].length).toBe(11); expect(s.got).toEqual([0]);
    s.hands[0] = C('9S 9H 9D 3C'); expect(() => burraco.play(s, { t: 'meld', c: C('9S 9H 9D') })).toThrow(/burraco/); expect(() => burraco.play({ ...s, hands: [C('3C'), s.hands[1]] } as Rummy, { t: 'discard', c: C('3C') })).toThrow(/burraco/);
    s.table = [{ o: 0, m: arrange(C('4H 5H 6H 7H 8H 9H 10H'), RULES.burraco)! }]; s.hands[0] = C('2C'); expect(() => burraco.play(s, { t: 'discard', c: C('2C') })).toThrow(/matta/);
    s.hands[0] = C('3C'); burraco.play(s, { t: 'discard', c: C('3C') }); expect(s.over).not.toBeNull(); expect(s.scores[0]).toBe(50 + 200 + 100);
  });
  it('Burraco in tre: chi prende il primo pozzetto gioca contro due soci', () => { const s = burraco.start(3, { punti: 505 }, 3) as Rummy; expect(s.pots.map((p) => p.length)).toEqual([18, 11]); s.at = 1; s.phase = 'gioca'; s.hands[1] = C('5H 6H 7H'); burraco.play(s, { t: 'meld', c: C('5H 6H 7H') }); expect(s.hands[1].length).toBe(18); expect(s.team).toEqual([3, 1, 3]); });
});

describe('Machiavelli', () => {
  it('trova la ricomposizione del tavolo', () => {
    // 4-5-6-7 di cuori sul tavolo e 7♠ 7♦ in mano: si stacca il 7♥
    const r = solve(C('4H 5H 6H 7H'), C('7S 7D'))!; expect(r.used.length).toBe(2); for (const g of r.groups) expect(arrange(g, MR)).not.toBeNull();
    expect(solve([], C('QS KS AS AH AD'))!.used.length).toBe(3); expect(solve(C('AS 2S 3S'), C('QS KS'))!.used.length).toBe(0); expect(solve(C('AS 2S 3S 4S'), C('QS KS'))!.used.length).toBe(2);
  });
  it('coincide con la ricerca esaustiva su mani casuali', () => {
    const brute = (T: number[], H: number[]): number => { // massimo di carte di H coperte insieme a tutte quelle di T
      const cs = [...T, ...H], groups: number[] = []; for (let m = 0; m < 1 << cs.length; m++) { const g = cs.filter((_, i) => m >> i & 1); if (g.length >= 3 && g.length <= 6 && arrange(g, MR)) groups.push(m); }
      const need = (1 << T.length) - 1, memo = new Map<number, number>(); const go = (done: number): number => { const h = memo.get(done); if (h !== undefined) return h; let b = (done & need) === need ? cs.filter((_, i) => i >= T.length && done >> i & 1).length : -1; for (const g of groups) if (!(g & done)) b = Math.max(b, go(done | g)); memo.set(done, b); return b; }; return go(0);
    };
    const r = { seed: 5 }; for (let k = 0; k < 40; k++) { const pool = shuffle(deck(2).filter((c) => rank(c) <= 5 && suit(c) <= 2), r), T0 = arrange([card(0, 2), card(0, 3), card(0, 4)], MR)!.cards, H = pool.filter((c) => !T0.includes(c)).slice(0, 8 + Math.floor(rnd(r) * 2)); const x = solve(T0, H)!; expect(x.used.length).toBe(brute(T0, H)); expect(x.groups.flat().sort((a, b) => a - b)).toEqual([...T0, ...x.used].sort((a, b) => a - b)); for (const g of x.groups) expect(arrange(g, MR), g.join()).not.toBeNull(); }
  }, 60000);
  it('il tavolo deve tornare valido', () => { const s = machiavelli.start(2, {}, 4); s.table = [C('4H 5H 6H 7H')]; s.hands[0] = C('7S 7D 2C'); s.from = { table: [C('4H 5H 6H 7H')], hand: C('7S 7D 2C') }; machiavelli.play(s, { t: 'move', c: C('7H 7S 7D'), g: -1 }); expect(s.table.length).toBe(2); machiavelli.play(s, { t: 'done' }); expect(s.at).toBe(1); expect(s.hands[0]).toEqual(C('2C')); });
});

describe('poker', () => {
  const k = (x: string): string => HANDS[handKind(evaluate(C(x)))];
  it('riconosce tutte le mani', () => {
    expect(k('2S 5H 9D JC KS 3H 7D')).toBe('carta alta'); expect(k('2S 2H 9D JC KS 3H 7D')).toBe('coppia'); expect(k('2S 2H 9D 9C KS KH 7D')).toBe('doppia coppia'); expect(k('2S 2H 2D JC KS 3H 7D')).toBe('tris'); expect(k('AS 2H 3D 4C 5S KH KD')).toBe('scala');
    expect(k('2S 5S 9S JS KS 3H 7D')).toBe('colore'); expect(k('2S 2H 2D JC JS 3H 7D')).toBe('full'); expect(k('2S 2H 2D 2C JS JH JD')).toBe('poker'); expect(k('9H 10H JH QH KH AS AD')).toBe('scala colore');
    expect(evaluate(C('KS KH 9D 5C 4S'))).toBeGreaterThan(evaluate(C('KD KC 8D 5H 4H'))); expect(evaluate(C('2S 3H 4D 5C 6S'))).toBeGreaterThan(evaluate(C('AS 2H 3D 4C 5S'))); expect(evaluate(C('KS KH 9D 9C 5S 5H AD'))).toBe(evaluate(C('KD KC 9S 9H AS 4H 2D')));
  });
  it('piatti secondari', () => { expect(payout([100, 300, 300], [false, false, false], [9, 5, 3])).toEqual([300, 400, 0]); expect(payout([100, 100, 50], [false, false, true], [4, 4, 0])).toEqual([125, 125, 0]); expect(payout([200, 50, 50], [false, false, false], [1, 2, 2])).toEqual([150, 75, 75]); });
});
describe('blackjack', () => { it('punteggi e strategia di base', () => {
  expect(total(C('AS KS'))).toEqual({ v: 21, soft: true }); expect(total(C('AS AH 9D'))).toEqual({ v: 21, soft: true }); expect(total(C('AS KH 5D'))).toEqual({ v: 16, soft: false });
  const h = (x: string) => ({ c: C(x), bet: 10, dbl: false, done: false, split: false }), up = (x: string): number => C(x)[0];
  expect(basic(h('8S 8H'), up('KD'), true, true)).toBe('split'); expect(basic(h('10S 6H'), up('7D'), true, false)).toBe('hit'); expect(basic(h('10S 2H'), up('4D'), true, false)).toBe('stand'); expect(basic(h('6S 5H'), up('6D'), true, false)).toBe('double'); expect(basic(h('AS 7H'), up('9D'), true, false)).toBe('hit'); expect(basic(h('10S KH'), up('6D'), true, true)).toBe('stand');
}); });
describe('bridge', () => {
  it('punteggi', () => { for (const [l, d, x, v, m, p] of [[1, 4, 0, false, 7, 90], [3, 4, 0, false, 9, 400], [3, 4, 0, true, 10, 630], [4, 2, 0, true, 10, 620], [4, 3, 0, false, 11, 450], [5, 0, 0, false, 11, 400], [6, 4, 0, true, 12, 1440], [7, 3, 0, false, 13, 1510], [2, 3, 1, false, 8, 470], [2, 3, 2, true, 9, 1240], [4, 3, 0, true, 8, -200], [4, 3, 1, false, 7, -500], [3, 4, 1, true, 7, -500], [1, 0, 1, false, 7, 140]] as [number, number, number, boolean, number, number][]) expect(bridgeScore(l, d, x, v, m), `${l}/${d}/${x}/${v}/${m}`).toBe(p); });
  it('licita: ordine, contro, giocante', () => {
    const s = bridge.start(4, {}, 2) as Bridge; for (const n of [bidCode(1, 2), 0, bidCode(2, 2)]) bridge.play(s, { t: 'bid', n }); expect(canBid(s, bidCode(2, 1))).toBe(false); expect(canBid(s, 1)).toBe(true); bridge.play(s, { t: 'bid', n: 1 }); expect(canBid(s, 2)).toBe(true); for (let i = 0; i < 3; i++) bridge.play(s, { t: 'bid', n: 0 });
    expect(s.phase).toBe('gioco'); expect(s.declarer).toBe(0); expect(s.at).toBe(1); expect(s.dbl).toBe(1);
  });
});
describe('Cuori e veloci', () => {
  it('Cuori: totale 26 punti e cappotto', () => { expect(deck().reduce((t, c) => t + pen(c), 0)).toBe(26); const s = cuori.start(4, { punti: 100 }, 1) as Cuori; s.phase = 'gioco'; s.at = 0; s.trick = []; s.hands = [C('AH'), C('2H'), C('3H'), C('4H')]; s.broken = true; const got = deck().filter((c) => pen(c) && !C('AH 2H 3H 4H').includes(c)); s.won = [[...got], [], [], []]; for (const c of ['AH', '2H', '3H', '4H']) cuori.play(s, { t: 'play', c: C(c) }); expect(s.scores).toEqual([0, 26, 26, 26]); });
  it('Dubito: la bugia si paga', () => { const s = dubito.start(3, {}, 1) as Dubito; s.at = 0; s.hands = [C('5H 6D'), C('9S 8D'), C('KD QD')]; s.gone = []; dubito.play(s, { t: 'play', c: C('5H'), n: 9 }); dubito.play(s, { t: 'doubt' }); expect(s.hands[0].length).toBe(2); expect(s.at).toBe(1); });
  it('Presidente: servono carte uguali, più alte, e il 2 chiude', () => { const s = presidente.start(4, { mani: 3 }, 1) as Presid; s.at = 0; s.hands = [C('5H 5D 2S 3S'), C('4S 4H 6S 6H'), C('9S'), C('KS')]; presidente.play(s, { t: 'play', c: C('5H 5D') }); expect(() => presidente.play(s, { t: 'play', c: C('4S 4H') })).toThrow(); presidente.play(s, { t: 'play', c: C('6S 6H') }); presidente.play(s, { t: 'pass' }); presidente.play(s, { t: 'pass' }); presidente.play(s, { t: 'pass' }); expect(s.top).toBeNull(); expect(s.at).toBe(1); });
  it('8 Americano: 2 che si sommano e seme chiamato', () => { const s = otto.start(3, { punti: 100 }, 1) as Otto; s.at = 0; s.pile = C('2H'); s.suit = 1; s.debt = 0; s.hands = [C('2S 3S'), C('2D KD'), C('9C 8C')]; otto.play(s, { t: 'play', c: C('2S') }); expect(() => otto.play(s, { t: 'play', c: C('KD') })).toThrow(); otto.play(s, { t: 'play', c: C('2D') }); expect(s.debt).toBe(4); otto.play(s, { t: 'draw' }); expect(s.hands[2].length).toBe(6); expect(s.at).toBe(0); });
});
describe('solitari', () => {
  it('FreeCell: il consiglio porta alla vittoria', () => { let won = 0; const t = Date.now(); for (let d = 1; d <= 20; d++) { let s = newSol('freecell', {}, d); for (let k = 0; k < 300 && !s.won; k++) { const h = hint(s); if (!h || h === 'mazzo') break; const n = move(s, h); if (n === s) throw new Error('mossa non valida ' + JSON.stringify(h)); s = n; } if (s.won) won++; } console.log('FreeCell risolti', won, 'su 20 in', Date.now() - t, 'ms'); expect(won).toBeGreaterThanOrEqual(19); }, 120000);
  it('FreeCell: limite alle sequenze', () => { const s = newSol('freecell', {}, 1); s.piles.forEach((p) => { p.c = []; p.up = 0; }); s.piles[8].c = C('6S 5H 4S 3H 2S AH'); s.piles[8].up = 6; s.piles[9].c = C('7H'); s.piles[9].up = 1; for (let i = 10; i < 16; i++) { s.piles[i].c = [card(3, i - 1)]; s.piles[i].up = 1; } expect(canMove(s, { from: 8, i: 0, to: 9 })).toBe(false); expect(canMove(s, { from: 8, i: 1, to: 9 })).toBe(false); s.piles[15].c = []; expect(canMove(s, { from: 8, i: 0, to: 9 })).toBe(true); });
});

describe('schede delle regole', () => {
  it('ogni gioco ha scopo, svolgimento e consigli; le tabelle sono regolari', () => { for (const g of CATALOG) { expect(g.rules.length, g.id).toBeGreaterThanOrEqual(4); expect(g.rules.some((s) => s.t === 'Per cominciare' || g.id === 'bridge'), g.id).toBe(true); for (const s of g.rules) { expect(s.v || s.es || s.tab, `${g.id} ${s.t}`).toBeTruthy(); if (s.tab) for (const r of s.tab) expect(r.length).toBe(s.tab[0].length); for (const e of s.es ?? []) for (const c of parse(e.c)) expect(c >= 0 && c < 54).toBe(true); } } });
  it('gli esempi di combinazione sono validi', () => { const ok = (id: string, sec: string, r: MeldRules, n?: number) => CATALOG.find((g) => g.id === id)!.rules.find((s) => s.t === sec)!.es!.slice(0, n).forEach((e) => expect(arrange(parse(e.c).map((c, i, a) => (a.indexOf(c) < i ? c + 54 : c)), r), `${id} ${e.c}`).not.toBeNull()); ok('scala40', 'Le combinazioni', RULES.scala40); ok('burraco', 'Le combinazioni', RULES.burraco); ok('pinnacolo', 'Le combinazioni', RULES.pinnacolo); ok('machiavelli', 'Le combinazioni', MR); });
  it('le mani di poker sono in ordine decrescente', () => { const es = CATALOG.find((g) => g.id === 'poker')!.rules.find((s) => s.t.startsWith('Le mani'))!.es!.map((e) => handKind(evaluate(parse(e.c)))); expect(es).toEqual([8, 7, 6, 5, 4, 3, 2, 1, 0]); });
  it('gli esempi di punteggio del Bridge tornano', () => { expect([bridgeScore(2, 2, 0, false, 8), bridgeScore(3, 4, 0, false, 9), bridgeScore(4, 3, 0, false, 10), bridgeScore(6, 2, 0, false, 12)]).toEqual([110, 400, 420, 980]); });
  it('la tabella delle aperture coincide con la licita del computer', () => {
    const open = (h: string): number => { const s = bridge.start(4, {}, 1) as Bridge; s.at = 0; s.bids = []; s.hands[0] = C(h); return bidBot(s, 0); };
    expect(open('AS KS 8S 6S 3S AH 4H 7D 5D 2D KC 9C 2C')).toBe(bidCode(1, 3)); expect(open('AS QS 8S KH 9H 4H KD QD 7D 5D KC 9C 2C')).toBe(bidCode(1, 4)); expect(open('KS QS 10S 8S 6S 3S 4H 2H 7D 5D 2D 9C 2C')).toBe(0); expect(open('KS QS JS 8S 6S 3S 4H 2H 7D 5D 2D 9C 2C')).toBe(bidCode(2, 3)); expect(open('KS QS JS 10S 8S 6S 3S 4H 2H 7D 5D 9C 2C')).toBe(bidCode(3, 3)); expect(open('AS KS QS AH KH QH AD KD 5D 4D 9C 3C 2C')).toBe(bidCode(2, 0)); expect(open('4S 3S 8S KH 9H 4H 7D 5D 2D QC KC 9C 2C')).toBe(0);
  });
  it('la risposta a 1 a cuori segue la tabella', () => {
    const resp = (h: string): number => { const s = bridge.start(4, {}, 1) as Bridge; s.at = 0; s.bids = [{ p: 2, b: bidCode(1, 2) }, { p: 3, b: 0 }]; s.hands[0] = C(h); return bidBot(s, 0); };
    expect(resp('9S 8S 4S 10H 9H 4H 7D 5D 2D QC 8C 9C 2C')).toBe(0); expect(resp('9S 8S 4S KH 9H 4H 7D 5D 2D QC KC 9C 2C')).toBe(bidCode(2, 2)); expect(resp('AS 8S 4S KH 9H 4H 7D 5D 2D QC JC 9C QS')).toBe(bidCode(3, 2)); expect(resp('AS 8S 4S KH 9H 4H AD 5D 2D QC 6C 9C 2C')).toBe(bidCode(4, 2));
    const s = bridge.start(4, {}, 1) as Bridge; s.bids = [{ p: 2, b: bidCode(1, 2) }]; expect(explain(s, 2)).toBe('almeno 12 punti e 5 carte di cuori');
  });
});
