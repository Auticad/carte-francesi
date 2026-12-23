/** Bridge in formula Chicago: quattro smazzate, licita naturale con quinta nobile, gioco della carta con il morto. */
import { bySuitHi, deck, hi, nm, shuffle, suit, take } from './cards';
import { follow, guess, playout, winning, type Played, type Policy } from './prese';
import { NAMES, base, fail, log, type Base, type Btn, type Game } from './types';

/** dichiarazioni: 0 passo, 1 contro, 2 surcontro, 10 + 5 * (livello - 1) + denominazione (0 fiori, 1 quadri, 2 cuori, 3 picche, 4 senza) */
export const bidCode = (lev: number, den: number): number => 10 + 5 * (lev - 1) + den;
const lev = (b: number): number => Math.floor((b - 10) / 5) + 1, den = (b: number): number => (b - 10) % 5;
export const DS = [3, 2, 1, 0, -1], DL = ['♣', '♦', '♥', '♠', 'SA'], DN = ['fiori', 'quadri', 'cuori', 'picche', ''];
export const bidName = (b: number): string => (b === 0 ? 'passo' : b === 1 ? 'contro' : b === 2 ? 'surcontro' : lev(b) + DL[den(b)]);
export interface Bridge extends Base { hands: number[][]; start: number[][]; dealer: number; bids: { p: number; b: number }[]; phase: 'licita' | 'gioco'; at: number; contract: number; dbl: number; declarer: number; trick: Played[]; prev: Played[]; done: number[]; tricks: number[]; hand: number; voids: boolean[][] }
const vul = (s: Bridge, side: number): boolean => s.hand === 4 || ((s.hand === 2 || s.hand === 3) && s.dealer % 2 === side);
/** Punti del contratto per la coppia che gioca (negativi se cade). */
export function bridgeScore(level: number, d: number, dbl: number, v: boolean, made: number): number {
  const need = level + 6, x = dbl === 2 ? 4 : dbl === 1 ? 2 : 1;
  if (made < need) {
    const u = need - made; if (!dbl) return -u * (v ? 100 : 50);
    let t = 0; for (let i = 1; i <= u; i++) t += v ? (i === 1 ? 200 : 300) : i === 1 ? 100 : i <= 3 ? 200 : 300; return -t * (dbl === 2 ? 2 : 1);
  }
  const per = d <= 1 ? 20 : 30, tr = (per * level + (d === 4 ? 10 : 0)) * x, over = made - need;
  let t = tr + (tr >= 100 ? (v ? 500 : 300) : 50); if (level === 6) t += v ? 750 : 500; if (level === 7) t += v ? 1500 : 1000;
  return t + (dbl ? over * (v ? 200 : 100) * dbl + 50 * dbl : over * per);
}
const deal = (s: Bridge): void => {
  const d = shuffle(deck(), s); s.hands = [0, 1, 2, 3].map(() => d.splice(0, 13).sort(bySuitHi)); s.start = s.hands.map((h) => h.slice()); s.dealer = s.hand++ % 4; s.bids = []; s.phase = 'licita'; s.at = s.dealer; s.contract = 0; s.dbl = 0; s.declarer = -1; s.trick = []; s.prev = []; s.done = []; s.tricks = [0, 0]; s.over = null; s.voids = [0, 1, 2, 3].map(() => [false, false, false, false]); log(s, `Smazzata ${s.hand}: ${s.dealer ? `${NAMES[s.dealer]} dichiara per ${s.dealer % 2 ? 'prima' : 'primo'}` : 'dichiari tu per primo'}.`);
};
const top = (s: Bridge): number => s.bids.reduce((t, x) => (x.b >= 10 ? x.b : t), 0);
const state = (s: Bridge): { last: { p: number; b: number } | undefined; dbl: number } => { let l: { p: number; b: number } | undefined, d = 0; for (const x of s.bids) { if (x.b >= 10) { l = x; d = 0; } else if (x.b) d = x.b; } return { last: l, dbl: d }; };
export const canBid = (s: Bridge, b: number): boolean => { if (b === 0) return true; const { last, dbl } = state(s); if (b >= 10) return b > top(s) && b <= bidCode(7, 4); if (!last) return false; const foe = last.p % 2 !== s.at % 2; return b === 1 ? foe && dbl === 0 : !foe && dbl === 1; };

export const hcp = (h: number[]): number => h.reduce((t, c) => t + Math.max(0, hi(c) - 10), 0);
/** Cio' che una coppia ha promesso con le dichiarazioni: punti minimi e lunghezze per denominazione. */
function promise(s: Bridge, p: number): { min: number; len: number[]; n: number } {
  let min = 0, n = 0; const len = [0, 0, 0, 0]; let first = true; const mate = (p + 2) % 4; let mateBid = -1, contract = 0;
  for (const x of s.bids) {
    if (x.p === mate && x.b >= 10) mateBid = x.b;
    if (x.p === p && x.b >= 10) {
      const L = lev(x.b), d = den(x.b); n++;
      if (first && mateBid < 0 && !contract) min = d === 4 ? (L === 1 ? 15 : 20) : L === 1 ? 12 : L === 2 ? (d === 0 ? 20 : 6) : 5;
      else if (first && mateBid < 0) min = d === 4 ? 15 : L === 1 ? 8 : L === 2 ? 11 : 6;
      else if (mateBid >= 0) { const jump = x.b - contract >= 6; min = Math.max(min, first ? (d === 4 ? (L === 1 ? 6 : L === 2 ? 10 : 12) : mateBid % 5 === x.b % 5 ? (L === 2 ? 6 : L === 3 ? 10 : 8) : L === 1 ? 6 : 10) : min + (jump ? 3 : 0)); }
      if (d < 4) len[d] = Math.max(len[d] ? len[d] + 1 : 0, mateBid >= 0 && den(mateBid) === d ? 3 : first && mateBid < 0 ? (L === 1 ? (d >= 2 || contract ? 5 : 3) : d === 0 && L === 2 && !contract ? 0 : L === 2 && !contract ? 6 : L >= 3 ? 7 : 5) : 4);
      first = false;
    }
    if (x.b >= 10) contract = x.b;
  }
  return { min, len, n };
}
/** Spiega in parole l'ultima dichiarazione del posto p, per chi sta imparando. */
export function explain(s: Bridge, p: number): string {
  const x = [...s.bids].reverse().find((y) => y.p === p); if (!x) return ''; const b = x.b;
  if (b === 0) return s.bids.some((y) => y.p === p && y.b >= 10) ? 'non ha altro da aggiungere' : 'non ha abbastanza per dichiarare';
  if (b === 1) return 'pensa che il contratto avversario cada'; if (b === 2) return 'è sicuro del contratto';
  const first = s.bids.find((y) => y.b >= 10), m = promise(s, p), d = den(b);
  if (first === s.bids.find((y) => y.p === p && y.b >= 10) && m.n === 1) {
    if (b === bidCode(2, 0)) return 'mano fortissima, da 22 punti in su; i fiori non contano';
    if (b === bidCode(1, 4)) return '15–17 punti e mano bilanciata'; if (b === bidCode(2, 4)) return '20–21 punti e mano bilanciata';
    if (lev(b) === 2) return `mano debole, 6–10 punti, con sei carte di ${DN[d]}`; if (lev(b) === 3 && d < 4) return `mano debole, 6–10 punti, con sette carte di ${DN[d]}`;
  }
  return d === 4 ? `almeno ${m.min} punti, senza un seme da proporre` : `almeno ${m.min} punti e ${m.len[d]} carte di ${DN[d]}`;
}
export function bidBot(s: Bridge, p: number): number {
  const h = s.hands[p], P = hcp(h), L = [0, 1, 2, 3].map((d) => h.filter((c) => suit(c) === DS[d]).length), bal = Math.min(...L) >= 2 && L.filter((x) => x === 2).length <= 1, mate = (p + 2) % 4;
  const me = promise(s, p), pa = promise(s, mate), foes = s.bids.some((x) => x.b >= 10 && x.p % 2 !== p % 2), { last, dbl } = state(s), T = top(s), B = (l: number, d: number): number => (canBid(s, bidCode(l, d)) ? bidCode(l, d) : 0), ours = !!last && last.p % 2 === p % 2;
  const cheapest = (d: number): number => { for (let l = 1; l <= 7; l++) if (canBid(s, bidCode(l, d))) return l; return 9; };
  const long = [3, 2, 1, 0].reduce((a, b) => (L[b] > L[a] ? b : a));
  if (!pa.n && !me.n) { // nessuno della coppia ha parlato
    if (!foes) {
      if (P >= 22) return B(2, 0); if (P >= 20 && bal) return B(2, 4); if (P >= 15 && P <= 17 && bal) return B(1, 4);
      if (P >= 12 || (P === 11 && L[long] >= 6)) { if (L[3] >= 5 && L[3] >= L[2]) return B(1, 3); if (L[2] >= 5) return B(1, 2); return B(1, L[1] > L[0] || (L[1] === L[0] && L[1] >= 4) ? 1 : 0); }
      if (P >= 6 && P <= 10) { if (L[long] >= 7) return B(3, long); if (L[long] === 6 && long > 0) return B(2, long); }
      return 0;
    }
    if (L[long] >= 5 && cheapest(long) <= 2 && P >= (cheapest(long) === 1 ? 8 : 11) && P <= 17) return B(cheapest(long), long);
    if (P >= 15 && P <= 18 && bal && T < bidCode(1, 4) && h.some((c) => last && suit(c) === DS[den(last.b)] && hi(c) >= 13)) return B(1, 4);
    return 0;
  }
  // somma della linea e miglior atout noto
  const total = P + pa.min, fits = [0, 1, 2, 3].map((d) => L[d] + pa.len[d]), M = fits[3] >= 8 || fits[2] >= 8 ? (fits[3] >= fits[2] ? 3 : 2) : -1, m = fits[0] >= 8 || fits[1] >= 8 ? (fits[1] >= fits[0] ? 1 : 0) : -1, short = M >= 0 ? L.reduce((t, x) => t + (x === 0 ? 3 : x === 1 ? 2 : 0), 0) : 0, tot = total + (pa.len[M] ? short : 0);
  const forcing = me.n === 0 && pa.n === 1 && s.bids.filter((x) => x.p === mate && x.b >= 10)[0].b === bidCode(2, 0);
  if (me.n + pa.n < 6) {
    // risposta: si cerca prima un nobile quarto al livello uno
    if (me.n === 0 && M < 0 && P >= 6 && T < bidCode(1, 3)) for (const d of [2, 3]) if (L[d] >= 4 && cheapest(d) === 1) return B(1, d);
    if (forcing && P < 8) return B(2, 1) || 0;
    if (me.n === 0 && M < 0 && P >= 11 && L[long] >= 5 && cheapest(long) <= 2 && pa.len[long] < 5) return B(cheapest(long), long);
    if (me.n === 1 && M < 0 && tot < 25 && pa.n && s.bids.find((x) => x.b >= 10 && x.p % 2 === p % 2)!.p === p) { // ridichiarazione dell'apertore
      if (L[long] >= 6 && cheapest(long) <= 2) return B(cheapest(long), long);
      const sec = [0, 1, 2, 3].find((d) => d !== long && L[d] >= 4 && cheapest(d) <= 2 && bidCode(cheapest(d), d) < bidCode(2, long)); if (sec !== undefined && me.len[sec] === 0) return B(cheapest(sec), sec);
      if (bal && cheapest(4) === 1) return B(1, 4);
    }
  }
  let goal = 0;
  const d = M >= 0 ? M : m >= 0 && (tot < 25 || tot >= 33 || !h.length) ? m : 4;
  if (tot >= 37) goal = bidCode(7, d); else if (tot >= 33) goal = bidCode(6, d); else if (tot >= 25) goal = M >= 0 ? bidCode(4, M) : bidCode(3, 4); else if (tot >= 23) goal = M >= 0 ? bidCode(3, M) : bidCode(2, 4); else if (M >= 0 && tot >= 18) goal = bidCode(2, M); else if (m >= 0 && tot >= 18 && P >= 6) goal = bidCode(2, m); else if (P >= 6 && tot >= 18) goal = bidCode(1, 4);
  if (ours && goal && den(T) === den(goal) && T >= goal) return 0;
  if (goal > T && canBid(s, goal)) return goal;
  if (!ours && last && dbl === 0 && tot >= 24 && lev(last.b) >= 3 && P >= 10 && canBid(s, 1)) return 1;
  // non lasciare un contratto in un seme che non piace a nessuno dei due
  if (ours && den(T) < 4 && fits[den(T)] < 6 && last!.p === mate && cheapest(4) <= 2 && P >= 6) return B(cheapest(4), 4);
  return 0;
}
/** Tecnica semplice: prendere al costo minimo, scartare basso, tagliare se serve. */
const policy = (trump: number): Policy => (hands, t, p) => {
  const h = hands[p], lowest = (cs: number[]): number => cs.reduce((a, b) => (hi(b) + (suit(b) === trump ? 20 : 0) < hi(a) + (suit(a) === trump ? 20 : 0) ? b : a));
  if (!t.length) {
    const live = hands.flat(), boss = h.filter((c) => !live.some((x) => suit(x) === suit(c) && hi(x) > hi(c)));
    const tr = trump >= 0 ? h.filter((c) => suit(c) === trump) : []; if (tr.length >= 4 && [1, 3].some((k) => hands[(p + k) % 4].some((c) => suit(c) === trump))) return tr.reduce((a, b) => (hi(b) > hi(a) ? b : a));
    if (boss.length) return boss[0]; const by = [0, 1, 2, 3].map((x) => h.filter((c) => suit(c) === x)).filter((x) => x.length && suit(x[0]) !== trump).sort((a, b) => b.length - a.length); return lowest(by[0] ?? h);
  }
  const f = follow(h, suit(t[0].c)), w = winning(t, trump), mine = t[w].p % 2 === p % 2, beats = f.filter((c) => winning([...t, { p, c }], trump) === t.length);
  if (!beats.length || (mine && (t.length === 3 || hi(t[w].c) >= 12))) return lowest(f);
  return t.length === 1 && suit(f[0]) === suit(t[0].c) && f.length > 1 && hi(beats.reduce((a, b) => (hi(b) > hi(a) ? b : a))) < 13 ? lowest(f) : t.length === 3 ? lowest(beats) : beats.reduce((a, b) => (hi(b) > hi(a) ? b : a));
};
const human = (s: Bridge): boolean => s.declarer >= 0 && s.declarer % 2 === 0;
export const seatBridge = (s: Bridge): number => (s.phase === 'gioco' && s.at % 2 === s.declarer % 2 ? (human(s) ? 0 : s.declarer) : s.at);
const okCards = (s: Bridge): number[] => (s.trick.length ? follow(s.hands[s.at], suit(s.trick[0].c)) : s.hands[s.at]);
export const bridge: Game<Bridge> = {
  start(_n, opt, seed) { const s = { ...base(4, opt, seed), hand: 0 } as unknown as Bridge; deal(s); return s; },
  turn: (s) => (s.over ? -1 : seatBridge(s)),
  play(s, a) {
    if (a.t === 'next') { if (!s.over || s.over.match) fail('La mano non è finita.'); return deal(s); }
    if (s.over) fail('La mano è finita.');
    const p = s.at, finish = (title: string, pts: number, side: number): void => { const v = pts >= 0 ? pts : -pts, w = pts >= 0 ? side : 1 - side; if (v) s.scores = s.scores.map((x, i) => x + (i % 2 === w ? v : 0)); const match = s.hand >= 4; s.over = { title, rows: [`Tu e Bruno: ${s.scores[0]}`, `Ada e Carla: ${s.scores[1]}`], match, win: match && s.scores[0] > s.scores[1] }; log(s, title + '.'); };
    if (s.phase === 'licita') {
      const b = a.n ?? 0; if (a.t !== 'bid' || !canBid(s, b)) fail('Dichiarazione non ammessa.');
      s.bids.push({ p, b }); log(s, `${NAMES[p]}: ${bidName(b)}.`); s.at = (p + 1) % 4;
      const k = s.bids.length; if (k >= 4 && s.bids.slice(-3).every((x) => x.b === 0)) {
        const { last, dbl } = state(s); if (!last) return finish('Quattro passo: nessun punto', 0, 0);
        s.contract = last.b; s.dbl = dbl; s.declarer = s.bids.find((x) => x.b >= 10 && den(x.b) === den(last.b) && x.p % 2 === last.p % 2)!.p; s.phase = 'gioco'; s.at = (s.declarer + 1) % 4;
        log(s, `Contratto ${bidName(last.b)}${dbl ? (dbl === 1 ? ' contrato' : ' surcontrato') : ''}, ${s.declarer ? `gioca ${NAMES[s.declarer]}` : 'giochi tu'}.`);
      }
      return;
    }
    const c = a.c?.[0] ?? -1; if (a.t !== 'play' || !s.hands[p].includes(c)) fail(`Ora si gioca dalla mano di ${p ? NAMES[p] : 'Sud, la tua'}.`); if (!okCards(s).includes(c)) fail('Devi rispondere al seme.');
    if (s.trick.length && suit(c) !== suit(s.trick[0].c)) s.voids[p][suit(s.trick[0].c)] = true;
    take(s.hands[p], [c]); s.trick.push({ p, c }); if (s.trick.length < 4) { s.at = (p + 1) % 4; return; }
    const w = s.trick[winning(s.trick, DS[den(s.contract)])].p; s.tricks[w % 2]++; s.done.push(...s.trick.map((x) => x.c)); s.prev = s.trick; s.trick = []; s.at = w; if (s.hands[w].length) return;
    const side = s.declarer % 2, made = s.tricks[side], L = lev(s.contract), pts = bridgeScore(L, den(s.contract), s.dbl, vul(s, side), made), diff = made - L - 6;
    finish(`${bidName(s.contract)} ${diff < 0 ? `cade di ${-diff}` : diff ? `mantenuto con ${diff} in più` : 'mantenuto'}: ${Math.abs(pts)} punti ${(pts >= 0) === (side === 0) ? 'a voi' : 'agli avversari'}`, pts, side);
  },
  bot(s, p) {
    if (s.phase === 'licita') return { t: 'bid', n: bidBot(s, p) };
    const at = s.at, ok = okCards(s); if (ok.length === 1) return { t: 'play', c: ok };
    const dummy = (s.declarer + 2) % 4, opened = s.done.length + s.trick.length > 0, own = at === dummy ? s.declarer : at, known = [own, ...(opened || own === dummy ? [dummy] : [])], seen = new Set([...known.flatMap((q) => s.hands[q]), ...s.done, ...s.trick.map((x) => x.c)]);
    const un = deck().filter((c) => !seen.has(c)), hid = [0, 1, 2, 3].filter((q) => !known.includes(q)), need = hid.map((q) => ({ p: q, k: s.hands[q].length, not: s.voids[q] })), r = { seed: (s.seed ^ (at * 131 + un.length * 2003)) | 0 }, trump = DS[den(s.contract)], pol = policy(trump), tot = ok.map(() => 0);
    for (let i = 0; i < 24; i++) { const g = guess(un, need, r); ok.forEach((c, j) => { const H = s.hands.map((h, q) => (known.includes(q) ? h.slice() : g[hid.indexOf(q)].slice())); playout(H, s.trick.slice(), at, c, trump, pol, (w) => { if (w % 2 === at % 2) tot[j]++; }); }); }
    const max = Math.max(...tot), best = ok.filter((_, i) => tot[i] >= max - 0.5); return { t: 'play', c: [best.reduce((a, b) => (hi(b) < hi(a) ? b : a))] };
  },
  say: (s, a) => (a.t === 'bid' ? (a.n === 0 ? `Dichiara passo: con ${hcp(s.hands[0])} punti onori non conviene salire.` : `Dichiara ${bidName(a.n!)}. Per il compagno significa: ${explain({ ...s, bids: [...s.bids, { p: 0, b: a.n! }] }, 0)}.`) : `Gioca ${nm(a.c![0])}${s.at === 2 ? ' dalla mano di Bruno' : ''}.`),
  view(s) {
    const bid = s.phase === 'licita', me = !s.over && seatBridge(s) === 0, dummy = bid ? -1 : (s.declarer + 2) % 4, opened = s.done.length + s.trick.length > 0, show = s.trick.length ? s.trick : s.prev, tr = bid ? -1 : DS[den(s.contract)], NS = ['Sud', 'Ovest', 'Nord', 'Est'];
    const lastBid = (i: number): string => { const x = s.bids.filter((y) => y.p === i).map((y) => bidName(y.b)); return x.join(' '); }, cell = (b: number, label: string): Btn => ({ label, a: { t: 'bid', n: b }, off: !me || !canBid(s, b), red: b >= 10 && (den(b) === 1 || den(b) === 2) }), low = Math.max(1, Math.min(5, T(s)));
    return {
      seats: s.hands.map((h, i) => ({ name: `${NAMES[i]}, ${NS[i]}`, count: h.length, info: i === 2 ? 'compagno' : '', tag: bid ? lastBid(i) : i === s.declarer ? 'giocante' : i === dummy ? 'morto' : '', active: !s.over && s.at === i, cards: s.over ? s.start[i] : (i === dummy && opened) || (i === 2 && human(s) && (opened || s.at === 2)) ? h : undefined })).slice(1),
      zones: bid ? [] : show.map((x) => ({ label: NAMES[x.p], cards: [x.c], kind: 'pila' as const, hot: !s.trick.length && show[winning(show, tr)].p === x.p, note: !s.trick.length && show[winning(show, tr)].p === x.p ? 'presa' : undefined })),
      hand: s.over ? s.start[0] : s.hands[0], pick: me && !bid ? okCards(s) : [], tap: true, handInfo: bid ? `${hcp(s.hands[0])} punti onori${lastBid(0) ? `; hai detto ${lastBid(0)}` : ''}` : `Sud${s.declarer === 0 ? ', giocante' : dummy === 0 ? ', morto' : ''}`,
      prompt: s.over ? '' : bid ? (me ? `${s.bids.some((x) => x.p === 2) ? `Bruno ha detto ${bidName([...s.bids].reverse().find((x) => x.p === 2)!.b)}: ${explain(s, 2)}. ` : ''}La tua dichiarazione` : `Dichiara ${NAMES[s.at]}`) : me ? (s.at === 2 ? 'Gioca una carta dalla mano di Bruno' : 'Gioca una carta dalla tua mano') : `Tocca a ${NAMES[s.at]}`,
      buttons: me && bid ? [cell(1, 'Contro'), cell(2, 'Surcontro'), { ...cell(0, 'Passo'), main: true }] : [],
      grid: me && bid ? { cols: 5, cells: [0, 1, 2].flatMap((k) => [0, 1, 2, 3, 4].map((d) => cell(bidCode(low + k, d), low + k + DL[d]))) } : undefined,
      score: bid ? `smazzata ${s.hand} di 4${vul(s, 0) ? ', siete in zona' : ''}` : `${bidName(s.contract)}${s.dbl ? (s.dbl === 1 ? ' contrato' : ' surcontrato') : ''}, prese ${s.tricks[s.declarer % 2]} su ${lev(s.contract) + 6}`
    };
  },
  cards: (s) => [...s.hands.flat(), ...s.done, ...s.trick.map((x) => x.c)]
};
/** primo livello ancora dichiarabile */
function T(s: Bridge): number { const t = top(s); return t ? (den(t) === 4 ? lev(t) + 1 : lev(t)) : 1; }
