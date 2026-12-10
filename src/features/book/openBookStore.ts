import { useSyncExternalStore } from 'react';

/*
 * Which book is off the shelf (open, or flying to/from it). The shelf leaves a
 * gap where it stood. Kept outside the router because the book stays "off the
 * shelf" for the length of the closing animation, after the URL has changed.
 */
let current: string | null = null;
const listeners = new Set<() => void>();

export const openBookStore = {
  set(id: string | null) {
    if (id === current) return;
    current = id;
    listeners.forEach((l) => l());
  },
  get: () => current,
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};

export function useOffShelfId(): string | null {
  return useSyncExternalStore(openBookStore.subscribe, openBookStore.get);
}
