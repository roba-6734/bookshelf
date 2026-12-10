/**
 * How your shelf is dressed: its wood, and what stands at each end. A
 * preference of this browser (localStorage), not part of the library.
 */
export type Wood = 'walnut' | 'oak' | 'ebony';
export type DecorKind = 'plant' | 'candle' | 'mug' | 'lamp' | 'bookend' | 'stack' | 'none';

export interface ShelfStyle {
  wood: Wood;
  start: DecorKind;
  end: DecorKind;
}

export const WOODS: { id: Wood; label: string }[] = [
  { id: 'walnut', label: 'Walnut' },
  { id: 'oak', label: 'Oak' },
  { id: 'ebony', label: 'Ebonised' },
];

export const DECOR: { id: DecorKind; label: string }[] = [
  { id: 'plant', label: 'Plant' },
  { id: 'candle', label: 'Candle' },
  { id: 'mug', label: 'Mug of tea' },
  { id: 'lamp', label: 'Reading lamp' },
  { id: 'bookend', label: 'Bookend' },
  { id: 'stack', label: 'Stack of books' },
  { id: 'none', label: 'Nothing' },
];

const KEY = 'myLibrary:shelfStyle';
const DEFAULT: ShelfStyle = { wood: 'walnut', start: 'plant', end: 'candle' };

function read(): ShelfStyle {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<ShelfStyle>;
    return {
      wood: WOODS.some((w) => w.id === raw.wood) ? raw.wood! : DEFAULT.wood,
      start: DECOR.some((d) => d.id === raw.start) ? raw.start! : DEFAULT.start,
      end: DECOR.some((d) => d.id === raw.end) ? raw.end! : DEFAULT.end,
    };
  } catch {
    return DEFAULT;
  }
}

let current = read();
const listeners = new Set<() => void>();

export const shelfStyle = {
  get: () => current,
  subscribe(l: () => void) {
    listeners.add(l);
    return () => void listeners.delete(l);
  },
  set(changes: Partial<ShelfStyle>) {
    current = { ...current, ...changes };
    try {
      localStorage.setItem(KEY, JSON.stringify(current));
    } catch {
      // private mode: it lasts this visit
    }
    listeners.forEach((l) => l());
  },
};
