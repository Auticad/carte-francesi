/** Gin Rummy: due giocatori, dieci carte, si bussa con al massimo 10 punti scoperti. */
import { bySuit, deck, nm, nms, rank, shuffle, take } from './cards';
import { affinity, arrange, bestMelds, type Meld, type MeldRules } from './melds';
import { NAMES, base, fail, log, who, type Base, type Game } from './types';

const R: MeldRules = { wild: () => false, distinct: true, maxSet: 4, aceAce: false };
const v = (c: number): number => Math.min(rank(c), 10), tot = (cs: number[]): number => cs.reduce((t, c) => t + v(c), 0);
// nel Gin l'asso e' solo basso
const low = (m: Meld): boolean => !(m.kind === 'scala' && m.at.includes(14));
export function dead(hand: number[]): { melds: Meld[]; rest: number[]; pts: number } {
  const { melds } = bestMelds(hand, R, (m) => (low(m) ? tot(m.cards) : 0), false, 3000, 60), rest = hand.filter((c) => !melds.some((m) => m.cards.includes(c)));
  return { melds, rest, pts: tot(rest) };
}
export interface Gin extends Base { hands: number[][]; stock: number[]; pile: number[]; at: number; phase: 'pesca' | 'scarta'; taken: number; first: number; show: Meld[] | null }
const deal = (s: Gin): void => { const d = shuffle(deck(), s); s.hands = [d.splice(0, 10), d.splice(0, 10)]; s.pile = [d.pop()!]; s.stock = d; s.first = 1 - s.first; s.at = s.first; s.phase = 'pesca'; s.taken = -1; s.over = null; s.show = null; };
/** scarto migliore: quello che lascia meno punti scoperti */
function drop(h: number[], no: number): { c: number; pts: number } {
  let best = { c: -1, pts: 999, k: 999 };
  for (const c of h) { if (c === no) continue; const o = h.filter((x) => x !== c), pts = dead(o).pts, k = pts - 0.6 * o.reduce((t, x) => t + affinity(x, o, R), 0) / 3; if (k < best.k) best = { c, pts, k }; }
  return best;
}
export const gin: Game<Gin> = {
  start(n, opt, seed) { const s = { ...base(2, opt, seed), first: 1 } as unknown as Gin; void n; deal(s); return s; },
  turn: (s) => (s.over ? -1 : s.at),
  play(s, a) {
    if (a.t === 'next') { if (!s.over || s.over.match) fail('La mano non è finita.'); return deal(s); }
    if (s.over) fail('La mano è finita.');
    const p = s.at, h = s.hands[p], c = a.c?.[0] ?? -1;
    if (s.phase === 'pesca') {
      if (a.t === 'stock') { h.push(s.stock.pop()!); s.taken = -1; log(s, `${who(p, 'peschi', 'pesca')} dal mazzo.`); }
      else if (a.t === 'pile') { s.taken = s.pile.pop()!; h.push(s.taken); log(s, `${who(p, 'prendi', 'prende')} ${nm(s.taken)}.`); } else fail('Prima pesca una carta.');
      s.phase = 'scarta'; return;
    }
    if (a.t !== 'discard' && a.t !== 'knock') fail('Ora scarta una carta.');
    if ((a.c ?? []).length !== 1) fail('Scegli una sola carta da scartare.');
    if (c === s.taken) fail('Non puoi scartare la carta appena presa.');
    if (a.t === 'knock' && dead(h.filter((x) => x !== c)).pts > 10) fail('Per bussare devi avere al massimo 10 punti scoperti.');
    take(h, [c]); s.pile.push(c);
    if (a.t === 'discard') {
      log(s, `${who(p, 'scarti', 'scarta')} ${nm(c)}.`); s.at = 1 - p; s.phase = 'pesca'; s.taken = -1;
      if (s.stock.length <= 2) s.over = { title: 'Mazzo finito: mano nulla', rows: ['Nessuno segna punti.'], match: false, win: false };
      return;
    }
    const q = 1 - p, D = dead(h), E = dead(s.hands[q]), melds = D.melds.slice(); let rest = E.rest.slice();
    if (D.pts > 0) for (let go = true; go;) { go = false; for (const x of rest) { const i = melds.findIndex((m) => { const k = arrange([...m.cards, x], R); return k && low(k); }); if (i >= 0) { melds[i] = arrange([...melds[i].cards, x], R)!; rest = rest.filter((y) => y !== x); go = true; break; } } }
    const o = tot(rest), isGin = D.pts === 0, under = !isGin && o <= D.pts, w = under ? q : p, pts = isGin ? o + 25 : under ? D.pts - o + 25 : o - D.pts;
    s.scores[w] += pts; const match = s.scores[w] >= s.opt.punti;
    s.show = D.melds;
    s.over = { title: isGin ? `Gin! ${who(p, 'segni', 'segna')} ${pts} punti` : under ? `${who(p, 'bussi', 'bussa')} con ${D.pts}, ma ${q ? NAMES[q] + ' ha' : 'tu hai'} ${o}: ${pts} punti ${q ? 'a ' + NAMES[q] : 'a te'}` : `${who(p, 'bussi', 'bussa')} con ${D.pts} e ${p ? 'segna' : 'segni'} ${pts} punti`, rows: s.scores.map((x, i) => `${NAMES[i]}: totale ${x}`), match, win: match && w === 0 };
    log(s, s.over.title + '.');
  },
  bot(s, p) {
    const h = s.hands[p];
    if (s.phase === 'pesca') { const top = s.pile[s.pile.length - 1], now = dead(h), t = drop([...h, top], top); return { t: t.pts < now.pts - 4 || dead([...h, top]).melds.flatMap((m) => m.cards).includes(top) ? 'pile' : 'stock' }; }
    const d = drop(h, s.taken), early = s.stock.length > 18;
    return { t: d.pts === 0 || (d.pts <= 10 && (early || d.pts <= 5)) ? 'knock' : 'discard', c: [d.c] };
  },
  say: (s, a) => (a.t === 'stock' ? 'Pesca dal mazzo.' : a.t === 'pile' ? `Prendi ${nm(s.pile[s.pile.length - 1])}.` : a.t === 'knock' ? `Bussa scartando ${nm(a.c![0])}.` : `Scarta ${nm(a.c![0])}.`),
  view(s, sel) {
    const me = s.at === 0 && !s.over, draw = me && s.phase === 'pesca', act = me && s.phase === 'scarta', D = dead(s.hands[0]), can = act && sel.length === 1 && sel[0] !== s.taken && dead(s.hands[0].filter((c) => c !== sel[0])).pts <= 10;
    return {
      seats: [{ name: NAMES[1], count: s.hands[1].length, info: `${s.scores[1]} punti`, active: s.at === 1 && !s.over, cards: s.over ? s.hands[1].slice().sort(bySuit) : undefined }],
      zones: [{ label: 'Mazzo', cards: [-1], count: s.stock.length, kind: 'pila', a: draw ? { t: 'stock' } : undefined, hot: draw }, { label: 'Scarti', cards: s.pile.slice(-1), count: s.pile.length, kind: 'pila', a: draw && s.pile.length ? { t: 'pile' } : undefined, hot: draw }],
      groups: s.show ? s.show.map((m) => ({ cards: m.cards })) : undefined,
      hand: s.hands[0], handInfo: `scoperti ${D.pts}${D.melds.length ? `; combinazioni ${D.melds.map((m) => nms(m.cards)).join(', ')}` : ''}`,
      prompt: s.over ? '' : !me ? 'Tocca ad Ada' : draw ? 'Pesca dal mazzo o prendi lo scarto' : 'Scarta una carta, oppure bussa',
      buttons: act ? [{ label: 'Bussa', a: { t: 'knock', c: sel }, off: !can }, { label: 'Scarta', a: { t: 'discard', c: sel }, off: sel.length !== 1 || sel[0] === s.taken, main: true }] : [], score: `${s.scores[0]} – ${s.scores[1]}, si va a ${s.opt.punti}`
    };
  },
  cards: (s) => [...s.hands.flat(), ...s.stock, ...s.pile]
};
