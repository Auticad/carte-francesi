/** Carte disegnate in SVG: semi, punti e figure sono originali di questo progetto. */
import { memo } from 'react';
import { RANK_NAMES, RL, SUIT_NAMES, isJ, rank, suit } from '../engine/cards';

export const suitPath = [
  'M50 6C40 26 12 38 12 62c0 13 9 21 20 21 6 0 11-2 14-7-1 9-4 14-10 18h28c-6-4-9-9-10-18 3 5 8 7 14 7 11 0 20-8 20-21C88 38 60 26 50 6Z',
  'M50 92C36 74 10 58 10 34 10 20 20 11 31 11c9 0 16 6 19 15 3-9 10-15 19-15 11 0 21 9 21 23 0 24-26 40-40 58Z',
  'M50 5C42 22 30 37 14 50c16 13 28 28 36 45 8-17 20-32 36-45C70 37 58 22 50 5Z',
  'M50 8a19 19 0 0 0-17 28 20 20 0 1 0 9 35c-1 10-3 17-9 23h34c-6-6-8-13-9-23a20 20 0 1 0 9-35A19 19 0 0 0 50 8Z',
  'M50 6l12 29 32 3-24 21 7 31-27-17-27 17 7-31L6 38l32-3Z'
];
/** Definizioni comuni, inserite una volta sola nella pagina */
export const Defs = () => (
  <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true"><defs>
    {suitPath.map((d, i) => <symbol key={i} id={`s${i}`} viewBox="0 0 100 100"><path d={d} /></symbol>)}
    <pattern id="dorso" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="#a92f38" /><path d="M7 0l7 7-7 7-7-7Z" fill="none" stroke="#f6dfd6" strokeWidth="1.3" /><circle cx="7" cy="7" r="1.6" fill="#f6dfd6" /></pattern>
  </defs></svg>
);
export const Suit = ({ s, className }: { s: number; className?: string }) => <svg className={`suit ${className ?? ''}`} data-s={s} viewBox="0 0 100 100" aria-hidden="true"><use href={`#s${s}`} /></svg>;

const L = 36, M = 50, R = 64, Y = [28, 49, 70, 91, 112];
const PIPS: Record<number, [number, number][]> = {
  2: [[M, 28], [M, 112]], 3: [[M, 28], [M, 70], [M, 112]], 4: [[L, 28], [R, 28], [L, 112], [R, 112]], 5: [[L, 28], [R, 28], [M, 70], [L, 112], [R, 112]], 6: [[L, 28], [R, 28], [L, 70], [R, 70], [L, 112], [R, 112]],
  7: [[L, 28], [R, 28], [M, Y[1]], [L, 70], [R, 70], [L, 112], [R, 112]], 8: [[L, 28], [R, 28], [M, 49], [L, 70], [R, 70], [M, 91], [L, 112], [R, 112]],
  9: [[L, 28], [R, 28], [L, 56], [R, 56], [M, 70], [L, 84], [R, 84], [L, 112], [R, 112]], 10: [[L, 28], [R, 28], [M, 42], [L, 56], [R, 56], [L, 84], [R, 84], [M, 98], [L, 112], [R, 112]]
};
function Half({ r, s }: { r: number; s: number }) {
  const a = s === 1 || s === 2 ? '#c4222e' : '#24457f', b = s === 1 || s === 2 ? '#24457f' : '#c4222e', y = '#f0b429', k = '#1b1f27', skin = '#f6d9bf';
  return (
    <g stroke={k} strokeWidth="1.1" strokeLinejoin="round">
      {r === 12 && <path d="M37 32q-6 17 1 24h24q7-7 1-24Z" fill={y} />}
      {r === 11 && <path d="M39 30q-3 12 0 18h22q3-6 0-18Z" fill="#8a5a2b" />}
      <path d="M22 70V62q2-13 18-15h20q16 2 18 15v8Z" fill={a} />
      {r === 13 ? <path d="M43 47h14l5 23H38Z" fill={y} /> : r === 12 ? <path d="M41 47q9 11 18 0l5 23H36Z" fill="#fff" /> : <path d="M43 47h14v23H43Z" fill={b} />}
      {[0, 1, 2].map((i) => <path key={i} d={`M${26 + i * 4} ${68 - i * 6}l5 -8`} stroke={y} strokeWidth="1.6" />)}
      {[0, 1, 2].map((i) => <path key={i} d={`M${74 - i * 4} ${68 - i * 6}l-5 -8`} stroke={y} strokeWidth="1.6" />)}
      <path d="M46 41h8v8h-8Z" fill={skin} stroke="none" /><ellipse cx="50" cy="36" rx="8.5" ry="9.5" fill={skin} />
      {r === 13 && <path d="M41.500 37q1 14 8.500 15 7.500-1 8.500-15-2 5-5 5h-7q-3 0-5-5Z" fill="#fff" />}
      <circle cx="46.800" cy="35" r=".9" fill={k} /><circle cx="53.200" cy="35" r=".9" fill={k} />
      {r !== 13 && <path d="M47.500 41q2.500 1.500 5 0" fill="none" stroke="#c4222e" strokeWidth="1.3" />}
      {r === 13 && <><path d="M38 28V15l6 6 6-9 6 9 6-6v13Z" fill={y} /><path d="M38 28h24v-3H38Z" fill={b} /></>}
      {r === 12 && <><path d="M40 28q10-7 20 0l2-9-6 4-6-7-6 7-6-4Z" fill={b} /><circle cx="50" cy="15" r="2.200" fill={y} /></>}
      {r === 11 && <><path d="M37 28q0-11 14-11 13 0 13 8 0 3-4 3Z" fill={b} /><path d="M58 20q8-9 13-6-2 9-12 10Z" fill={y} /></>}
      {r === 13 && <path d="M75 60V26M70 32h10" stroke={k} strokeWidth="2.400" />}
      {r === 12 && <g><path d="M73 60V40" stroke="#2f7d4f" strokeWidth="1.800" />{[[73, 32], [68, 37], [78, 37], [73, 41]].map(([x, z]) => <circle key={x + '-' + z} cx={x} cy={z} r="4" fill={a} />)}<circle cx="73" cy="37" r="2.600" fill={y} /></g>}
      {r === 11 && <path d="M75 62V30l-4-6 4-7 4 7-4 6" fill={y} strokeWidth="1.800" />}
    </g>
  );
}
export const cardName = (c: number): string => (c < 0 ? 'carta coperta' : isJ(c) ? 'jolly' : `${rank(c) === 1 ? 'asso' : rank(c) === 11 ? 'fante' : rank(c) === 12 ? 'donna' : rank(c) === 13 ? 're' : RANK_NAMES[rank(c)]} di ${SUIT_NAMES[suit(c)]}`);
export const Card = memo(function Card({ c }: { c: number }) {
  if (c < 0) return <span className="card back"><svg viewBox="0 0 100 140"><rect width="100" height="140" rx="9" fill="#fff" /><rect x="6" y="6" width="88" height="128" rx="5" fill="url(#dorso)" /></svg></span>;
  const r = rank(c), s = suit(c), j = isJ(c), lab = RL[r];
  const idx = (<g className="idx">{j ? <text x="13" y="30" fontSize="26" textAnchor="middle">★</text> : <><text x={r === 10 ? 13.5 : 14} y="27" textAnchor="middle" fontSize={r === 10 ? 23 : 27} letterSpacing={r === 10 ? -2.5 : 0}>{lab}</text><use href={`#s${s}`} x="5" y="31" width="19" height="19" /></>}</g>);
  return (
    <span className="card" data-s={s}><svg viewBox="0 0 100 140">
      <rect x=".6" y=".6" width="98.800" height="138.800" rx="9" fill="#fff" stroke="#c9d1d4" strokeWidth="1.200" />
      {!j && <g className="side"><text x="6" y="37" fontSize="40" letterSpacing={r === 10 ? -4 : 0}>{lab}</text><use href={`#s${s}`} x="56" y="8" width="34" height="34" /></g>}
      {idx}<g transform="rotate(180 50 70)">{idx}</g>
      <g className="face">
        {j ? <g><use href="#s4" x="22" y="42" width="56" height="56" fill="#f0b429" stroke="#1b1f27" strokeWidth="3" /><text x="50" y="77" textAnchor="middle" fontSize="15" fill="#1b1f27">Jolly</text></g>
          : r === 1 ? <use href={`#s${s}`} x="24" y="44" width="52" height="52" />
            : r <= 10 ? PIPS[r].map(([x, y], i) => <use key={i} href={`#s${s}`} x={x - 8.5} y={y - 8.5} width="17" height="17" transform={y > 70 ? `rotate(180 ${x} ${y})` : undefined} />)
              : <g transform="translate(50 70) scale(.8 .96) translate(-50 -70)"><rect x="19" y="8" width="62" height="124" fill="#fdf8ea" stroke="#24457f" strokeWidth="1" /><Half r={r} s={s} /><g transform="rotate(180 50 70)"><Half r={r} s={s} /></g></g>}
      </g>
      <use className="big" href={`#s${s}`} x="26" y="58" width="58" height="58" />
    </svg></span>
  );
});
