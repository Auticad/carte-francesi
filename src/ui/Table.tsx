/** Tavolo unico per tutti i giochi con avversari: disegna cio' che il motore descrive nella View. */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { click, fanfare, unlockAudio } from '../audio';
import { byRank, bySuit } from '../engine/cards';
import type { Info } from '../engine/catalogo';
import { apply, type Action, type Base, type Btn, type SeatView } from '../engine/types';
import { Card, cardName } from './Card';
import { useSize } from './useSize';

const SORTED = new Set(['scala40', 'burraco', 'machiavelli', 'pinnacolo', 'gin', 'dubito', 'otto']);
const WAIT = [1150, 650, 260];

function Row({ cards, w, hot, pick, sel, onPick, label }: { cards: number[]; w: number; hot?: boolean; pick?: Set<number>; sel?: Set<number>; onPick?: (c: number) => void; label?: string }) {
  return (
    <span className={`fan ${hot ? 'hot' : ''}`} style={{ '--w': `${w}px` } as React.CSSProperties} aria-label={label}>
      {cards.map((c, i) => (pick?.has(c) && onPick
        ? <button key={c < 0 ? `d${i}` : c} className={`slot pickable ${sel?.has(c) ? 'sel' : ''}`} data-c={c} onClick={(e) => { e.stopPropagation(); onPick(c); }} aria-pressed={sel?.has(c)} aria-label={cardName(c)}><Card c={c} /></button>
        : <span key={c < 0 ? `d${i}` : c} className="slot" data-c={c >= 0 ? c : undefined}><Card c={c} /></span>))}
    </span>
  );
}
function Seat({ s, i, w, pick, onPick }: { s: SeatView; i: number; w: number; pick: Set<number>; onPick: (c: number) => void }) {
  const open = !!s.cards?.length, many = (s.cards?.length ?? 0) > 5;
  return (
    <div className={`seat ${s.active ? 'active' : ''} ${s.out ? 'out' : ''} ${many ? 'wide' : ''}`} data-seat={i} aria-current={s.active}>
      <p className="who"><b>{s.name}</b>{s.tag && <span className="tag">{s.tag}</span>}</p>
      {open ? <Row cards={s.cards!} w={many ? w * 0.9 : w} pick={pick} onPick={onPick} /> : s.count > 0 && <span className="mini" aria-label={`${s.count} carte`}><i /><b>{s.count}</b></span>}
      {s.info && <p className="info">{s.info}</p>}
    </div>
  );
}

export function Table({ info, state, set, speed, order, setOrder, onNew, hintKey }: { info: Info; state: Base; set: (s: Base) => void; speed: number; order: 'seme' | 'valore'; setOrder: (o: 'seme' | 'valore') => void; onNew: () => void; hintKey: number }) {
  const G = info.game!, [sel, setSel] = useState<number[]>([]), [msg, setMsg] = useState<{ t: string; a?: Action } | null>(null), [bet, setBet] = useState<number | null>(null);
  const root = useRef<HTMLDivElement>(null), rects = useRef<Map<string, DOMRect>>(new Map()), from = useRef<DOMRect | null>(null), [handRef, hz] = useSize<HTMLDivElement>();
  const turn = G.turn(state), view = useMemo(() => G.view(state, sel), [G, state, sel]);

  /** posizione delle carte prima della mossa: serve ad animarle dal vecchio al nuovo posto */
  const capture = useCallback((): void => {
    const m = new Map<string, DOMRect>(), r = root.current; if (!r) return; r.querySelectorAll<HTMLElement>('[data-c]').forEach((e) => m.set(e.dataset.c!, e.getBoundingClientRect())); rects.current = m;
    const t = G.turn(state), who = t > 0 ? r.querySelector(`[data-seat="${t}"]`) : r.querySelector('.pila'); from.current = who?.getBoundingClientRect() ?? null;
  }, [G, state]);
  useLayoutEffect(() => {
    const r = root.current; if (!r || !rects.current.size || matchMedia('(prefers-reduced-motion: reduce)').matches) return; const old = rects.current; let k = 0;
    r.querySelectorAll<HTMLElement>('[data-c]').forEach((e) => {
      const n = e.getBoundingClientRect(), o = old.get(e.dataset.c!) ?? from.current; if (!o || !n.width) return; const dx = o.left - n.left, dy = o.top - n.top; if (Math.abs(dx) + Math.abs(dy) < 6 || k++ > 40) return;
      e.animate([{ transform: `translate(${dx}px,${dy}px)`, zIndex: 5 }, { transform: 'none', zIndex: 5 }], { duration: 240, easing: 'cubic-bezier(.2,.8,.3,1)' });
    });
    rects.current = new Map();
  }, [state]);

  const act = useCallback((a: Action): boolean => {
    try { const n = apply(G, state, a); capture(); set(n); click(); if (n.over && !state.over && n.over.win) fanfare(); setSel((v) => (a.t === 'undo' ? [] : v.filter((c) => !(a.c ?? []).includes(c)))); setMsg(null); setBet(null); return true; } catch (e) { setMsg({ t: (e as Error).message }); return false; }
  }, [G, state, set, capture]);

  // gli avversari giocano da soli, con una pausa per seguire il gioco
  useEffect(() => {
    if (turn <= 0) return; const x = state as Base & { trick?: unknown[]; prev?: unknown[] }, shown = x.trick?.length === 0 && !!x.prev?.length;
    const t = setTimeout(() => { act(G.bot(state, turn)); }, WAIT[speed] + (shown ? 700 : 0)); return () => clearTimeout(t);
  }, [state, turn, speed, act, G]);
  useEffect(() => { setSel((v) => { const h = new Set([...view.hand, ...(view.pick ?? [])]), n = v.filter((c) => h.has(c)); return n.length === v.length ? v : n; }); }, [state]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!hintKey || turn !== 0) return; const a = G.bot(state, 0); setMsg({ t: G.say(state, a), a }); }, [hintKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const mine = turn === 0, pick = useMemo(() => new Set(state.over ? [] : view.pick ?? (mine ? view.hand : [])), [view, mine, state]), S = useMemo(() => new Set(sel), [sel]);
  const onPick = (c: number): void => { unlockAudio(); if (view.tap) { act({ t: 'play', c: [c] }); return; } setMsg(null); setSel((v) => (v.includes(c) ? v.filter((x) => x !== c) : view.max === 1 ? [c] : view.max && v.length >= view.max ? [...v.slice(1), c] : [...v, c])); };
  const hand = SORTED.has(info.id) ? view.hand.slice().sort(order === 'seme' ? bySuit : byRank) : view.hand;

  const W = hz.w || 360, narrow = W < 640, cw = narrow ? 62 : hand.length > 20 ? 78 : 92, small = narrow ? 46 : 62, ng = view.groups?.length ?? 0, gw = Math.round(small * (ng > 14 ? 0.72 : ng > 8 ? 0.84 : 1));
  const rows: number[][] = []; { const per = Math.max(2, Math.floor((W - cw) / (cw * (narrow ? 0.36 : 0.32))) + 1), k = Math.ceil(hand.length / per) || 1, q = Math.ceil(hand.length / k); for (let i = 0; i < k; i++) rows.push(hand.slice(i * q, (i + 1) * q)); }
  const press = (b: Btn): void => { unlockAudio(); act(b.a); };
  const button = (b: Btn, i: number) => <button key={b.label + i} className={`btn ${b.main ? 'main' : ''} ${b.red ? 'red' : ''}`} disabled={b.off} onClick={() => press(b)}>{b.label}</button>;
  const R = view.range, bv = R ? Math.min(R.max, Math.max(R.min, bet ?? R.min)) : 0, over = state.over;

  return (
    <div className={`table ${view.seats.length > 5 ? 'crowd' : ''} ${ng > 8 ? 'full' : ''}`} ref={root}>
      <section className="seats" aria-label="Avversari">{view.seats.map((s, i) => <Seat key={i} s={s} i={i + 1} w={narrow ? 34 : 44} pick={pick} onPick={onPick} />)}</section>
      <section className="middle">
        <div className="zones">
          {view.zones.map((z, i) => {
            const body = <>{z.cards.length ? (z.kind === 'pila' ? <Row cards={z.cards.slice(-1)} w={narrow ? 56 : 78} /> : <Row cards={z.cards} w={z.cards.length > 12 ? small : narrow ? 56 : 78} />) : <span className="empty" style={{ '--w': `${narrow ? 56 : 78}px` } as React.CSSProperties} />}<span className="zl">{z.label}{z.count !== undefined && <b> {z.count}</b>}</span>{z.note && <span className="zn">{z.note}</span>}</>;
            const cls = `zone ${z.kind} ${z.hot ? 'hot' : ''}`; return z.a ? <button key={i} className={cls} onClick={() => press({ label: '', a: z.a! })}>{body}</button> : <div key={i} className={cls}>{body}</div>;
          })}
        </div>
        {!!view.groups?.length && <div className="groups">{view.groups.map((g, k) => ({ g, k })).sort((a, b) => Number(!!b.g.mine) - Number(!!a.g.mine) || a.k - b.k).map(({ g, k: i }) => {
          const body = <><Row cards={g.cards} w={gw} pick={view.pick ? pick : undefined} sel={S} onPick={onPick} />{(g.owner || g.note) && <span className="zl">{g.owner}{g.owner && g.note ? ', ' : ''}{g.note && <b>{g.note}</b>}</span>}{g.a && view.pick && <span className="btn tiny here">Unisci qui</span>}</>;
          return g.a ? <div key={i} role="button" tabIndex={0} className={`group target ${g.bad ? 'bad' : ''}`} onClick={() => press({ label: '', a: g.a! })} onKeyDown={(e) => { if (e.key === 'Enter') press({ label: '', a: g.a! }); }}>{body}</div> : <div key={i} className={`group ${g.bad ? 'bad' : ''} ${g.mine ? 'mine' : ''}`}>{body}</div>;
        })}</div>}
        <ol className="log" aria-live="polite">{state.log.slice(-7).map((l, i) => <li key={state.log.length + i}>{l}</li>)}</ol>
      </section>
      <section className="bottom">
        {over ? (
          <div className="result" role="status"><h2>{over.title}</h2><ul>{over.rows.map((r, i) => <li key={i}>{r}</li>)}</ul>{over.match && <p className="final">{over.win ? 'Partita vinta.' : 'Partita persa.'}</p>}
            <button className="btn main" autoFocus onClick={() => { unlockAudio(); if (over.match) onNew(); else act({ t: 'next' }); }}>{over.match ? 'Nuova partita' : 'Mano successiva'}</button></div>
        ) : (
          <div className="controls">
            <p className={`prompt ${mine ? 'mine' : ''}`} aria-live="polite">{msg ? <span className="msg">{msg.t}{msg.a && <button className="btn tiny" onClick={() => act(msg.a!)}>Gioca così</button>}</span> : view.prompt}</p>
            {view.grid && <div className="grid" style={{ '--cols': view.grid.cols } as React.CSSProperties}>{view.grid.cells.map(button)}</div>}
            <div className="btns">
              {R && <span className="raise"><input type="range" min={R.min} max={R.max} step={R.step} value={bv} onChange={(e) => setBet(Number(e.target.value) >= R.max - R.step ? R.max : Number(e.target.value))} aria-label={R.label} /><button className="btn" onClick={() => act({ t: R.t, n: bv })}>{bv === R.max ? 'Tutto dentro, ' : R.label + ' '}{bv}</button></span>}
              {view.buttons.map(button)}
            </div>
          </div>
        )}
        <div className="me">
          <p className="mine-info"><b>Tu</b> {hand.length > 1 && SORTED.has(info.id) && <button className="link" onClick={() => setOrder(order === 'seme' ? 'valore' : 'seme')}>ordina per {order === 'seme' ? 'valore' : 'seme'}</button>}{view.handInfo && <span>{view.handInfo}</span>}</p>
          <div className={`hand ${mine && !over ? 'on' : ''} ${mine && !over && pick.size ? 'dim' : ''}`} ref={handRef} style={{ '--w': `${cw}px` } as React.CSSProperties}>
            {rows.map((r, k) => { const step = r.length > 1 ? Math.min(cw * (r.length < 6 ? 1.05 : 0.8), (W - cw - 4) / (r.length - 1)) : 0; return (
              <div className="hrow" key={k} style={{ width: cw + step * (r.length - 1) }}>{r.map((c, i) => <button key={c} data-c={c} className={`slot ${pick.has(c) ? 'pickable' : ''} ${S.has(c) ? 'sel' : ''}`} style={{ left: i * step }} disabled={!pick.has(c)} aria-pressed={S.has(c)} aria-label={cardName(c)} onClick={() => onPick(c)}><Card c={c} /></button>)}</div>); })}
          </div>
        </div>
      </section>
    </div>
  );
}
