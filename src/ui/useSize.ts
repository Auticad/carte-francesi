import { useEffect, useRef, useState, type RefObject } from 'react';
/** Dimensioni di un elemento, aggiornate quando cambia lo spazio disponibile */
export function useSize<T extends HTMLElement>(): [RefObject<T>, { w: number; h: number }] {
  const ref = useRef<T>(null), [z, set] = useState({ w: 0, h: 0 });
  useEffect(() => { const e = ref.current; if (!e) return; const f = (): void => set({ w: e.clientWidth, h: e.clientHeight }); f(); const o = new ResizeObserver(f); o.observe(e); return () => o.disconnect(); }, []);
  return [ref, z];
}
