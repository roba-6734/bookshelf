import { library } from './library';
import type { Shelf } from './types';

/** Every book is on this one; it is the whole library, so the UI never lists it. */
export const DEFAULT_SHELF: Shelf = { id: 'shelf-all', name: 'Read', order: 0 };

export const isUserShelf = (s: Shelf) => s.id !== DEFAULT_SHELF.id;

export async function createShelf(name: string): Promise<Shelf> {
  const shelves = await library.listShelves();
  const existing = shelves.find((s) => s.name.toLowerCase() === name.toLowerCase());
  if (existing) return existing;
  const shelf = { id: crypto.randomUUID(), name, order: Math.max(0, ...shelves.map((s) => s.order)) + 1 };
  await library.putShelf(shelf);
  return shelf;
}
