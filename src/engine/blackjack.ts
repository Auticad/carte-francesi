/** Blackjack: sei mazzi, il mazziere sta su ogni 17, il blackjack paga 3 a 2. */
import { deck, nms, rank, shuffle } from './cards';
import { NAMES, base, fail, log, who, type Action, type Base, type Game } from './types';

export interface BJHand { c: number[]; bet: number; dbl: boolean; done: boolean; split: boolean }
export interface BJ extends Base { chips: number[]; hands: BJHand[][]; dealer: number[]; shoe: number[]; used: number[]; at: number; h: number; phase: 'punta' | 'gioca'; hand: number }
/** Punteggio della mano; soft = un asso conta 11 */
export function total(cs: number[]): { v: number; soft: boolean } { let v = 0, a = 0; for (const c of cs) { const r = Math.min(rank(c), 10); v += r; if (r === 1) a++; } const soft = a > 0 && v + 10 <= 21; return { v: soft ? v + 10 : v, soft }; }
const isBJ = (h: BJHand): boolean => h.c.length === 2 && !h.split && total(h.c).v === 21;
const open = (s: BJ): void => { if (s.shoe.length < 60 + s.n * 6) { s.shoe = shuffle([...s.shoe, ...s.used, ...s.dealer, ...s.hands.flat().flatMap((h) => h.c)], s); s.used = []; log(s, 'Il mazziere rimescola i mazzi.'); } else s.used.push(...s.dealer, ...s.hands.flat().flatMap((h) => h.c)); s.dealer = []; s.hands = s.chips.map(() => []); s.phase = 'punta'; s.at = 0; s.h = 0; s.over = null; s.hand++; };
/** Strategia di base per sei mazzi, mazziere fermo sul 17 morbido */
export function basic(h: BJHand, up: number, canDbl: boolean, canSplit: boolean): string {
  const { v, soft } = total(h.c), d = Math.min(rank(up), 10) === 1 ? 11 : Math.min(rank(up), 10), D = (f: string): string => (canDbl ? 'double' : f), r = Math.min(rank(h.c[0]), 10);
  if (canSplit) {
    if (r === 1 || r === 8) return 'split';
    if ((r === 2 || r === 3 || r === 7) && d <= 7) return 'split';
    if (r === 6 && d <= 6) return 'split'; if (r === 9 && d <= 9 && d !== 7) return 'split'; if (r === 4 && (d === 5 || d === 6)) return 'split';
  }
  if (soft) {
    if (v >= 19) return 'stand';
    if (v === 18) return d >= 3 && d <= 6 ? D('stand') : d <= 8 ? 'stand' : 'hit';
    if (v === 17 && d >= 3 && d <= 6) return D('hit'); if ((v === 15 || v === 16) && d >= 4 && d <= 6) return D('hit'); if ((v === 13 || v === 14) && (d === 5 || d === 6)) return D('hit');
    return 'hit';
  }
  if (v >= 17) return 'stand'; if (v >= 13) return d <= 6 ? 'stand' : 'hit'; if (v === 12) return d >= 4 && d <= 6 ? 'stand' : 'hit';
  if (v === 11) return d <= 10 ? D('hit') : 'hit'; if (v === 10) return d <= 9 ? D('hit') : 'hit'; if (v === 9) return d >= 3 && d <= 6 ? D('hit') : 'hit';
  return 'hit';
}
const can = (s: BJ, p: number): { dbl: boolean; split: boolean } => { const h = s.hands[p][s.h]; const two = !!h && h.c.length === 2 && s.chips[p] >= h.bet; return { dbl: two, split: two && s.hands[p].length < 4 && Math.min(rank(h.c[0]), 10) === Math.min(rank(h.c[1]), 10) }; };
function settle(s: BJ): void {
  const live = s.hands.flat().some((h) => total(h.c).v <= 21 && !isBJ(h)); if (live) while (total(s.dealer).v < 17) s.dealer.push(s.shoe.pop()!);
  const d = total(s.dealer).v, dBJ = s.dealer.length === 2 && d === 21, rows = [`Mazziere: ${nms(s.dealer)}, ${d > 21 ? 'sballa con ' + d : dBJ ? 'blackjack' : d}`]; let mine = 0;
  s.hands.forEach((hs, p) => hs.forEach((h) => {
    const v = total(h.c).v, bj = isBJ(h), back = v > 21 ? 0 : bj ? (dBJ ? h.bet : Math.floor(h.bet * 2.5)) : dBJ ? 0 : d > 21 || v > d ? 2 * h.bet : v === d ? h.bet : 0;
    s.chips[p] += back; if (p === 0) mine += back - h.bet;
    rows.push(`${NAMES[p]}: ${bj ? 'blackjack' : v > 21 ? `sballa con ${v}` : v}, ${back > h.bet ? `+${back - h.bet}` : back === h.bet ? 'pari' : `−${h.bet}`}`);
  }));
  s.scores = s.chips.slice(); const broke = s.chips[0] < 10, rich = s.chips[0] >= 2 * s.opt.gettoni;
  s.over = { title: broke ? 'Hai finito i gettoni' : rich ? 'Hai raddoppiato i gettoni: banco battuto' : mine > 0 ? `Vinci ${mine} gettoni` : mine < 0 ? `Perdi ${-mine} gettoni` : 'Pari', rows, match: broke || rich, win: rich }; log(s, s.over.title + '.');
}
export const blackjack: Game<BJ> = {
  start(n, opt, seed) { const s = { ...base(n - 1, opt, seed), chips: Array(n - 1).fill(opt.gettoni), hands: Array.from({ length: n - 1 }, () => []), dealer: [], used: [], shoe: [], hand: 0 } as unknown as BJ; s.shoe = shuffle(deck(6), s); open(s); return s; },
  turn: (s) => (s.over ? -1 : s.at),
  play(s, a) {
    if (a.t === 'next') { if (!s.over || s.over.match) fail('La mano non è finita.'); return open(s); }
    if (s.over) fail('La mano è finita.');
    const p = s.at, go = (): void => { while (s.at < s.n) { while (s.h < s.hands[s.at].length && s.hands[s.at][s.h].done) s.h++; if (s.h < s.hands[s.at].length) return; s.at++; s.h = 0; } settle(s); };
    if (s.phase === 'punta') {
      const x = Math.floor(a.n ?? 0); if (a.t !== 'bet' || x < 10 || x > s.chips[0]) fail('Punta almeno 10 gettoni.');
      s.chips.forEach((c, i) => { const b = i ? Math.min(c, 20 + 10 * (i % 3)) : x; if (i && c < 10) { s.chips[i] = s.opt.gettoni; } s.chips[i] -= i ? Math.max(10, b) : b; s.hands[i] = [{ c: [], bet: i ? Math.max(10, b) : b, dbl: false, done: false, split: false }]; });
      for (let k = 0; k < 2; k++) { s.hands.forEach((h) => h[0].c.push(s.shoe.pop()!)); s.dealer.push(s.shoe.pop()!); }
      s.hands.forEach((h) => { if (total(h[0].c).v === 21) h[0].done = true; }); s.phase = 'gioca'; s.at = 0; s.h = 0; log(s, `Punti ${x}.`);
      const up = rank(s.dealer[0]); if ((up === 1 || up >= 10) && total(s.dealer).v === 21) return settle(s); return go();
    }
    const h = s.hands[p][s.h], c = can(s, p);
    if (a.t === 'hit') { h.c.push(s.shoe.pop()!); if (total(h.c).v >= 21) h.done = true; log(s, `${who(p, 'chiedi', 'chiede')} carta: ${total(h.c).v}.`); }
    else if (a.t === 'stand') { h.done = true; log(s, `${who(p, 'stai', 'sta')} a ${total(h.c).v}.`); }
    else if (a.t === 'double') { if (!c.dbl) fail('Puoi raddoppiare solo con due carte e gettoni sufficienti.'); s.chips[p] -= h.bet; h.bet *= 2; h.dbl = true; h.c.push(s.shoe.pop()!); h.done = true; log(s, `${who(p, 'raddoppi', 'raddoppia')}: ${total(h.c).v}.`); }
    else if (a.t === 'split') {
      if (!c.split) fail('Puoi dividere solo due carte dello stesso valore.'); s.chips[p] -= h.bet; const x = h.c.pop()!, ace = rank(x) === 1, o: BJHand = { c: [x, s.shoe.pop()!], bet: h.bet, dbl: false, done: false, split: true };
      h.split = true; h.c.push(s.shoe.pop()!); s.hands[p].splice(s.h + 1, 0, o); for (const y of [h, o]) if (ace || total(y.c).v === 21) y.done = true; log(s, `${who(p, 'dividi', 'divide')}.`);
    } else fail('Mossa non prevista.');
    go();
  },
  bot(s, p): Action { if (s.phase === 'punta') return { t: 'bet', n: Math.min(s.chips[0], 20) }; const c = can(s, p); return { t: basic(s.hands[p][s.h], s.dealer[0], c.dbl, c.split) }; },
  say: (_s, a) => ({ bet: `Punta ${a.n}: poco rispetto ai gettoni che hai.`, hit: 'Chiedi carta.', stand: 'Stai.', double: 'Raddoppia.', split: 'Dividi.' })[a.t] + (a.t === 'bet' ? '' : ' È la strategia di base.'),
  view(s) {
    const me = s.at === 0 && !s.over, bet = s.phase === 'punta', c = me && !bet ? can(s, 0) : { dbl: false, split: false }, mine = s.hands[0] ?? [], d = s.over ? s.dealer : s.dealer.length ? [s.dealer[0], -1] : [], t = (h: BJHand): string => (isBJ(h) ? 'blackjack' : String(total(h.c).v));
    const act = mine[s.at === 0 ? s.h : mine.length - 1];
    return {
      seats: s.chips.map((x, i) => ({ name: NAMES[i], count: 0, cards: s.hands[i].flatMap((h) => h.c), info: `${x} gettoni${s.hands[i].length ? `, ${s.hands[i].map(t).join(' e ')}` : ''}`, active: s.at === i && !s.over && !bet })).slice(1),
      zones: [{ label: s.over ? `Mazziere: ${total(s.dealer).v}` : 'Mazziere', cards: d, kind: 'riga' }],
      groups: mine.length > 1 ? mine.map((h, i) => ({ cards: h.c, note: `${t(h)}, puntata ${h.bet}`, mine: me && i === s.h })) : undefined,
      hand: act?.c ?? [], pick: [], handInfo: `${s.chips[0]} gettoni${act ? `; puntata ${act.bet}; punteggio ${t(act)}` : ''}`,
      prompt: s.over ? '' : bet ? 'Quanto punti?' : me ? (mine.length > 1 ? `Mano ${s.h + 1} di ${mine.length}: carta o stai?` : 'Carta o stai?') : `Tocca a ${NAMES[s.at]}`,
      buttons: !me ? [] : bet ? [10, 25, 50, 100].filter((x, i) => x <= s.chips[0] || i === 0).map((x) => ({ label: String(x), a: { t: 'bet', n: x }, main: x === 25 })) : [{ label: 'Dividi', a: { t: 'split' }, off: !c.split }, { label: 'Raddoppia', a: { t: 'double' }, off: !c.dbl }, { label: 'Carta', a: { t: 'hit' } }, { label: 'Stai', a: { t: 'stand' }, main: true }], score: `obiettivo ${2 * s.opt.gettoni} gettoni`
    };
  },
  cards: (s) => [...s.hands.flat().flatMap((h) => h.c), ...s.dealer, ...s.shoe, ...s.used]
};
