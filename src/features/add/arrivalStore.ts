import { useSyncExternalStore } from 'react';

/**
 * The book that was just added. It stays off the shelf while the add sheet
 * closes, then `ready` lets it slide into its place.
 */
interface Arrival {
  id: string;
  ready: boolean;
}

let arrival: Arrival | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const arrivalStore = {
  expect(id: string) {
    arrival = { id, ready: false };
    emit();
  },
  /** Returns false when nothing was added (the sheet was cancelled). */
  land(): boolean {
    if (arrival && !arrival.ready) {
      arrival = { ...arrival, ready: true };
      emit();
      return true;
    }
    return false;
  },
  done(id: string) {
    if (arrival?.id === id) {
      arrival = null;
      emit();
    }
  },
};

export function useArrival(): Arrival | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => arrival,
  );
}
