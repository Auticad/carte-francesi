/** Texas Hold'em senza limite, con piatti secondari. */
import { RL, deck, hi, nms, rnd, shuffle, suit } from './cards';
import { NAMES, base, fail, log, who, type Base, type Game } from './types';

export const HANDS = ['carta alta', 'coppia', 'doppia coppia', 'tris', 'scala', 'colore', 'full', 'poker', 'scala colore'];
/** Valore della migliore mano di cinque carte tra quelle date: numero piu' alto = mano migliore. */
export function evaluate(cs: number[]): number {
  const cnt = new Uint8Array(15), sc = [0, 0, 0, 0], bits = [0, 0, 0, 0]; let all = 0;
  for (const c of cs) { const r = hi(c), s = suit(c); cnt[r]++; sc[s]++; bits[s] |= 1 << r; all |= 1 << r; }
  const straight = (b: number): number => { if (b & (1 << 14)) b |= 2; for (let t = 14; t >= 5; t--) if (((b >> (t - 4)) & 31) === 31) return t; return 0; };
  const pack = (k: number, v: number[]): number => { let x = k; for (let i = 0; i < 5; i++) x = x * 15 + (v[i] ?? 0); return x; };
  const fl = sc.findIndex((x) => x >= 5);
  if (fl >= 0) { const t = straight(bits[fl]); if (t) return pack(8, [t]); }
  let four = 0, t1 = 0, t2 = 0; const pairs: number[] = [], ord: number[] = [];
  for (let r = 14; r >= 2; r--) { const k = cnt[r]; if (!k) continue; ord.push(r); if (k === 4 && !four) four = r; else if (k === 3) { if (!t1) t1 = r; else if (!t2) t2 = r; } else if (k === 2) pairs.push(r); }
  const kick = (not: number[], n: number): number[] => ord.filter((r) => !not.includes(r)).slice(0, n);
  if (four) return pack(7, [four, ...kick([four], 1)]);
  if (t1 && (t2 || pairs.length)) return pack(6, [t1, Math.max(t2, pairs[0] ?? 0)]);
  if (fl >= 0) { const v: number[] = []; for (let r = 14; r >= 2 && v.length < 5; r--) if (bits[fl] & (1 << r)) v.push(r); return pack(5, v); }
  const st = straight(all); if (st) return pack(4, [st]);
  if (t1) return pack(3, [t1, ...kick([t1], 2)]);
  if (pairs.length >= 2) return pack(2, [pairs[0], pairs[1], ...kick(pairs.slice(0, 2), 1)]);
  if (pairs.length) return pack(1, [pairs[0], ...kick(pairs, 3)]);
  return pack(0, ord.slice(0, 5));
}
export const handKind = (v: number): number => Math.floor(v / 15 ** 5);
const handName = (v: number): string => { const k = handKind(v), a = Math.floor(v / 15 ** 4) % 15; return HANDS[k] + (k === 4 || k === 8 || k === 0 ? ` al${a === 14 ? 'l’' : a === 8 ? 'l’' : ' '}${a === 14 ? 'asso' : RL[a]}` : k === 1 || k === 3 || k === 7 ? ` di ${a === 14 ? 'assi' : RL[a]}` : ''); };

export interface Poker extends Base { stacks: number[]; bet: number[]; put: number[]; fold: boolean[]; acted: boolean[]; hole: number[][]; board: number[]; stock: number[]; at: number; dealer: number; raise: number; hand: number; show: boolean; blind: number; last: string[]; muck: number[] }
const cur = (s: Poker): number => Math.max(...s.bet);
const pot = (s: Poker): number => s.put.reduce((a, b) => a + b, 0);
/** Divide il piatto in quote: ogni livello di puntata e' conteso solo da chi l'ha coperto. */
export function payout(put: number[], fold: boolean[], score: number[]): number[] {
  const win = put.map(() => 0), left = put.slice();
  while (left.some((x) => x > 0)) {
    const lev = Math.min(...left.filter((x) => x > 0)), inn = left.map((x, i) => (x > 0 ? i : -1)).filter((i) => i >= 0), size = lev * inn.length;
    inn.forEach((i) => { left[i] -= lev; });
    const can = inn.filter((i) => !fold[i]);
    if (!can.length) { inn.forEach((i) => { win[i] += lev; }); continue; }
    const best = Math.max(...can.map((i) => score[i])), w = can.filter((i) => score[i] === best), each = Math.floor(size / w.length);
    w.forEach((i, k) => { win[i] += each + (k < size - each * w.length ? 1 : 0); });
  }
  return win;
}
const deal = (s: Poker): void => {
  const live = (i: number): boolean => s.stacks[i] > 0, nx = (i: number): number => { do i = (i + 1) % s.n; while (!live(i)); return i; }, d = shuffle(deck(), s);
  s.hand++; s.blind = 10 * 2 ** Math.floor((s.hand - 1) / 8); s.dealer = nx(s.dealer < 0 ? s.n - 1 : s.dealer);
  s.bet = Array(s.n).fill(0); s.put = Array(s.n).fill(0); s.acted = Array(s.n).fill(false); s.fold = s.stacks.map((x) => x <= 0); s.hole = s.stacks.map((x) => (x > 0 ? d.splice(0, 2) : []));
  s.board = []; s.stock = d; s.over = null; s.show = false; s.raise = 2 * s.blind; s.last = Array(s.n).fill(''); s.muck = [];
  const heads = s.stacks.filter((x) => x > 0).length === 2, sb = heads ? s.dealer : nx(s.dealer), bb = nx(sb);
  pay(s, sb, s.blind); pay(s, bb, 2 * s.blind); s.last[sb] = 'piccolo buio'; s.last[bb] = 'grande buio'; s.at = bb;
  log(s, `Mano ${s.hand}, bui ${s.blind}/${2 * s.blind}.`); advance(s);
};
function pay(s: Poker, p: number, x: number): void { x = Math.min(x, s.stacks[p]); s.stacks[p] -= x; s.bet[p] += x; s.put[p] += x; }
function end(s: Poker): void {
  const inn = s.fold.map((f, i) => (f ? -1 : i)).filter((i) => i >= 0), sc = s.hole.map((h, i) => (s.fold[i] || inn.length === 1 ? 0 : evaluate([...h, ...s.board]))), win = payout(s.put, s.fold, sc), total = pot(s);
  s.show = inn.length > 1; s.stacks = s.stacks.map((x, i) => x + win[i]);
  const w = win.map((x, i) => (x > s.put[i] || (x > 0 && !s.fold[i] && sc[i] === Math.max(...sc)) ? i : -1)).filter((i) => i >= 0 && !s.fold[i]);
  const rows = s.show ? inn.sort((a, b) => sc[b] - sc[a]).map((i) => `${NAMES[i]}: ${nms(s.hole[i])}, ${handName(sc[i])}${win[i] ? `, incassa ${win[i]}` : ''}`) : [`Piatto di ${total}, gli altri hanno lasciato.`];
  const alive = s.stacks.filter((x) => x > 0).length, match = s.stacks[0] <= 0 || alive === 1;
  s.put = s.put.map(() => 0); s.bet = s.bet.map(() => 0); s.scores = s.stacks.slice();
  s.over = { title: `${w.map((i) => NAMES[i]).join(' e ')} ${w.length > 1 ? 'dividono' : w[0] ? 'vince' : 'vinci'} il piatto`, rows, match, win: s.stacks[0] > 0 && alive === 1 }; log(s, s.over.title + '.');
}
function advance(s: Poker): void {
  for (;;) {
    if (s.fold.filter((f) => !f).length === 1) return end(s);
    const c = cur(s), need = (i: number): boolean => !s.fold[i] && s.stacks[i] > 0 && (!s.acted[i] || s.bet[i] < c), can = s.fold.map((f, i) => (!f && s.stacks[i] > 0 ? i : -1)).filter((i) => i >= 0);
    // se resta un solo giocatore con gettoni e ha gia' coperto, si scoprono le carte senza altre puntate
    if (!(can.length <= 1 && can.every((i) => s.bet[i] >= c))) for (let k = 1; k <= s.n; k++) { const i = (s.at + k) % s.n; if (need(i)) { s.at = i; return; } }
    if (s.board.length === 5) return end(s);
    s.board.push(...s.stock.splice(0, s.board.length ? 1 : 3)); s.bet.fill(0); s.acted.fill(false); s.raise = 2 * s.blind; s.last = s.last.map((x, i) => (s.fold[i] ? x : s.stacks[i] ? '' : 'tutto dentro')); s.at = s.dealer;
    log(s, `${s.board.length === 3 ? 'Flop' : s.board.length === 4 ? 'Turn' : 'River'}: ${nms(s.board)}.`);
  }
}
/** Probabilita' di vincere stimata con partite casuali contro carte sconosciute. */
export function equity(hole: number[], board: number[], foes: number, seed: number, n = 160): number {
  const r = { seed }, rest = deck().filter((c) => !hole.includes(c) && !board.includes(c)); let w = 0;
  for (let t = 0; t < n; t++) {
    const need = 5 - board.length + 2 * foes; for (let i = 0; i < need; i++) { const j = i + Math.floor(rnd(r) * (rest.length - i)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
    const b = [...board, ...rest.slice(0, 5 - board.length)], me = evaluate([...hole, ...b]); let best = 1;
    for (let f = 0, k = 5 - board.length; f < foes; f++, k += 2) { const o = evaluate([rest[k], rest[k + 1], ...b]); if (o > me) { best = 0; break; } if (o === me) best = 0.5; }
    w += best;
  }
  return w / n;
}
export const poker: Game<Poker> = {
  start(n, opt, seed) { const s = { ...base(n, opt, seed), stacks: Array(n).fill(opt.gettoni), dealer: -1, hand: 0 } as unknown as Poker; deal(s); return s; },
  turn: (s) => (s.over ? -1 : s.at),
  play(s, a) {
    if (a.t === 'next') { if (!s.over || s.over.match) fail('La mano non è finita.'); return deal(s); }
    if (s.over) fail('La mano è finita.');
    const p = s.at, c = cur(s), owe = c - s.bet[p];
    if (a.t === 'fold') { s.fold[p] = true; s.last[p] = 'lascia'; log(s, `${who(p, 'lasci', 'lascia')}.`); }
    else if (a.t === 'call') { const x = Math.min(owe, s.stacks[p]); pay(s, p, owe); s.last[p] = s.stacks[p] === 0 ? 'tutto dentro' : owe ? 'vede' : 'passa'; log(s, owe ? `${who(p, 'vedi', 'vede')} ${x}.` : `${who(p, 'passi', 'passa')} la parola.`); }
    else if (a.t === 'raise') {
      const to = Math.floor(a.n ?? 0), all = s.bet[p] + s.stacks[p];
      if (!(to > c) || to > all) fail('Puntata non valida.'); if (to < c + s.raise && to !== all) fail(`Il rilancio minimo è a ${c + s.raise}.`);
      if (to - c >= s.raise) s.raise = to - c;
      pay(s, p, to - s.bet[p]); const wasIn = c > 0; s.acted.fill(false); s.last[p] = s.stacks[p] === 0 ? 'tutto dentro' : wasIn ? `rilancia a ${to}` : `punta ${to}`; log(s, `${NAMES[p]} ${s.stacks[p] === 0 ? (p ? 'mette tutto' : 'metti tutto') + `: ${to}` : (wasIn ? (p ? 'rilancia a ' : 'rilanci a ') : p ? 'punta ' : 'punti ') + to}.`);
    } else fail('Mossa non prevista.');
    s.acted[p] = true; advance(s);
  },
  bot(s, p) {
    const c = cur(s), owe = Math.min(c - s.bet[p], s.stacks[p]), P = pot(s), foes = s.fold.filter((f, i) => !f && i !== p).length, r = { seed: (s.seed ^ (p * 9973 + P * 31 + s.board.length)) | 0 };
    let e = equity(s.hole[p], s.board, Math.min(foes, 4), r.seed); const fair = 1 / (Math.min(foes, 4) + 1), all = s.bet[p] + s.stacks[p], z = rnd(r);
    // una puntata forte annuncia di solito una mano forte: la stima contro carte casuali va ridotta
    const heavy = owe / (s.stacks[p] || 1); if (owe > 2 * s.blind) e -= 0.04 + (owe > P * 0.4 ? 0.05 : 0) + (heavy > 0.3 ? 0.12 : 0);
    const odds = owe / (P + owe || 1), raise = (k: number): { t: string; n?: number } => { const to = Math.min(all, Math.max(c + s.raise, c + Math.round((P * k) / 10) * 10)); return to > c && owe < s.stacks[p] ? { t: 'raise', n: to } : { t: 'call' }; };
    const strong = e > Math.max(s.bet[p] > 2 * s.blind ? 0.78 : 0.62, fair * 1.9), good = e > fair * 1.45, many = s.log.filter((l) => /rilanci/.test(l)).length > 6;
    if (strong && !many && z < 0.75) return raise(0.5 + z * 0.5);
    if (good && owe === 0 && z < 0.55) return raise(0.4);
    if (owe === 0) return z > 0.93 && s.board.length ? raise(0.5) : { t: 'call' };
    return e >= Math.max(odds + (owe > s.stacks[p] * 0.5 ? 0.08 : 0.05), fair * (s.board.length ? 1.05 : 0.9)) && (s.board.length > 0 || e > fair * 1.08) ? { t: 'call' } : { t: 'fold' };
  },
  say(s, a) { const e = Math.round(100 * equity(s.hole[0], s.board, s.fold.filter((f, i) => !f && i).length, 5, 400)); return `${a.t === 'fold' ? 'Lascia' : a.t === 'call' ? (cur(s) > s.bet[0] ? 'Vedi' : 'Passa la parola') : `${cur(s) ? 'Rilancia' : 'Punta'} a ${a.n}`}: contro carte casuali vinceresti circa ${e} volte su 100.`; },
  view(s) {
    const me = s.at === 0 && !s.over, c = cur(s), owe = Math.min(c - s.bet[0], s.stacks[0]), all = s.bet[0] + s.stacks[0], min = Math.min(all, c + s.raise);
    const kind = s.hole[0].length && s.board.length ? handName(evaluate([...s.hole[0], ...s.board])) : '';
    return {
      seats: s.stacks.map((x, i) => ({ name: NAMES[i], count: s.hole[i].length, info: `${x}${s.bet[i] ? `, punta ${s.bet[i]}` : ''}`, tag: s.fold[i] && s.hole[i].length ? 'lascia' : s.last[i] || (i === s.dealer ? 'mazziere' : ''), active: s.at === i && !s.over, out: s.fold[i], cards: !s.hole[i].length ? [] : s.over && s.show && !s.fold[i] ? s.hole[i] : [-1, -1] })).slice(1),
      zones: [{ label: s.over ? 'Tavolo' : `Piatto ${pot(s)}`, cards: s.board, kind: 'riga' }], hand: s.hole[0], pick: [], handInfo: `${s.stacks[0]} gettoni${s.bet[0] ? `, puntati ${s.bet[0]}` : ''}${kind ? `; ${kind}` : ''}${s.dealer === 0 ? '; mazziere' : ''}`,
      prompt: s.over ? '' : me ? (owe ? `Per restare servono ${owe} gettoni` : 'Nessuno ha rilanciato: passa la parola o punta') : `Tocca a ${NAMES[s.at]}`,
      buttons: me ? [{ label: 'Lascia', a: { t: 'fold' }, off: !owe }, { label: owe ? (owe === s.stacks[0] ? `Tutto dentro, ${owe}` : `Vedi ${owe}`) : 'Passa la parola', a: { t: 'call' }, main: true }] : [],
      range: me && all > c && s.stacks[0] > owe ? { min, max: all, step: 10, label: c ? 'Rilancia a' : 'Punta', t: 'raise' } : undefined, score: `bui ${s.blind}/${2 * s.blind}, mano ${s.hand}`
    };
  },
  cards: (s) => [...s.hole.flat(), ...s.board, ...s.stock]
};
