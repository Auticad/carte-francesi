import { useCallback, useEffect, useRef, useState } from 'react';
import { setMuted, unlockAudio } from './audio';
import { CATALOG, FAMILIES, defaults, info, type Info } from './engine/catalogo';
import { parse } from './engine/regole';
import { newSol, type Sol, type SolId } from './engine/solitari';
import type { Base } from './engine/types';
import { load, save, type Saved } from './storage';
import { Card, Defs, Suit } from './ui/Card';
import { Solitaire } from './ui/Solitaire';
import { Table } from './ui/Table';

const seed = (): number => 1 + Math.floor(Math.random() * 999999);
/** Un gioco aggiornato potrebbe non saper leggere una partita vecchia: in quel caso si riparte. */
function readable(i: Info, v: Saved): boolean { const s = v.slots[i.id]; try { if (!s) return false; if (i.game) { i.game.view(s.table!, []); return !s.table!.over?.match; } return Array.isArray(s.sol!.piles) && !s.sol!.won; } catch { return false; } }

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const r = useRef<HTMLDialogElement>(null); useEffect(() => { const d = r.current; if (d && !d.open) d.showModal(); return () => d?.close(); }, []);
  return <dialog ref={r} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === r.current) onClose(); }}><div className="sheet"><header><h2>{title}</h2><button className="btn tiny" onClick={onClose}>Chiudi</button></header>{children}</div></dialog>;
}
/** Scheda delle regole: con molte sezioni un indice porta a quella che serve */
function Rules({ i }: { i: Info }) {
  const box = useRef<HTMLDivElement>(null);
  return (
    <div className="rules" ref={box}>
      {i.rules.length > 8 && <nav className="index" aria-label="Sezioni">{i.rules.map((s, k) => <button key={s.t} onClick={() => box.current?.querySelectorAll('section')[k]?.scrollIntoView({ block: 'start' })}>{s.t}</button>)}</nav>}
      {i.rules.map((s) => (
        <section key={s.t}><h3>{s.t}</h3>
          {s.v && (s.v.length > 1 ? <ul>{s.v.map((x, k) => <li key={k}>{x}</li>)}</ul> : <p>{s.v[0]}</p>)}
          {s.es?.map((e) => <div className="es" key={e.c + e.t}><span className="escards" style={{ '--w': '44px' } as React.CSSProperties}>{parse(e.c).map((c, k) => <Card key={k} c={c} />)}</span><p>{e.t}</p></div>)}
          {s.tab && <table><thead><tr>{s.tab[0].map((x) => <th key={x}>{x}</th>)}</tr></thead><tbody>{s.tab.slice(1).map((r, k) => <tr key={k}>{r.map((x, j) => <td key={j}>{x}</td>)}</tr>)}</tbody></table>}
        </section>))}
    </div>);
}
function Seg<T extends number | string>({ label, values, value, set }: { label: string; values: [T, string][]; value: T; set: (v: T) => void }) {
  return <div className="field"><span>{label}</span><div className="seg" role="group" aria-label={label}>{values.map(([v, t]) => <button key={String(v)} aria-pressed={v === value} onClick={() => set(v)}>{t}</button>)}</div></div>;
}

export function App() {
  const [v, setV] = useState<Saved>(load), [play, setPlay] = useState<string | null>(null), [setup, setSetup] = useState<string | null>(null), [panel, setPanel] = useState<'' | 'regole' | 'opzioni'>(''), [hk, setHk] = useState(0);
  useEffect(() => { const t = setTimeout(() => save(v), 250); return () => clearTimeout(t); }, [v]);
  useEffect(() => { const f = (): void => save(v); window.addEventListener('pagehide', f); return () => window.removeEventListener('pagehide', f); }, [v]);
  useEffect(() => { setMuted(v.muted); }, [v.muted]); useEffect(() => { setHk(0); window.scrollTo(0, 0); }, [play]);

  const start = useCallback((id: string, n: number, opt: Record<string, number>): void => { unlockAudio(); const i = info(id); setHk(0); setV((x) => ({ ...x, setup: { ...x.setup, [id]: { n, opt } }, slots: { ...x.slots, [id]: i.game ? { n, opt, table: i.game.start(n, opt, seed()) as Base } : { n, opt, sol: newSol(id as SolId, opt, seed()) } } })); setSetup(null); setPlay(id); }, []);
  const setTable = useCallback((s: Base): void => setV((x) => { const id = play!, o = x.slots[id], st = x.stats[id] ?? { p: 0, w: 0 }, end = s.over?.match && !o.table?.over; return { ...x, slots: { ...x.slots, [id]: { ...o, table: s } }, stats: end ? { ...x.stats, [id]: { p: st.p + 1, w: st.w + (s.over!.win ? 1 : 0) } } : x.stats }; }), [play]);
  const setSol = useCallback((s: Sol): void => setV((x) => { const id = play!, o = x.slots[id], st = x.stats[id] ?? { p: 0, w: 0 }, first = o.sol?.moves === 0 && s.moves === 1, win = s.won && !o.sol?.won; return { ...x, slots: { ...x.slots, [id]: { ...o, sol: s } }, stats: first || win ? { ...x.stats, [id]: { p: st.p + (first ? 1 : 0), w: st.w + (win ? 1 : 0) } } : x.stats }; }), [play]);

  const cur = play ? info(play) : null, slot = play ? v.slots[play] : null, sc = cur?.game && slot?.table ? cur.game.view(slot.table, []).score : undefined;
  const options = panel === 'opzioni' && <Modal title="Opzioni" onClose={() => setPanel('')}>
    <Seg label="Ritmo degli avversari" values={[[0, 'lento'], [1, 'normale'], [2, 'veloce']]} value={v.speed} set={(speed) => setV({ ...v, speed })} />
    <Seg label="Colori dei semi" values={[[0, 'due'], [1, 'quattro']]} value={v.four ? 1 : 0} set={(x) => setV({ ...v, four: x === 1 })} />
    <Seg label="Suoni" values={[[1, 'sì'], [0, 'no']]} value={v.muted ? 0 : 1} set={(x) => setV({ ...v, muted: x === 0 })} />
  </Modal>;

  if (cur && slot) return (
    <div className={`app play ${v.four ? 'four' : ''}`}><Defs />
      <header className="bar"><button className="btn" onClick={() => setPlay(null)}>Tutti i giochi</button><h1><Suit s={cur.suit} />{cur.name}</h1>{sc && <p className="score">{sc}</p>}
        <nav><button className="btn" onClick={() => { unlockAudio(); setHk((k) => k + 1); }}>Consiglio</button><button className="btn" onClick={() => setPanel('regole')}>Regole</button><button className="btn" onClick={() => setPanel('opzioni')}>Opzioni</button></nav></header>
      {cur.game ? <Table key={play} info={cur} state={slot.table!} set={setTable} speed={v.speed} order={v.order} setOrder={(order) => setV((x) => ({ ...x, order }))} onNew={() => start(cur.id, slot.n, slot.opt)} hintKey={hk} /> : <Solitaire key={play} s={slot.sol!} set={setSol} onNew={() => start(cur.id, 1, slot.opt)} hintKey={hk} />}
      {panel === 'regole' && <Modal title={cur.name} onClose={() => setPanel('')}><Rules i={cur} /></Modal>}{options}
    </div>);

  const S = setup ? info(setup) : null, cfg = S ? v.setup[S.id] ?? { n: S.def, opt: defaults(S) } : null, saved = S ? readable(S, v) : false;
  const cfgSet = (n: number, opt: Record<string, number>): void => setV({ ...v, setup: { ...v.setup, [S!.id]: { n, opt } } });
  return (
    <div className={`app home ${v.four ? 'four' : ''}`}><Defs />
      <header className="top"><h1>Carte francesi</h1><p>{CATALOG.length} giochi con il mazzo francese, contro il computer o da solo.</p><button className="btn" onClick={() => setPanel('opzioni')}>Opzioni</button></header>
      <main className="columns">{[1, 0, 2, 3].map((f) => (
        <section key={f} className="column" data-s={f}><h2>{FAMILIES[f]}</h2>
          <ul>{CATALOG.filter((x) => x.suit === f).map((x) => { const st = v.stats[x.id], on = readable(x, v); return (
            <li key={x.id}><button className="gcard" onClick={() => setSetup(x.id)}><Suit s={f} /><span className="gname">{x.name}</span><span className="gblurb">{x.blurb}</span><span className="gmeta">{x.players.length > 1 ? `da ${x.players[0]} a ${x.players[x.players.length - 1]} giocatori` : x.players[0] === 1 ? 'solitario' : `${x.players[0]} giocatori`}{st ? `, vinte ${st.w} su ${st.p}` : ''}{on && <b>in corso</b>}</span></button></li>); })}</ul></section>))}</main>
      {S && cfg && <Modal title={S.name} onClose={() => setSetup(null)}><p>{S.blurb}</p>
        {S.players.length > 1 && <Seg label={S.id === 'blackjack' ? 'Giocatori, mazziere compreso' : 'Giocatori'} values={S.players.map((n) => [n, String(n)])} value={cfg.n} set={(n) => cfgSet(n, cfg.opt)} />}
        {S.opts.map((o) => <Seg key={o.id} label={o.label} values={o.values} value={cfg.opt[o.id] ?? o.def} set={(x) => cfgSet(cfg.n, { ...cfg.opt, [o.id]: x })} />)}
        <div className="btns">{saved && <button className="btn main" onClick={() => { unlockAudio(); setSetup(null); setPlay(S.id); }}>Riprendi la partita</button>}<button className={`btn ${saved ? '' : 'main'}`} onClick={() => start(S.id, cfg.n, { ...defaults(S), ...cfg.opt })}>Nuova partita</button></div>
        <h3 className="rt">Regole</h3><Rules i={S} /></Modal>}{options}
    </div>);
}
