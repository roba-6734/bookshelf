import { useSyncExternalStore } from 'react';

export interface Toast {
  id: number;
  message: string;
  action?: { label: string; run: () => void };
  /** ms before it goes; longer when there is an action to take. Infinity stays until answered. */
  duration: number;
}

let current: Toast | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let seq = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const toast = {
  show(message: string, action?: Toast['action'], duration = action ? 8000 : 4000) {
    clearTimeout(timer);
    current = { id: ++seq, message, action, duration };
    if (Number.isFinite(duration)) timer = setTimeout(() => toast.dismiss(), duration);
    emit();
  },
  /** True while a message is on screen (so a reminder never pushes one aside). */
  isShowing() {
    return current !== null;
  },
  dismiss() {
    clearTimeout(timer);
    current = null;
    emit();
  },
  /** Pauses the timer while the person is reading or about to press the action. */
  hold() {
    clearTimeout(timer);
  },
  release() {
    if (current && Number.isFinite(current.duration)) timer = setTimeout(() => toast.dismiss(), 3000);
  },
};

export function useToast(): Toast | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
  );
}
