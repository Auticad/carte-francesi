/** Partite in corso, statistiche e preferenze nel browser. Se la memoria non e' disponibile si gioca lo stesso. */
import type { Sol } from './engine/solitari';
import type { Base } from './engine/types';

export interface Slot { n: number; opt: Record<string, number>; table?: Base; sol?: Sol }
export interface Saved { muted: boolean; four: boolean; speed: number; order: 'seme' | 'valore'; slots: Record<string, Slot>; stats: Record<string, { p: number; w: number }>; setup: Record<string, { n: number; opt: Record<string, number> }> }
const KEY = 'carte-francesi-v1';
export const fresh = (): Saved => ({ muted: false, four: false, speed: 1, order: 'seme', slots: {}, stats: {}, setup: {} });
export function load(): Saved {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Saved> | null, d = fresh(); if (!v || typeof v !== 'object') return d;
    return { muted: v.muted === true, four: v.four === true, speed: [0, 1, 2].includes(v.speed as number) ? v.speed! : 1, order: v.order === 'valore' ? 'valore' : 'seme', slots: v.slots ?? {}, stats: v.stats ?? {}, setup: v.setup ?? {} };
  } catch { return fresh(); }
}
export function save(v: Saved): void {
  try {
    const slots = Object.fromEntries(Object.entries(v.slots).map(([k, s]) => [k, s.sol ? { ...s, sol: { ...s.sol, hist: s.sol.hist.slice(-150) } } : s]));
    localStorage.setItem(KEY, JSON.stringify({ ...v, slots }));
  } catch { /* memoria piena o non disponibile */ }
}
