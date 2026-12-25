import { useSyncExternalStore } from "react";

/**
 * Tiny store so the app shell knows how the active screen is scrolled.
 *  - atTop:   scrolled to the very top (announcement bar shows)
 *  - compact: scrolling down swaps the full header for the back + search bar; scrolling up brings it back
 * Same thresholds as pacific_web/src/components/Header.tsx.
 */
let atTop = true;
let compact = false;
let last = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((fn) => fn());

export function reportScroll(y: number) {
  const nextTop = y < 8;
  let nextCompact = compact;
  if (y < 90) nextCompact = false;
  else if (y > last + 6) nextCompact = true;
  else if (y < last - 6) nextCompact = false;
  if (Math.abs(y - last) > 6) last = y;
  if (y < 8) last = y;
  if (nextTop !== atTop || nextCompact !== compact) {
    atTop = nextTop;
    compact = nextCompact;
    emit();
  }
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function useIsAtTop(): boolean {
  return useSyncExternalStore(subscribe, () => atTop, () => true);
}

export function useIsCompact(): boolean {
  return useSyncExternalStore(subscribe, () => compact, () => false);
}
