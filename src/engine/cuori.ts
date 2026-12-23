/** Cuori: quattro giocatori, ognuno per se'. Meno punti si prendono, meglio e'. */
import { CUORI, FIORI, PICCHE, bySuitHi, card, deck, hi, nm, nms, rank, shuffle, suit, take } from './cards';
import { follow, guess, playout, winning, type Played, type Policy } from './prese';
import { NAMES, base, fail, log, who, type Base, type Game } from './types';

const DAMA = card(PICCHE, 12), DUE = card(FIORI, 2);
export const pen = (c: number): number => (suit(c) === CUORI ? 1 : c === DAMA ? 13 : 0);
export interface Cuori extends Base { hands: number[][]; trick: Played[]; prev: Played[]; won: number[][]; at: number; phase: 'scambio' | 'gioco'; given: (number[] | null)[]; hand: number; broken: boolean; voids: boolean[][] }
const DIR = ['a sinistra', 'a destra', 'di fronte', ''], STEP = [1, 3, 2, 0];
const deal = (s: Cuori): void => {
  const d = shuffle(deck(), s); s.hands = [0, 1, 2, 3].map(() => d.splice(0, 13).sort(bySuitHi)); s.trick = []; s.prev = []; s.won = [[], [], [], []]; s.given = [null, null, null, null]; s.broken = false; s.over = null; s.voids = [0, 1, 2, 3].map(() => [false, false, false, false]); s.hand++;
  s.phase = STEP[(s.hand - 1) % 4] ? 'scambio' : 'gioco'; s.at = s.phase === 'gioco' ? s.hands.findIndex((h) => h.includes(DUE)) : 0;
};
export function legalCuori(s: Cuori, p: number): number[] {
  const h = s.hands[p], first = s.won.every((w) => !w.length);
  if (!s.trick.length) { if (first && h.includes(DUE)) return [DUE]; const no = h.filter((c) => suit(c) !== CUORI); return s.broken || !no.length ? h : no; }
  const f = follow(h, suit(s.trick[0].c)); if (first && suit(f[0]) !== suit(s.trick[0].c)) { const safe = f.filter((c) => !pen(c)); if (safe.length) return safe; } return f;
}
const pol: Policy = (hands, t, p) => {
  const h = hands[p];
  if (!t.length) { const l = h.filter((c) => suit(c) !== CUORI && c !== DAMA), x = l.length ? l : h; return x.reduce((a, b) => (hi(b) < hi(a) ? b : a)); }
  const f = follow(h, suit(t[0].c)), top = hi(t[winning(t, -1)].c);
  if (suit(f[0]) !== suit(t[0].c)) return f.includes(DAMA) ? DAMA : f.reduce((a, b) => (hi(b) + (suit(b) === CUORI ? 3 : 0) > hi(a) + (suit(a) === CUORI ? 3 : 0) ? b : a));
  const und = f.filter((c) => hi(c) < top); if (und.includes(DAMA)) return DAMA;
  if (und.length) return und.reduce((a, b) => (hi(b) > hi(a) ? b : a));
  const no = f.filter((c) => c !== DAMA), x = no.length ? no : f; return t.length === 3 && !t.some((y) => pen(y.c)) ? x.reduce((a, b) => (hi(b) > hi(a) ? b : a)) : x.reduce((a, b) => (hi(b) < hi(a) ? b : a));
};
export const cuori: Game<Cuori> = {
  start(_n, opt, seed) { const s = { ...base(4, opt, seed), hand: 0 } as unknown as Cuori; deal(s); return s; },
  turn: (s) => (s.over ? -1 : s.phase === 'scambio' ? s.given.findIndex((g) => !g) : s.at),
  play(s, a) {
    if (a.t === 'next') { if (!s.over || s.over.match) fail('La mano non è finita.'); return deal(s); }
    if (s.over) fail('La mano è finita.');
    const cs = a.c ?? [];
    if (s.phase === 'scambio') {
      const p = s.given.findIndex((g) => !g); if (a.t !== 'give' || cs.length !== 3 || new Set(cs).size !== 3 || cs.some((c) => !s.hands[p].includes(c))) fail('Scegli tre carte da passare.');
      s.given[p] = cs.slice(); if (s.given.some((g) => !g)) return;
      const k = STEP[(s.hand - 1) % 4]; s.given.forEach((g, q) => take(s.hands[q], g!)); s.given.forEach((g, q) => s.hands[(q + k) % 4].push(...g!)); s.hands.forEach((h) => h.sort(bySuitHi));
      const from = (4 - k) % 4; log(s, `Ricevi ${nms(s.given[from]!)} da ${NAMES[from]}.`); s.phase = 'gioco'; s.at = s.hands.findIndex((h) => h.includes(DUE)); return;
    }
    const p = s.at, c = cs[0], ok = legalCuori(s, p); if (a.t !== 'play' || cs.length !== 1) fail('Gioca una carta.');
    if (!ok.includes(c)) fail(!s.trick.length ? (ok[0] === DUE ? 'La prima presa si apre con il 2♣.' : 'I cuori non sono ancora stati aperti.') : 'Devi rispondere al seme.');
    if (s.trick.length && suit(c) !== suit(s.trick[0].c)) s.voids[p][suit(s.trick[0].c)] = true;
    take(s.hands[p], [c]); s.trick.push({ p, c }); if (suit(c) === CUORI) s.broken = true;
    if (s.trick.length < 4) { s.at = (p + 1) % 4; return; }
    const w = s.trick[winning(s.trick, -1)].p, v = s.trick.reduce((t, x) => t + pen(x.c), 0); s.won[w].push(...s.trick.map((x) => x.c)); s.prev = s.trick; s.trick = []; s.at = w; log(s, `${who(w, 'prendi', 'prende')}${v ? ` ${v} punt${v === 1 ? 'o' : 'i'}` : ''}.`);
    if (s.hands[w].length) return;
    let add = s.won.map((x) => x.reduce((t, y) => t + pen(y), 0)); const moon = add.indexOf(26); if (moon >= 0) add = add.map((_, i) => (i === moon ? 0 : 26));
    s.scores = s.scores.map((x, i) => x + add[i]); const match = Math.max(...s.scores) >= s.opt.punti, min = Math.min(...s.scores);
    s.over = { title: moon >= 0 ? `Cappotto: ${who(moon, 'prendi', 'prende')} tutti i punti` : 'Mano finita', rows: s.scores.map((x, i) => `${NAMES[i]}: +${add[i]}, totale ${x}`), match, win: match && s.scores[0] === min }; log(s, s.over.title + '.');
  },
  bot(s, p) {
    const h = s.hands[p];
    if (s.phase === 'scambio') {
      const n = (x: number): number => h.filter((c) => suit(c) === x).length, sp = n(PICCHE), bad = (c: number): number => (c === DAMA ? (sp >= 5 ? 0 : 40) : suit(c) === PICCHE ? (rank(c) === 1 || rank(c) === 13 ? (sp >= 5 ? 0 : 30) : -10) : hi(c) + (suit(c) === CUORI ? 4 : 0) + (n(suit(c)) <= 3 ? 6 : 0));
      return { t: 'give', c: h.slice().sort((a, b) => bad(b) - bad(a)).slice(0, 3) };
    }
    const ok = legalCuori(s, p); if (ok.length === 1) return { t: 'play', c: ok };
    const seen = new Set([...h, ...s.won.flat(), ...s.trick.map((x) => x.c)]), un = deck().filter((c) => !seen.has(c)), r = { seed: (s.seed ^ (p * 77 + un.length * 1009)) | 0 }, N = 26, tot = ok.map(() => 0);
    const others = [1, 2, 3].map((k) => (p + k) % 4), need = others.map((q) => ({ p: q, k: s.hands[q].length, not: s.voids[q] })), had = s.won.map((w) => w.reduce((t, c) => t + pen(c), 0));
    for (let i = 0; i < N; i++) {
      const g = guess(un, need, r);
      ok.forEach((c, j) => {
        const H: number[][] = [[], [], [], []]; H[p] = h.slice(); others.forEach((q, k) => { H[q] = g[k].slice(); }); const got = had.slice();
        playout(H, s.trick.slice(), p, c, -1, pol, (w, t) => { for (const x of t) got[w] += pen(x.c); });
        tot[j] += got[p] === 26 ? -26 : got.some((x, q) => q !== p && x === 26) ? 26 : got[p];
      });
    }
    return { t: 'play', c: [ok[tot.indexOf(Math.min(...tot))]] };
  },
  say: (s, a) => (a.t === 'give' ? `Passa ${nms(a.c!)} ${DIR[(s.hand - 1) % 4]}.` : `Gioca ${nm(a.c![0])}: nelle mani simulate è la carta che ti costa meno.`),
  view(s, sel) {
    const sw = s.phase === 'scambio', me = !s.over && (sw ? !s.given[0] : s.at === 0), show = s.trick.length ? s.trick : s.prev, pts = (i: number): number => s.won[i].reduce((t, c) => t + pen(c), 0);
    return {
      seats: s.hands.map((h, i) => ({ name: NAMES[i], count: h.length, info: `${s.scores[i]} punti`, tag: pts(i) ? `+${pts(i)}` : '', active: !s.over && !sw && s.at === i })).slice(1),
      zones: sw ? [] : show.map((x) => ({ label: NAMES[x.p], cards: [x.c], kind: 'pila' as const, hot: !s.trick.length && show[winning(show, -1)].p === x.p, note: !s.trick.length && show[winning(show, -1)].p === x.p ? 'presa' : undefined })),
      hand: s.hands[0], pick: me ? (sw ? s.hands[0] : legalCuori(s, 0)) : [], tap: !sw, max: sw ? 3 : 1, handInfo: `${s.scores[0]} punti${pts(0) ? `, +${pts(0)} in questa mano` : ''}`,
      prompt: s.over ? '' : sw ? `Scegli tre carte da passare ${DIR[(s.hand - 1) % 4]}` : me ? (s.trick.length ? 'Tocca una carta per giocarla' : 'Apri la presa') : `Tocca a ${NAMES[s.at]}`,
      buttons: me && sw ? [{ label: 'Passa le carte', a: { t: 'give', c: sel }, off: sel.length !== 3, main: true }] : [], score: `fine a ${s.opt.punti}`
    };
  },
  cards: (s) => [...s.hands.flat(), ...s.won.flat(), ...s.trick.map((x) => x.c)]
};
