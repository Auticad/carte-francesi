/** Scala 40, Burraco e Pinnacolo: stesso motore, regole diverse. */
import { bySuit, deck, isJ, nm, nms, rank, shuffle, suit, take } from './cards';
import { affinity, arrange, bestMelds, type Meld, type MeldRules } from './melds';
import { NAMES, base, fail, legal, log, who, type Action, type Base, type Btn, type Game } from './types';

type Kind = 'scala40' | 'burraco' | 'pinnacolo';
export interface Rummy extends Base {
  hands: number[][]; stock: number[]; pile: number[]; at: number; phase: 'pesca' | 'gioca';
  table: { o: number; m: Meld }[]; open: boolean[]; laid: number; must: number; back: string | null; skip: boolean;
  pots: number[][]; got: number[]; team: number[]; first: number; out: boolean[]; turns: number;
}
const black2 = (c: number): boolean => rank(c) === 2 && (suit(c) === 0 || suit(c) === 3);
export const RULES: Record<Kind, MeldRules> = {
  scala40: { wild: isJ, distinct: true, maxSet: 4, aceAce: false },
  burraco: { wild: (c) => isJ(c) || rank(c) === 2, distinct: false, maxSet: 9, aceAce: false },
  pinnacolo: { wild: (c) => isJ(c) || black2(c), distinct: false, maxSet: 9, aceAce: true }
};
/** Punti di una combinazione di Scala 40: la matta vale la carta che sostituisce, l'asso 1 solo prima del 2. */
export const pts40 = (m: Meld): number => m.at.reduce((t, r) => t + (r === 14 || (r === 1 && m.kind === 'gruppo') ? 11 : Math.min(r, 10)), 0);
const hand40 = (c: number): number => (isJ(c) ? 25 : rank(c) === 1 ? 11 : Math.min(rank(c), 10));
const valB = (c: number): number => (isJ(c) ? 30 : rank(c) === 2 ? 20 : rank(c) === 1 ? 15 : rank(c) >= 8 ? 10 : 5);
const valP = (c: number): number => (isJ(c) ? 30 : black2(c) ? 20 : rank(c) === 1 ? 15 : rank(c) >= 7 ? 10 : 5);
const sum = (cs: number[], f: (c: number) => number): number => cs.reduce((t, c) => t + f(c), 0);

/** Premio di un burraco: 200 pulito, 150 semipulito (sette carte naturali di fila piu' la matta), 100 sporco. */
export function burracoBonus(m: Meld): number {
  if (m.cards.length < 7) return 0;
  if (m.wild < 0) return 200;
  const side = m.kind === 'gruppo' ? m.cards.length - 1 : Math.max(m.wild, m.cards.length - 1 - m.wild);
  return side >= 7 ? 150 : 100;
}
export function pinnaPoints(m: Meld): number {
  const v = sum(m.cards, valP), clean = m.wild < 0;
  if (clean && m.kind === 'scala' && m.cards.length === 14) return v * 2 + 500;
  return clean && m.cards.length >= (m.kind === 'scala' ? 6 : 4) ? v * 2 : v;
}

function make(kind: Kind): Game<Rummy> {
  const R = RULES[kind], B = kind === 'burraco', S40 = kind === 'scala40', P = kind === 'pinnacolo';
  const target = (s: Rummy): number => s.opt.punti;
  const deal = (s: Rummy): void => {
    const d = shuffle(deck(2, true), s), alive = s.hands.map((_, i) => i).filter((i) => !s.out[i]);
    const size = B ? 11 : S40 ? 13 : s.n === 2 ? 15 : 13;
    s.hands = s.hands.map((_, i) => (s.out[i] ? [] : d.splice(0, size)));
    s.pots = B ? [d.splice(0, s.n === 3 ? 18 : 11), d.splice(0, 11)] : [];
    s.got = []; s.team = s.hands.map((_, i) => (s.n === 4 && !S40 ? i % 2 : i));
    s.pile = [d.splice(S40 ? d.findIndex((c) => !isJ(c)) : 0, 1)[0]]; s.stock = d;
    s.table = []; s.open = s.hands.map(() => false); s.laid = 0; s.must = -1; s.back = null; s.skip = false; s.phase = 'pesca'; s.over = null; s.turns = 0;
    s.first = alive.find((i) => i > s.first) ?? alive[0]; s.at = s.first;
    log(s, `Si gioca: ${who(s.at, 'inizi', 'inizia')}.`);
  };
  const potFor = (s: Rummy, p: number): boolean => s.pots.length > 0 && !s.got.includes(s.team[p]);
  const hasBurraco = (s: Rummy, p: number): boolean => s.table.some((g) => g.o === s.team[p] && g.m.cards.length >= 7);
  const takePot = (s: Rummy, p: number): void => {
    s.hands[p] = s.pots.shift()!;
    if (s.n === 3 && s.got.length === 0) { // chi prende il primo pozzetto gioca da solo, gli altri due diventano soci
      const soci = [0, 1, 2].filter((q) => q !== p);
      s.table.forEach((g) => { if (g.o !== p) g.o = 3; }); soci.forEach((q) => { s.team[q] = 3; });
      log(s, `${who(p, 'giochi', 'gioca')} da solo contro ${soci.map((q) => (q ? NAMES[q] : 'te')).join(' e ')}.`);
    }
    s.got.push(s.team[p]); log(s, `${who(p, 'prendi', 'prende')} il pozzetto.`);
  };
  const finish = (s: Rummy, closer: number): void => {
    const add = s.hands.map(() => 0), rows: string[] = [];
    if (S40) s.hands.forEach((h, i) => { add[i] = i === closer || s.out[i] ? 0 : sum(h, hand40); });
    else for (const t of new Set(s.team)) {
      const mem = s.team.map((x, i) => (x === t ? i : -1)).filter((i) => i >= 0), own = s.table.filter((g) => g.o === t);
      let v = own.reduce((k, g) => k + (B ? sum(g.m.cards, valB) + burracoBonus(g.m) : pinnaPoints(g.m)), 0);
      for (const i of mem) v -= sum(s.hands[i], B ? valB : valP) * (P && !own.length ? 2 : 1);
      if (mem.includes(closer)) v += 100;
      if (B && !s.got.includes(t)) v -= 100;
      mem.forEach((i) => { add[i] = v; });
    }
    s.scores = s.scores.map((v, i) => v + add[i]);
    const done = new Set<number>();
    s.hands.forEach((_, i) => {
      if (s.out[i] || (!S40 && s.n === 4 && done.has(s.team[i]))) return; done.add(s.team[i]);
      const name = !S40 && s.n === 4 ? (i % 2 ? 'Ada e Carla' : 'Tu e Bruno') : NAMES[i];
      rows.push(`${name}: ${add[i] >= 0 ? '+' : ''}${add[i]}, totale ${s.scores[i]}`);
    });
    let match = false, win = false;
    if (S40) {
      s.scores.forEach((v, i) => { if (!s.out[i] && v >= target(s)) { s.out[i] = true; rows.push(`${who(i, 'sei', 'è')} fuori.`); } });
      const alive = s.out.map((o, i) => (o ? -1 : i)).filter((i) => i >= 0);
      match = s.out[0] || alive.length <= 1; win = match && !s.out[0];
    } else { const top = Math.max(...s.scores); match = top >= target(s); win = match && s.scores[0] === top; }
    s.over = { title: closer < 0 ? 'Mazzo finito' : `${who(closer, 'chiudi', 'chiude')} la mano`, rows, match, win };
    log(s, s.over.title + '.');
  };
  const pass = (s: Rummy): void => {
    if (!s.stock.length) { if (!S40 || s.pile.length < 2) return finish(s, -1); const top = s.pile.pop()!; s.stock = shuffle(s.pile, s); s.pile = [top]; log(s, 'Gli scarti tornano nel mazzo.'); }
    do s.at = (s.at + 1) % s.n; while (s.out[s.at]);
    s.phase = 'pesca'; s.laid = 0; s.must = -1; s.back = null; s.skip = false; s.turns++;
  };
  /** dopo aver calato: controlla che la mano non resti senza uscita */
  const after = (s: Rummy): void => {
    const p = s.at, h = s.hands[p];
    if (s.must >= 0 && !h.includes(s.must)) s.must = -1;
    if (B) {
      if (h.length === 0 && potFor(s, p)) return takePot(s, p);
      if (h.length > 1 || (h.length === 1 && potFor(s, p))) return;
      if (h.length === 0) fail('Ti serve una carta da scartare per chiudere.');
      if (!hasBurraco(s, p)) fail('Senza un burraco non puoi chiudere: tieni almeno due carte.');
      if (R.wild(h[0])) fail('Per chiudere non puoi scartare una matta: tieni un’altra carta.');
    } else if (h.length === 0) fail('Ti serve una carta da scartare per chiudere.');
  };
  const canTake = (s: Rummy, p: number): boolean => {
    const top = s.pile[s.pile.length - 1];
    if (B) return true;
    if (S40 && !s.open[p]) return false;
    if (s.table.some((g) => (S40 || g.o === s.team[p]) && fits(g.m, top))) return true;
    return bestMelds([...s.hands[p], top], R, (m) => (m.cards.includes(top) ? 1 : 0), true, 1, 1).v > 0;
  };
  /** la carta prende il posto della matta che la rappresenta (solo Scala 40) */
  const swaps = (m: Meld, c: number): boolean => {
    if (!S40 || m.wild < 0 || R.wild(c)) return false;
    if (m.kind === 'scala') return suit(c) === m.suit && (rank(c) === m.at[m.wild] || (rank(c) === 1 && m.at[m.wild] === 14));
    return rank(c) === m.at[0] && !m.cards.some((d) => d !== m.cards[m.wild] && suit(d) === suit(c));
  };
  const fits = (m: Meld, c: number): boolean => swaps(m, c) || arrange([...m.cards, c], R) !== null;

  const g: Game<Rummy> = {
    start(n, opt, seed) {
      const s = { ...base(n, opt, seed), hands: Array.from({ length: n }, () => []), out: Array(n).fill(false), first: -1 } as unknown as Rummy;
      deal(s); return s;
    },
    turn: (s) => (s.over ? -1 : s.at),
    play(s, a) {
      const p = s.at, h = s.hands[p];
      if (a.t === 'next') { if (!s.over || s.over.match) fail('La mano non è finita.'); return deal(s); }
      if (s.over) fail('La mano è finita.');
      if (a.t === 'undo') {
        if (!s.back) fail('Non c’è nulla da annullare.');
        const b = s.back!, o = JSON.parse(b) as Rummy; Object.assign(s, o); s.back = o.phase === 'gioca' ? b : null; s.skip = true; return;
      }
      if (s.phase === 'pesca') {
        if (a.t === 'stock') { h.push(s.stock.pop()!); log(s, `${who(p, 'peschi', 'pesca')} dal mazzo.`); }
        else if (a.t === 'pile') {
          if (!s.pile.length) fail('Il pozzo è vuoto.');
          if (S40 && !s.open[p]) fail('Puoi prendere lo scarto solo dopo aver aperto.');
          const top = s.pile[s.pile.length - 1];
          if (!canTake(s, p)) fail(`Puoi prendere ${nm(top)} solo se lo usi subito.`);
          const back = JSON.stringify({ ...s, back: null });
          if (S40) { h.push(s.pile.pop()!); s.must = top; } else { h.push(...s.pile); s.pile = []; if (P) s.must = top; }
          log(s, `${who(p, 'prendi', 'prende')} ${S40 ? nm(top) : 'il pozzo'}.`);
          s.phase = 'gioca'; s.back = B ? JSON.stringify({ ...s, back: null }) : back; return;
        } else fail('Prima pesca una carta.');
        s.phase = 'gioca'; s.back = JSON.stringify({ ...s, back: null }); return;
      }
      const cs = a.c ?? [];
      if (a.t === 'meld') {
        const m = arrange(cs, R) ?? fail(cs.length < 3 ? 'Scegli almeno tre carte.' : 'Queste carte non formano una combinazione valida.');
        if (S40 && !s.open[p] && s.skip && s.laid === 0 && p !== 0) fail('Apertura annullata per questo turno.');
        take(h, cs); s.table.push({ o: s.team[p], m });
        if (S40 && !s.open[p]) { s.laid += pts40(m); if (s.laid >= 40) { s.open[p] = true; log(s, `${who(p, 'apri', 'apre')} con ${s.laid} punti.`); } }
        else s.open[p] = true;
        log(s, `${who(p, 'cali', 'cala')} ${nms(m.cards)}.`); after(s);
      } else if (a.t === 'add') {
        const t = s.table[a.g ?? -1] ?? fail('Scegli una combinazione sul tavolo.');
        if (!cs.length) fail('Scegli prima le carte da attaccare.');
        if (S40 && !s.open[p]) fail('Puoi attaccare solo dopo aver aperto con 40 punti.');
        if (!S40 && t.o !== s.team[p]) fail('Puoi attaccare solo alle combinazioni della tua squadra.');
        if (cs.length === 1 && swaps(t.m, cs[0])) {
          const j = t.m.cards[t.m.wild]; take(h, cs);
          t.m = arrange([...t.m.cards.filter((c) => c !== j), cs[0]], R)!; h.push(j); log(s, `${who(p, 'prendi', 'prende')} il jolly con ${nm(cs[0])}.`);
        } else {
          const m = arrange([...t.m.cards, ...cs], R) ?? fail('Queste carte non si attaccano qui.');
          take(h, cs); t.m = m; log(s, `${who(p, 'attacchi', 'attacca')} ${nms(cs)}.`);
        }
        after(s);
      } else if (a.t === 'discard') {
        if (cs.length !== 1) fail('Scegli una sola carta da scartare.');
        if (s.must >= 0) fail(`Devi usare ${nm(s.must)} in questo turno, oppure annullare.`);
        if (S40 && !s.open[p] && s.laid > 0) fail(`Hai calato ${s.laid} punti: per aprire ne servono 40.`);
        const c = cs[0], bad = (x: number): boolean => isJ(x) || s.table.some((t) => fits(t.m, x));
        if (S40 && !s.open[p] && bad(c) && h.some((x) => !bad(x))) fail('Prima di aprire non puoi scartare un jolly o una carta che si attacca.');
        if (B && h.length === 1 && !potFor(s, p)) { if (!hasBurraco(s, p)) fail('Senza un burraco non puoi chiudere.'); if (R.wild(c)) fail('Non puoi chiudere scartando una matta.'); }
        take(h, cs); s.pile.push(c); log(s, `${who(p, 'scarti', 'scarta')} ${nm(c)}.`); s.back = null;
        if (!h.length) { if (B && potFor(s, p)) takePot(s, p); else return finish(s, p); }
        pass(s);
      } else fail('Mossa non prevista.');
    },
    bot(s, p) {
      const h = s.hands[p], ok = (a: Action): boolean => legal(g, s, a);
      const val = (m: Meld): number => (S40 ? (s.open[p] ? 5 * m.cards.length + pts40(m) * 0.1 : pts40(m)) : sum(m.cards, (c) => (R.wild(c) ? -4 : 10)));
      const mine = s.table.map((t, i) => ({ t, i })).filter((x) => S40 || x.t.o === s.team[p]);
      if (s.phase === 'pesca') {
        if (!s.pile.length || s.skip) return { t: 'stock' };
        if (B) {
          const all = [...h, ...s.pile], gain = bestMelds(all, R, val, true, 60, 6).v - bestMelds(h, R, val, true, 60, 6).v + 10 * s.pile.filter((c) => mine.some((x) => fits(x.t.m, c))).length + 12 * s.pile.filter(R.wild).length;
          return { t: gain >= 10 || (s.pile.length >= 7 && s.stock.length > 25) ? 'pile' : 'stock' };
        }
        return { t: canTake(s, p) ? 'pile' : 'stock' };
      }
      if (s.must >= 0) {
        for (const x of mine) { const a = { t: 'add', c: [s.must], g: x.i }; if (fits(x.t.m, s.must) && ok(a)) return a; }
        for (const m of bestMelds(h, R, (m) => (m.cards.includes(s.must) ? 100 : 1) + m.cards.length, true, 40, 6).melds) if (m.cards.includes(s.must) && ok({ t: 'meld', c: m.cards })) return { t: 'meld', c: m.cards };
        return { t: 'undo' };
      }
      if (!S40 || s.open[p]) for (const x of mine) for (const c of h) {
        if (R.wild(c)) { // la matta si attacca solo se completa un burraco o serve a finire le carte
          const len = x.t.m.cards.length;
          if (!(B ? len === 6 || h.length <= 2 : h.length <= 3) || (len >= 6 && x.t.m.wild < 0 && h.length > 2)) continue;
        }
        if (fits(x.t.m, c) && ok({ t: 'add', c: [c], g: x.i })) return { t: 'add', c: [c], g: x.i };
      }
      const wildOk = S40 || h.length <= 12 || s.turns > s.n * 4;
      if (!s.skip || s.open[p]) {
        const b = bestMelds(h, R, val, wildOk, 220, 9);
        if (!S40 || s.open[p] || b.melds.reduce((t, m) => t + pts40(m), 0) + s.laid >= 40) for (const m of b.melds) if (ok({ t: 'meld', c: m.cards })) return { t: 'meld', c: m.cards };
      }
      if (S40 && !s.open[p] && s.laid > 0) return { t: 'undo' };
      const foe = (c: number): number => (S40 ? 0 : s.table.some((t) => t.o !== s.team[p] && fits(t.m, c)) ? 3 : 0);
      const cost = (c: number): number => affinity(c, h, R) + foe(c) - (S40 ? hand40(c) * (s.turns > s.n * 5 ? 0.25 : 0.08) : 0);
      for (const c of h.slice().sort((a, b) => cost(a) - cost(b))) if (ok({ t: 'discard', c: [c] })) return { t: 'discard', c: [c] };
      return { t: 'undo' };
    },
    say(s, a) {
      const c = a.c ?? [];
      return a.t === 'stock' ? 'Pesca dal mazzo.' : a.t === 'pile' ? (S40 ? `Prendi ${nm(s.pile[s.pile.length - 1])} dagli scarti.` : 'Prendi il pozzo.') : a.t === 'meld' ? `Cala ${nms(c)}.` : a.t === 'add' ? `Attacca ${nms(c)} a ${nms(s.table[a.g!].m.cards)}.` : a.t === 'discard' ? `Scarta ${nm(c[0])}.` : 'Annulla le calate del turno.';
    },
    view(s, sel) {
      const me = s.at === 0 && !s.over, draw = me && s.phase === 'pesca', act = me && s.phase === 'gioca', top = s.pile.slice(-1);
      const tn = (t: number): string => (S40 ? '' : s.n === 4 ? (t === 0 ? 'Tu e Bruno' : 'Ada e Carla') : t === 3 ? s.team.map((x, i) => (x === 3 ? NAMES[i] : '')).filter(Boolean).join(' e ') : NAMES[t]);
      const m = sel.length >= 3 ? arrange(sel, R) : null;
      const buttons: Btn[] = act ? [
        { label: S40 && m && !s.open[0] ? `Cala (${pts40(m)} punti)` : 'Cala', a: { t: 'meld', c: sel }, off: !m },
        { label: 'Scarta', a: { t: 'discard', c: sel }, off: sel.length !== 1, main: true },
        { label: 'Annulla turno', a: { t: 'undo' }, off: s.phase !== 'gioca' || !s.back || (s.laid === 0 && s.must < 0 && s.hands[0].length === (JSON.parse(s.back) as Rummy).hands[0].length) }
      ] : [];
      return {
        seats: s.hands.map((h, i) => ({ name: NAMES[i], count: h.length, info: `${s.scores[i]} punti`, tag: S40 ? (s.open[i] ? 'aperto' : '') : s.n === 4 ? (i === 2 ? 'compagno' : '') : s.team[i] === 3 ? 'socio' : '', active: s.at === i && !s.over, out: s.out[i], cards: s.over && i ? h.slice().sort(bySuit) : undefined })).slice(1),
        zones: [
          { label: 'Mazzo', cards: s.stock.length ? [-1] : [], count: s.stock.length, kind: 'pila', a: draw ? { t: 'stock' } : undefined, hot: draw },
          { label: S40 ? 'Scarti' : 'Pozzo', cards: S40 ? top : s.pile, count: s.pile.length, kind: S40 ? 'pila' : 'riga', a: draw ? { t: 'pile' } : act && sel.length === 1 ? { t: 'discard', c: sel } : undefined, hot: draw && canTake(s, 0) },
          ...(B ? [{ label: 'Pozzetti', cards: s.pots.length ? [-1] : [], count: s.pots.length, kind: 'pila' as const }] : [])
        ],
        groups: s.table.map((t, i) => ({ cards: t.m.cards, owner: tn(t.o), mine: !S40 && t.o === s.team[0], note: B && t.m.cards.length >= 7 ? { 200: 'burraco pulito', 150: 'burraco semipulito', 100: 'burraco sporco' }[burracoBonus(t.m)] : P && pinnaPoints(t.m) > sum(t.m.cards, valP) ? 'vale doppio' : undefined, a: act && sel.length && (S40 ? s.open[0] : t.o === s.team[0]) ? { t: 'add', c: sel, g: i } : undefined })),
        hand: s.hands[0], buttons,
        prompt: s.over ? '' : !me ? `Tocca a ${NAMES[s.at]}` : draw ? (S40 ? 'Pesca dal mazzo o prendi lo scarto' : 'Pesca dal mazzo o prendi il pozzo') : s.must >= 0 ? `Usa ${nm(s.must)} in questo turno` : S40 && !s.open[0] ? (s.laid ? `Calati ${s.laid} punti su 40` : 'Cala almeno 40 punti per aprire, oppure scarta') : 'Cala, attacca o scarta',
        score: S40 ? `fuori a ${target(s)}` : `a ${target(s)} punti`
      };
    },
    cards: (s) => [...s.hands.flat(), ...s.stock, ...s.pile, ...s.pots.flat(), ...s.table.flatMap((t) => t.m.cards)]
  };
  return g;
}
export const scala40 = make('scala40'), burraco = make('burraco'), pinnacolo = make('pinnacolo');
