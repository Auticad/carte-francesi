/** Tavolo dei solitari: carte in posizione assoluta, trascinamento con mouse o dito, tocco per la mossa migliore. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { click, fanfare, unlockAudio } from '../audio';
import { rank } from '../engine/cards';
import { best, canFinish, canMove, canPick, finishStep, freePir, hint, move, newSol, sayMove, stockBlocked, tapStock, undo, type Sol } from '../engine/solitari';
import { Card, cardName } from './Card';
import { useSize } from './useSize';

interface Pos { x: number; y: number; p: number; i: number; c: number; up: boolean }
const COLS = { klondike: 7, spider: 10, freecell: 8, piramide: 7 };
export function Solitaire({ s, set, onNew, hintKey }: { s: Sol; set: (s: Sol) => void; onNew: () => void; hintKey: number }) {
  const [ref, z] = useSize<HTMLDivElement>(), [drag, setDrag] = useState<{ p: number; i: number; x0: number; y0: number; dx: number; dy: number } | null>(null), [sel, setSel] = useState<number | null>(null), [msg, setMsg] = useState(''), [hl, setHl] = useState<Set<number>>(new Set()), auto = useRef(false);
  const n = COLS[s.game], gap = z.w < 640 ? 4 : 14, cw = Math.max(20, Math.min(s.game === 'spider' ? 96 : 108, (z.w - gap * (n - 1)) / n, s.game === 'piramide' ? z.h / 6.1 : 999)), ch = cw * 1.4, x0 = Math.max(0, (z.w - n * cw - (n - 1) * gap) / 2), X = (k: number): number => x0 + k * (cw + gap), top = ch + (z.w < 640 ? 14 : 26);
  const slot = (p: number): { x: number; y: number } => {
    if (s.game === 'klondike') return p < 2 ? { x: X(p), y: 0 } : p < 6 ? { x: X(p + 1), y: 0 } : { x: X(p - 6), y: top };
    if (s.game === 'spider') return p === 0 ? { x: X(9), y: 0 } : p === 1 ? { x: X(0), y: 0 } : { x: X(p - 2), y: top };
    if (s.game === 'freecell') return p < 8 ? { x: X(p), y: 0 } : { x: X(p - 8), y: top };
    if (p < 3) return { x: X(p === 2 ? 6 : p), y: 0 }; const k = p - 3; let r = 0; while (((r + 1) * (r + 2)) / 2 <= k) r++; const c = k - (r * (r + 1)) / 2; return { x: X(3 - r / 2 + c), y: r * ch * 0.52 };
  };
  const pos: Pos[] = [];
  s.piles.forEach((p, pi) => {
    const o = slot(pi); let y = o.y; const hid = p.c.length - p.up;
    const U = z.w < 640 ? 0.42 : 0.29, need = hid * 0.13 + Math.max(0, p.up - 1) * U, room = (z.h - o.y - ch) / ch, f = p.k === 'col' && need > room && room > 0 ? room / need : 1;
    p.c.forEach((c, i) => {
      let x = o.x; if (p.k === 'scarto' && s.game === 'klondike' && s.opt.pesca === 3) x += Math.max(0, i - Math.max(0, p.c.length - 3)) * cw * 0.24; if (s.game === 'spider' && pi === 1) x += Math.floor(i / 13) * cw * 0.3; if (s.game === 'spider' && pi === 0) x -= Math.floor((p.c.length - 1 - i) / 10) * cw * 0.12;
      pos.push({ x, y, p: pi, i, c, up: i >= hid }); if (p.k === 'col') y += ch * f * (i >= hid ? U : 0.13);
    });
  });
  const say = useCallback((t: string): void => { setMsg(t); }, []);
  const go = useCallback((t: Sol): boolean => { if (t === s) return false; click(); set(t); setMsg(''); setHl(new Set()); setSel(null); if (t.won && !s.won) fanfare(); return true; }, [s, set]);
  const tap = (p: number, i: number): void => {
    const P = s.piles[p]; if (P.k === 'mazzo') { if (!go(tapStock(s))) say(stockBlocked(s)); return; }
    if (s.game === 'piramide') {
      if (P.k === 'base' || !P.c.length) return; if (!freePir(s, p)) { say('Questa carta è ancora coperta.'); return; }
      if (rank(P.c[i]) === 13) { go(move(s, { from: p, i, to: 2 })); return; }
      if (sel !== null && sel !== p) { const m = { from: sel, i: s.piles[sel].c.length - 1, to: p }; if (canMove(s, m)) { go(move(s, m)); return; } } setSel(sel === p ? null : p); return;
    }
    const m = canPick(s, p, i) ? best(s, p, i) : null; if (m) go(move(s, m)); else if (P.c.length) say(canPick(s, p, i) ? 'Questa carta non ha un posto dove andare.' : 'Questa carta non si può spostare da sola.');
  };
  const down = (e: React.PointerEvent, q: Pos): void => {
    if (e.button || auto.current) return; unlockAudio(); e.preventDefault(); const st = { p: q.p, i: q.i, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0 }, pickable = canPick(s, q.p, q.i); let d = st; setDrag(pickable ? st : null);
    const mv = (ev: PointerEvent): void => { d = { ...st, dx: ev.clientX - st.x0, dy: ev.clientY - st.y0 }; if (pickable) setDrag(d); };
    const end = (ev: PointerEvent): void => {
      window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end); setDrag(null); if (ev.type === 'pointercancel') return;
      if (Math.hypot(d.dx, d.dy) < 7) { tap(q.p, q.i); return; } if (!pickable) return;
      const cx = q.x + d.dx + cw / 2, cy = q.y + d.dy + ch / 2; let b = -1, bd = 1e9;
      s.piles.forEach((t, k) => { if (!canMove(s, { from: q.p, i: q.i, to: k })) return; const last = pos.filter((o) => o.p === k).pop(), o = last ?? slot(k), dist = Math.hypot(cx - o.x - cw / 2, (cy - o.y - ch / 2) * 0.7); void t; if (dist < bd) { bd = dist; b = k; } });
      if (b >= 0 && bd < cw * 1.25) go(move(s, { from: q.p, i: q.i, to: b }));
    };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
  };
  useEffect(() => {
    if (!hintKey || s.won) return; if (s.game === 'freecell') setMsg('Cerco una strada…');
    const t = setTimeout(() => { const h = hint(s); setMsg(sayMove(s, h)); if (h && h !== 'mazzo') { const a = s.piles[h.from].c.slice(h.i), b = s.piles[h.to].c.slice(-1); setHl(new Set([...a, ...b])); } else if (h === 'mazzo') setHl(new Set(s.piles[0].c.slice(-1))); }, 40); return () => clearTimeout(t);
  }, [hintKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const finish = (): void => { auto.current = true; let t = s; const step = (): void => { const x = finishStep(t); if (x === t) { auto.current = false; return; } t = x; click(); set(t); if (t.won) { auto.current = false; fanfare(); return; } setTimeout(step, 70); }; step(); };
  const lim = drag && s.piles[drag.p].c.length;
  return (
    <div className="sol">
      <div className="board" ref={ref}>
        {z.w > 0 && s.piles.map((p, i) => { if (p.k === 'pir') return null; const o = slot(i); return <button key={i} className={`place ${p.k}`} style={{ left: o.x, top: o.y, width: cw, height: ch }} onClick={() => { if (!p.c.length) tap(i, 0); }} tabIndex={p.k === 'mazzo' ? 0 : -1} aria-label={p.k === 'mazzo' ? 'Mazzo' : p.k === 'base' ? 'Base' : p.k === 'cella' ? 'Cella' : p.k === 'scarto' ? 'Scarti' : 'Colonna'}>{p.k === 'mazzo' && !p.c.length && s.game !== 'spider' ? (s.game === 'piramide' && s.passes >= 2 ? 'finito' : 'rigira') : p.k === 'base' && s.game !== 'spider' && s.game !== 'piramide' ? 'A' : ''}</button>; })}
        {z.w > 0 && pos.slice().sort((a, b) => a.c - b.c).map((q) => { const mv = drag && q.p === drag.p && q.i >= drag.i && q.i < lim!, pk = canPick(s, q.p, q.i); return (
          <button key={q.c} className={`slot abs ${mv ? 'drag' : ''} ${hl.has(q.c) ? 'hl' : ''} ${sel === q.p && s.piles[q.p].c.length - 1 === q.i ? 'sel' : ''} ${pk ? 'pickable' : ''}`} style={{ '--w': `${cw}px`, transform: `translate(${q.x + (mv ? drag.dx : 0)}px,${q.y + (mv ? drag.dy : 0)}px)`, zIndex: (mv ? 500 : 0) + (s.game === 'piramide' && q.p > 2 ? q.p : q.i + 1) } as React.CSSProperties}
            tabIndex={pk || (q.p === 0 && q.i === s.piles[0].c.length - 1) ? 0 : -1} onPointerDown={(e) => down(e, q)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(q.p, q.i); } }} aria-label={cardName(q.up ? q.c : -1)}><Card c={q.up ? q.c : -1} /></button>); })}
      </div>
      {s.won ? <div className="result" role="status"><h2>Risolto in {s.moves} mosse</h2><button className="btn main" onClick={onNew}>Nuova distribuzione</button></div> : (
        <div className="controls"><p className="prompt" aria-live="polite">{msg || (s.game === 'piramide' && sel !== null ? 'Ora tocca la carta che completa il 13' : `Distribuzione ${s.deal}, ${s.moves} mosse`)}</p>
          <div className="btns"><button className="btn" disabled={!s.hist.length} onClick={() => go(undo(s))}>Annulla mossa</button><button className="btn" onClick={() => { go(newSol(s.game, s.opt, s.deal)); }} disabled={!s.moves}>Ricomincia</button>{canFinish(s) && <button className="btn main" onClick={finish}>Completa</button>}<button className="btn" onClick={onNew}>Nuova distribuzione</button></div></div>)}
    </div>
  );
}
