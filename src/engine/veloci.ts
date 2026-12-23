/** Giochi veloci: Dubito, Presidente, 8 Americano, Asso che fugge. */
import { RANK_NAMES, RL, SUIT_NAMES, SYM, byRank, bySuit, deck, nm, nms, rank, rnd, shuffle, suit, take } from './cards';
import { NAMES, base, fail, log, who, type Base, type Btn, type Game } from './types';

// ---------------------------------------------------------------- Dubito
export interface Dubito extends Base { hands: number[][]; pile: number[]; gone: number[]; at: number; val: number; last: { p: number; k: number } | null; said: number; open: number[]; copies: number }
const ONE = ['', 'un asso', 'un 2', 'un 3', 'un 4', 'un 5', 'un 6', 'un 7', 'un 8', 'un 9', 'un 10', 'un fante', 'una donna', 'un re'];
const quartets = (s: Dubito, p: number): void => {
  for (let v = 1; v <= 13; v++) { const q = s.hands[p].filter((c) => rank(c) === v); if (q.length >= 4) { take(s.hands[p], q.slice(0, 4)); s.gone.push(...q.slice(0, 4)); log(s, `${who(p, 'elimini', 'elimina')} quattro ${RANK_NAMES[v]}.`); } }
};
export const dubito: Game<Dubito> = {
  start(n, opt, seed) {
    const s = { ...base(n, opt, seed), pile: [], gone: [], open: [], val: 0, last: null, said: 0, copies: n > 5 ? 2 : 1 } as unknown as Dubito;
    s.hands = Array.from({ length: n }, () => []); shuffle(deck(s.copies), s).forEach((c, i) => s.hands[i % n].push(c)); s.at = Math.floor(rnd(s) * n);
    for (let p = 0; p < n; p++) quartets(s, p);
    return s;
  },
  turn: (s) => (s.over ? -1 : s.at),
  play(s, a) {
    if (s.over) fail('La partita è finita.');
    const p = s.at, win = (w: number): void => { s.over = { title: who(w, 'finisci le carte e vinci', 'finisce le carte e vince'), rows: s.hands.map((h, i) => `${NAMES[i]}: ${h.length} carte`), match: true, win: w === 0 }; log(s, s.over.title + '.'); };
    if (a.t === 'doubt') {
      const l = s.last ?? fail('Non c’è nulla da dubitare.'), shown = s.pile.slice(-l.k), lie = shown.some((c) => rank(c) !== s.val), loser = lie ? l.p : p;
      s.open = shown;
      log(s, `${who(p, 'dubiti', 'dubita')}: erano ${nms(shown)}. ${lie ? 'Bugia' : 'Tutto vero'}, ${who(loser, 'raccogli', 'raccoglie')} ${s.pile.length} carte.`);
      s.hands[loser].push(...s.pile); s.pile = []; quartets(s, loser);
      s.last = null; s.val = 0; s.said = 0;
      if (!lie && !s.hands[l.p].length) return win(l.p);
      if (!s.hands[loser].length) return win(loser);
      s.at = lie ? p : l.p; return;
    }
    if (a.t !== 'play') fail('Mossa non prevista.');
    const cs = a.c ?? [], v = s.val || a.n || 0;
    if (cs.length < 1 || cs.length > 4) fail('Gioca da una a quattro carte.');
    if (v < 1 || v > 13) fail('Scegli il valore da dichiarare.');
    if (s.last && !s.hands[s.last.p].length) fail(`${NAMES[s.last.p]} ha finito le carte: puoi solo dubitare.`);
    take(s.hands[p], cs); s.pile.push(...cs); s.val = v; s.last = { p, k: cs.length }; s.said += cs.length; s.open = [];
    log(s, `${who(p, 'dichiari', 'dichiara')} ${cs.length > 1 ? `${cs.length} carte di valore ${RL[v]}` : ONE[v]}.`);
    s.at = (p + 1) % s.n;
  },
  bot(s, p) {
    const h = s.hands[p], count = (v: number): number => h.filter((c) => rank(c) === v).length;
    if (!s.last) {
      let v = 1; for (let i = 1; i <= 13; i++) if (count(i) > count(v) || (count(i) === count(v) && rndLocal(s, p, i) > 0.5)) v = i;
      const cs = h.filter((c) => rank(c) === v), extra = h.filter((c) => rank(c) !== v);
      if (extra.length > 1 && cs.length < 3 && rndLocal(s, p, 31) < 0.25) cs.push(extra[0]);
      return { t: 'play', c: cs, n: v };
    }
    if (!s.hands[s.last.p].length) return { t: 'doubt' };
    const total = 4 * s.copies - s.gone.filter((c) => rank(c) === s.val).length, mine = count(s.val), over = mine + s.said - total;
    const prob = over >= s.last.k ? 1 : over > 0 ? 0.6 : 0.06 + 0.12 * (s.last.k - 1) + 0.1 * (s.said / total) + (s.hands[s.last.p].length <= 2 ? 0.3 : 0) + (mine ? 0 : 0.12);
    if (rndLocal(s, p, 7) < prob) return { t: 'doubt' };
    const cs = h.filter((c) => rank(c) === s.val).slice(0, 4);
    if (cs.length) return { t: 'play', c: cs, n: s.val };
    const lone = h.slice().sort((a, b) => count(rank(a)) - count(rank(b)));
    return { t: 'play', c: lone.slice(0, h.length > 6 && rndLocal(s, p, 9) < 0.3 ? 2 : 1), n: s.val };
  },
  say: (_s, a) => (a.t === 'doubt' ? 'Dubita: la dichiarazione non convince.' : `Gioca ${nms(a.c!)} dichiarando ${RANK_NAMES[a.n!]}.`),
  view(s, sel) {
    const me = s.at === 0 && !s.over, must = !!s.last && !s.hands[s.last.p].length, lead = me && !s.last;
    return {
      seats: s.hands.map((h, i) => ({ name: NAMES[i], count: h.length, active: s.at === i && !s.over, tag: s.last?.p === i ? `${s.last.k} × ${RL[s.val]}` : '', cards: s.over && i ? h.slice().sort(byRank) : undefined })).slice(1),
      zones: [{ label: s.val ? `Si dichiara: ${RANK_NAMES[s.val]}` : 'Tavolo libero', cards: s.pile.length ? s.pile.map(() => -1) : [], kind: 'riga', hot: me && !!s.last, note: s.last ? `${s.pile.length} ${s.pile.length > 1 ? 'carte' : 'carta'}, ${s.last.k > 1 ? `le ultime ${s.last.k}` : 'l’ultima'} di ${s.last.p ? NAMES[s.last.p] : 'te'}` : undefined }, ...(s.open.length ? [{ label: 'Carte scoperte', cards: s.open, kind: 'riga' as const }] : [])],
      hand: s.hands[0], max: 4,
      prompt: s.over ? '' : !me ? `Tocca a ${NAMES[s.at]}` : must ? `${NAMES[s.last!.p]} ha finito le carte: dubita` : lead ? (sel.length ? 'Ora scegli il valore che dichiari' : 'Scegli da una a quattro carte') : `Aggiungi carte dichiarando ${RANK_NAMES[s.val]}, vere o false, oppure dubita`,
      buttons: me && s.last ? [{ label: 'Dubito!', a: { t: 'doubt' }, red: true }, { label: `Gioca come ${RANK_NAMES[s.val]}`, a: { t: 'play', c: sel, n: s.val }, off: !sel.length || must, main: true }] : [],
      grid: lead ? { cols: 13, cells: Array.from({ length: 13 }, (_, i) => ({ label: RL[i + 1], a: { t: 'play', c: sel, n: i + 1 }, off: !sel.length })) } : undefined
    };
  },
  cards: (s) => [...s.hands.flat(), ...s.pile, ...s.gone]
};
/** casualita' ripetibile che non modifica lo stato */
function rndLocal(s: Base, p: number, k: number): number { return rnd({ seed: (s.seed ^ (p * 7919 + k * 104729 + s.log.length * 31 + (s as { pile?: number[] }).pile!.length * 977)) | 0 }); }

// ---------------------------------------------------------------- Presidente
export interface Presid extends Base { hands: number[][]; top: { p: number; c: number[] } | null; dead: number[]; at: number; passed: boolean[]; order: number[]; role: number[]; hand: number; give: number[] }
/** 3 il piu' basso, 2 il piu' alto */
export const pow = (c: number): number => (rank(c) + 10) % 13;
const byPow = (a: number, b: number): number => pow(a) - pow(b) || suit(a) - suit(b);
const dealP = (s: Presid): void => {
  s.hands = Array.from({ length: s.n }, () => []); shuffle(deck(), s).forEach((c, i) => s.hands[i % s.n].push(c)); s.hands.forEach((h) => h.sort(byPow));
  s.top = null; s.dead = []; s.passed = Array(s.n).fill(false); s.over = null; s.hand++; s.give = [];
  if (s.order.length) { // il servo cede le due carte piu' alte, il viceservo una
    const o = s.order, L = s.n - 1; s.order = [];
    for (const [hiP, loP, k] of [[o[0], o[L], 2], [o[1], o[L - 1], 1]]) { const cs = s.hands[loP].slice(-k); take(s.hands[loP], cs); s.hands[hiP].push(...cs); s.hands[hiP].sort(byPow); log(s, `${who(loP, 'cedi', 'cede')} ${k === 2 ? 'due carte alte' : 'una carta alta'} ${hiP ? 'a ' + NAMES[hiP] : 'a te'}.`); s.give.push(hiP, loP, k); }
    s.at = o[0];
  } else { s.at = s.hands.findIndex((h) => h.includes(3 * 13 + 2)); log(s, `${who(s.at, 'inizi', 'inizia')}: ha il 3♣.`.replace('Tu inizi: ha', 'Tu inizi: hai')); }
};
export const roleName = (i: number, n: number): string => (i < 0 ? '' : i === 0 ? 'Presidente' : i === 1 ? 'Vicepresidente' : i === n - 1 ? 'Servo' : i === n - 2 ? 'Viceservo' : 'Cittadino');
export const presidente: Game<Presid> = {
  start(n, opt, seed) { const s = { ...base(n, opt, seed), order: [], role: Array(n).fill(-1), hand: 0 } as unknown as Presid; dealP(s); return s; },
  turn: (s) => (s.over ? -1 : s.give.length ? s.give[0] : s.at),
  play(s, a) {
    if (a.t === 'next') { if (!s.over || s.over.match) fail('La mano non è finita.'); return dealP(s); }
    if (s.over) fail('La mano è finita.');
    const cs = a.c ?? [];
    if (s.give.length) {
      const [p, q, k] = s.give; if (a.t !== 'give' || cs.length !== k) fail(k === 2 ? 'Scegli due carte da restituire.' : 'Scegli una carta da restituire.');
      take(s.hands[p], cs); s.hands[q].push(...cs); s.hands[q].sort(byPow); s.give.splice(0, 3); return;
    }
    const p = s.at, alive = (i: number): boolean => s.hands[i].length > 0;
    if (a.t === 'pass') { if (!s.top) fail('Sei di mano: devi giocare.'); s.passed[p] = true; log(s, `${who(p, 'passi', 'passa')}.`); }
    else if (a.t === 'play') {
      if (!cs.length || cs.some((c) => rank(c) !== rank(cs[0]))) fail('Gioca carte dello stesso valore.');
      if (s.top && cs.length !== s.top.c.length) fail(`Servono ${s.top.c.length} carte uguali.`);
      if (s.top && pow(cs[0]) <= pow(s.top.c[0])) fail('Serve un valore più alto.');
      take(s.hands[p], cs); if (s.top) s.dead.push(...s.top.c); s.top = { p, c: cs.slice() }; log(s, `${who(p, 'giochi', 'gioca')} ${nms(cs)}.`);
      if (!s.hands[p].length) { s.order.push(p); log(s, `${who(p, 'finisci', 'finisce')} ${s.order.length}°.`); }
    } else fail('Mossa non prevista.');
    const left = s.hands.map((_, i) => i).filter(alive);
    if (left.length <= 1) {
      s.order.push(...left); s.order.forEach((q, i) => { s.role[q] = i; s.scores[q] += i === 0 ? 2 : i === 1 ? 1 : 0; });
      const match = s.hand >= s.opt.mani, best = Math.max(...s.scores);
      s.over = { title: `${who(s.order[0], 'sei', 'è')} Presidente`, rows: s.order.map((q, i) => `${i + 1}. ${NAMES[q]}, ${roleName(i, s.n)}: ${s.scores[q]} punti`), match, win: match && s.scores[0] === best }; return;
    }
    const next = (from: number): number => { let q = from; do q = (q + 1) % s.n; while (!alive(q) || s.passed[q]); return q; };
    const rivals = left.filter((q) => q !== s.top!.p && !s.passed[q]);
    if (!rivals.length || pow(s.top!.c[0]) === 12) { const w = s.top!.p; s.dead.push(...s.top!.c); s.top = null; s.passed.fill(false); s.at = alive(w) ? w : next(w); log(s, `Presa ${w ? 'di ' + NAMES[w] : 'tua'}.`); } else s.at = next(p);
  },
  bot(s, p) {
    const h = s.hands[p], groups = new Map<number, number[]>(); h.forEach((c) => groups.set(pow(c), [...(groups.get(pow(c)) ?? []), c]));
    const gs = [...groups.values()].sort((a, b) => pow(a[0]) - pow(b[0]));
    if (s.give.length) { const k = s.give[2], low = gs.filter((g) => g.length === 1).flat(); return { t: 'give', c: [...low, ...h.filter((c) => !low.includes(c))].slice(0, k) }; }
    if (!s.top) return { t: 'play', c: gs.length === 2 && pow(gs[1][0]) >= 11 ? gs[1] : gs[0] };
    const k = s.top.c.length, t = pow(s.top.c[0]), fit = gs.filter((g) => g.length === k && pow(g[0]) > t), split = gs.filter((g) => g.length > k && pow(g[0]) > t);
    const c = fit[0] ?? split.find((g) => pow(g[0]) >= 9)?.slice(0, k), rich = s.hands.some((x, i) => i !== p && x.length > 0 && x.length <= 3);
    if (!c || (pow(c[0]) === 12 && !rich && gs.length > 4) || (pow(c[0]) >= 10 && !rich && gs.length > 6)) return { t: 'pass' };
    return { t: 'play', c };
  },
  say: (_s, a) => (a.t === 'pass' ? 'Passa e conserva le carte alte.' : a.t === 'give' ? `Restituisci ${nms(a.c!)}.` : `Gioca ${nms(a.c!)}.`),
  view(s, sel) {
    const g = s.give.length > 0, me = !s.over && (g ? s.give[0] === 0 : s.at === 0), h = s.hands[0], pick = !me ? [] : g || !s.top ? h : h.filter((c) => pow(c) > pow(s.top!.c[0]) && h.filter((d) => rank(d) === rank(c)).length >= s.top!.c.length);
    return {
      seats: s.hands.map((x, i) => ({ name: NAMES[i], count: x.length, info: `${s.scores[i]} punti`, tag: s.passed[i] ? 'passa' : roleName(s.role[i], s.n), active: !s.over && (g ? s.give[0] === i : s.at === i), out: !x.length })).slice(1),
      zones: [{ label: s.top ? `Da battere, di ${s.top.p ? NAMES[s.top.p] : 'te'}` : 'Tavolo libero', cards: s.top?.c ?? [], kind: 'riga' }], hand: h, pick, handInfo: roleName(s.role[0], s.n),
      prompt: s.over ? '' : !me ? (h.length ? `Tocca a ${NAMES[g ? s.give[0] : s.at]}` : 'Hai finito: gli altri completano la mano') : g ? (s.give[2] === 2 ? 'Scegli due carte da restituire al Servo' : 'Scegli una carta da restituire al Viceservo') : s.top ? (pick.length ? `Batti con ${s.top.c.length === 1 ? 'una carta più alta' : s.top.c.length + ' carte uguali più alte'}, o passa` : 'Non puoi battere: passa') : 'Sei di mano: gioca una o più carte uguali',
      buttons: me ? (g ? [{ label: 'Restituisci', a: { t: 'give', c: sel }, off: sel.length !== s.give[2], main: true }] : [{ label: 'Passa', a: { t: 'pass' }, off: !s.top }, { label: 'Gioca', a: { t: 'play', c: sel }, off: !sel.length, main: true }]) : [], score: `mano ${s.hand} di ${s.opt.mani}`
    };
  },
  cards: (s) => [...s.hands.flat(), ...s.dead, ...(s.top?.c ?? [])]
};

// ---------------------------------------------------------------- 8 Americano
export interface Otto extends Base { hands: number[][]; stock: number[]; pile: number[]; at: number; dir: number; suit: number; debt: number; drew: boolean; idle: number; first: number }
const pt8 = (c: number): number => (rank(c) === 8 ? 50 : rank(c) === 2 ? 20 : rank(c) === 1 ? 11 : Math.min(rank(c), 10));
const dealO = (s: Otto): void => {
  const d = shuffle(deck(s.n > 4 ? 2 : 1), s); s.hands = Array.from({ length: s.n }, () => d.splice(0, 7));
  const i = d.findIndex((c) => ![1, 2, 8].includes(rank(c))); s.pile = d.splice(i, 1); s.stock = d; s.suit = suit(s.pile[0]); s.first = (s.first + 1) % s.n; s.at = s.first; s.dir = 1; s.debt = 0; s.drew = false; s.idle = 0; s.over = null;
};
const fits8 = (s: Otto, c: number): boolean => (s.debt ? rank(c) === 2 : rank(c) === 8 || suit(c) === s.suit || rank(c) === rank(s.pile[s.pile.length - 1]));
export const otto: Game<Otto> = {
  start(n, opt, seed) { const s = { ...base(n, opt, seed), first: -1 } as unknown as Otto; dealO(s); return s; },
  turn: (s) => (s.over ? -1 : s.at),
  play(s, a) {
    if (a.t === 'next') { if (!s.over || s.over.match) fail('La mano non è finita.'); return dealO(s); }
    if (s.over) fail('La mano è finita.');
    const p = s.at, h = s.hands[p], adv = (k = 1): void => { s.at = (((s.at + s.dir * k) % s.n) + s.n) % s.n; s.drew = false; };
    const draw = (): boolean => { if (!s.stock.length && s.pile.length > 1) { const t = s.pile.pop()!; s.stock = shuffle(s.pile, s); s.pile = [t]; } const c = s.stock.pop(); if (c === undefined) return false; h.push(c); return true; };
    const end = (w: number): void => {
      const add = s.hands.map((x) => x.reduce((t, c) => t + pt8(c), 0)); s.scores = s.scores.map((v, i) => v + add[i]);
      const match = Math.max(...s.scores) >= s.opt.punti, min = Math.min(...s.scores);
      s.over = { title: w >= 0 ? `${who(w, 'finisci', 'finisce')} le carte` : 'Mazzo esaurito', rows: s.scores.map((v, i) => `${NAMES[i]}: +${add[i]}, totale ${v}`), match, win: match && s.scores[0] === min }; log(s, s.over.title + '.');
    };
    if (a.t === 'draw') {
      if (s.drew) fail('Hai già pescato: gioca o passa.');
      if (s.debt) { let k = 0; while (k < s.debt && draw()) k++; log(s, `${who(p, 'peschi', 'pesca')} ${k} carte e ${p ? 'salta' : 'salti'} il turno.`); s.debt = 0; s.idle = 0; return adv(); }
      if (draw()) { s.drew = true; s.idle = 0; log(s, `${who(p, 'peschi', 'pesca')} una carta.`); if (!fits8(s, h[h.length - 1]) && p !== 0) adv(); } else { s.idle++; log(s, `${who(p, 'passi', 'passa')}.`); if (s.idle >= s.n) return end(-1); adv(); }
      return;
    }
    if (a.t === 'pass') { if (!s.drew) fail('Prima di passare devi pescare.'); log(s, `${who(p, 'passi', 'passa')}.`); return adv(); }
    if (a.t !== 'play') fail('Mossa non prevista.');
    if (a.c?.length !== 1) fail('Gioca una carta alla volta.');
    const c = a.c![0]; if (!fits8(s, c)) fail(s.debt ? 'Rispondi con un 2 oppure pesca.' : `Serve ${SUIT_NAMES[s.suit]}, lo stesso valore o un 8.`);
    if (rank(c) === 8 && (a.n === undefined || a.n < 0 || a.n > 3)) fail('Scegli il nuovo seme.');
    take(h, [c]); s.pile.push(c); s.suit = rank(c) === 8 ? a.n! : suit(c); s.idle = 0;
    log(s, `${who(p, 'giochi', 'gioca')} ${nm(c)}${rank(c) === 8 ? ` e ${p ? 'chiama' : 'chiami'} ${SUIT_NAMES[s.suit]}` : ''}.`);
    if (!h.length) return end(p);
    if (rank(c) === 2) s.debt += 2;
    if (rank(c) === 1) { s.dir = -s.dir; if (s.n === 2) { log(s, `${who(p, 'giochi', 'gioca')} di nuovo.`); s.drew = false; return; } log(s, 'Cambia il giro.'); }
    adv();
  },
  bot(s, p) {
    const h = s.hands[p], ok = h.filter((c) => fits8(s, c)), cnt = (x: number): number => h.filter((c) => suit(c) === x && rank(c) !== 8).length;
    if (!ok.length) return { t: s.drew ? 'pass' : 'draw' };
    const nx = s.hands[(((p + s.dir) % s.n) + s.n) % s.n].length;
    const val = (c: number): number => (rank(c) === 8 ? -40 : rank(c) === 2 ? (nx <= 3 ? 30 : -4) : pt8(c)) + cnt(suit(c)) * 2, c = ok.sort((a, b) => val(b) - val(a))[0];
    return rank(c) === 8 ? { t: 'play', c: [c], n: [0, 1, 2, 3].sort((a, b) => cnt(b) - cnt(a))[0] } : { t: 'play', c: [c] };
  },
  say: (_s, a) => (a.t === 'draw' ? 'Pesca.' : a.t === 'pass' ? 'Passa.' : `Gioca ${nm(a.c![0])}${a.n !== undefined ? ` e chiama ${SUIT_NAMES[a.n]}` : ''}.`),
  view(s, sel) {
    const me = s.at === 0 && !s.over, h = s.hands[0], c = sel[0], eight = me && sel.length === 1 && rank(c) === 8, top = s.pile[s.pile.length - 1];
    return {
      seats: s.hands.map((x, i) => ({ name: NAMES[i], count: x.length, info: `${s.scores[i]} punti`, active: s.at === i && !s.over, cards: s.over && i ? x.slice().sort(bySuit) : undefined })).slice(1),
      zones: [{ label: 'Mazzo', cards: s.stock.length ? [-1] : [], count: s.stock.length, kind: 'pila', a: me && !s.drew ? { t: 'draw' } : undefined, hot: me && !s.drew && !h.some((x) => fits8(s, x)) }, { label: rank(top) === 8 ? `Chiamato ${SUIT_NAMES[s.suit]}` : 'Scarti', cards: [top], kind: 'pila', count: s.pile.length, note: `${s.debt ? `da pescare: ${s.debt}; ` : ''}giro ${s.dir > 0 ? 'orario' : 'antiorario'}` }],
      hand: h, pick: me ? h.filter((x) => fits8(s, x)) : [], max: 1,
      prompt: s.over ? '' : !me ? `Tocca a ${NAMES[s.at]}` : eight ? 'Quale seme chiami?' : s.debt ? `Rispondi con un 2 o pesca ${s.debt} carte` : s.drew ? 'Gioca la carta pescata, un’altra valida, o passa' : rank(top) === 8 ? `Serve ${SUIT_NAMES[s.suit]} o un 8` : `Serve ${SUIT_NAMES[s.suit]}, ${ONE[rank(top)]} o un 8`,
      buttons: me && !eight ? [s.drew ? { label: 'Passa', a: { t: 'pass' } } : { label: s.debt ? `Pesca ${s.debt}` : 'Pesca', a: { t: 'draw' } }, { label: 'Gioca', a: { t: 'play', c: sel }, off: sel.length !== 1, main: true }] : [],
      grid: eight ? { cols: 4, cells: [0, 1, 2, 3].map((x): Btn => ({ label: `${SYM[x]} ${SUIT_NAMES[x]}`, a: { t: 'play', c: sel, n: x }, red: x === 1 || x === 2 })) } : undefined, score: `${s.scores[0]} punti, fine a ${s.opt.punti}`
    };
  },
  cards: (s) => [...s.hands.flat(), ...s.stock, ...s.pile]
};

// ---------------------------------------------------------------- Asso che fugge
export interface Asso extends Base { hold: number[]; lives: number[]; stock: number[]; at: number; dealer: number; known: Record<number, number>; dead: number[]; hand: number }
const dealA = (s: Asso): void => {
  const d = shuffle(deck(), s), live = (i: number): boolean => s.lives[i] > 0;
  do s.dealer = (s.dealer + 1) % s.n; while (!live(s.dealer));
  s.hold = s.lives.map((v) => (v > 0 ? d.pop()! : -1)); s.stock = d; s.known = {}; s.dead = []; s.over = null; s.hand++;
  s.at = s.dealer; do s.at = (s.at + 1) % s.n; while (!live(s.at));
};
export const asso: Game<Asso> = {
  start(n, opt, seed) { const s = { ...base(n, opt, seed), lives: Array(n).fill(opt.vite), dealer: -1, hand: 0 } as unknown as Asso; dealA(s); return s; },
  turn: (s) => (s.over ? -1 : s.at),
  play(s, a) {
    if (a.t === 'next') { if (!s.over || s.over.match) fail('La mano non è finita.'); return dealA(s); }
    if (s.over) fail('La mano è finita.');
    const p = s.at, live = (i: number): boolean => s.lives[i] > 0;
    if (a.t === 'swap') {
      if (p === s.dealer) { const c = s.stock.pop()!; if (rank(c) === 13) { s.dead.push(c); log(s, `${who(p, 'peschi', 'pesca')} un re: lo scambio è bloccato.`); } else { s.dead.push(s.hold[p]); s.hold[p] = c; log(s, `${who(p, 'cambi', 'cambia')} con il mazzo.`); } }
      else {
        let q = p; do q = (q + 1) % s.n; while (!live(q));
        if (rank(s.hold[q]) === 13) log(s, `${who(q, 'hai', 'ha')} un re: scambio bloccato.`);
        else { [s.hold[p], s.hold[q]] = [s.hold[q], s.hold[p]]; s.known[q] = s.hold[p]; s.known[p] = s.hold[q]; log(s, `${who(p, 'cambi', 'cambia')} con ${q ? NAMES[q] : 'te'}.`); }
      }
    } else if (a.t === 'keep') log(s, `${who(p, 'tieni', 'tiene')} la carta.`); else fail('Mossa non prevista.');
    if (p !== s.dealer) { do s.at = (s.at + 1) % s.n; while (!live(s.at)); return; }
    const alive = s.hold.map((_, i) => i).filter(live), min = Math.min(...alive.map((i) => rank(s.hold[i]))), lose = alive.filter((i) => rank(s.hold[i]) === min);
    const wipe = lose.length === alive.length || alive.every((i) => lose.includes(i) && s.lives[i] === 1);
    if (!wipe) lose.forEach((i) => s.lives[i]--);
    const rest = s.lives.map((v, i) => (v > 0 ? i : -1)).filter((i) => i >= 0), match = rest.length <= 1 || !live(0);
    s.over = { title: wipe ? 'Tutti pari: nessuno perde vite' : `Carta più bassa: ${lose.map((i) => NAMES[i]).join(', ')}`, rows: alive.map((i) => `${NAMES[i]}: ${nm(s.hold[i])}, ${s.lives[i] === 1 ? '1 vita' : s.lives[i] + ' vite'}`), match, win: match && live(0) }; log(s, s.over.title + '.');
  },
  bot(s, p) {
    const c = rank(s.hold[p]), k = s.known[p];
    if (k !== undefined && rank(k) < c) return { t: 'keep' }; // chi mi ha dato la carta ha sicuramente meno
    const alive = s.lives.filter((v) => v > 0).length;
    return { t: c <= (alive >= 6 ? 5 : alive >= 4 ? 6 : 7) ? 'swap' : 'keep' };
  },
  say: (_s, a) => (a.t === 'keep' ? 'Tieni la carta: è abbastanza alta.' : 'Cambia: la carta è bassa.'),
  view(s) {
    const me = s.at === 0 && !s.over, hearts = (v: number): string => (v > 0 ? '♥'.repeat(v) : 'fuori');
    return {
      seats: s.hold.map((c, i) => ({ name: NAMES[i], count: c >= 0 ? 1 : 0, info: hearts(s.lives[i]), tag: i === s.dealer ? 'mazziere' : '', active: s.at === i && !s.over, out: s.lives[i] <= 0, cards: c >= 0 ? [s.over ? c : -1] : [] })).slice(1),
      zones: [{ label: 'Mazzo', cards: [-1], count: s.stock.length, kind: 'pila' }, ...(s.dead.length ? [{ label: 'Scarti', cards: s.dead.slice(-1), kind: 'pila' as const }] : [])],
      hand: s.hold[0] >= 0 ? [s.hold[0]] : [], pick: [], handInfo: `${hearts(s.lives[0])}${s.dealer === 0 ? ', mazziere' : ''}`,
      prompt: s.over ? '' : !me ? `Tocca a ${NAMES[s.at]}` : s.dealer === 0 ? 'Tieni la carta o cambiala con il mazzo?' : 'Tieni la carta o la passi al vicino?',
      buttons: me ? [{ label: s.dealer === 0 ? 'Cambia con il mazzo' : 'Cambia con il vicino', a: { t: 'swap' } }, { label: 'Tieni', a: { t: 'keep' }, main: true }] : [], score: `giro ${s.hand}`
    };
  },
  cards: (s) => [...s.hold.filter((c) => c >= 0), ...s.stock, ...s.dead]
};
