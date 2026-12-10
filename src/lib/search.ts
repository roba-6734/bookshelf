import type { Book } from '../data/types';

/** Lower-case, accents stripped: "Brontë" matches "bronte". */
export function normalize(s: string): string {
  return s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
}

/** Every word of the query must appear in the title or author. */
export function matchesQuery(book: Book, query: string): boolean {
  const q = normalize(query);
  if (!q) return true;
  const hay = normalize(`${book.title} ${book.author}`);
  return q.split(/\s+/).every((w) => hay.includes(w));
}
