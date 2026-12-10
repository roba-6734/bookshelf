import { statusOf } from '../data/status';
import type { Book } from '../data/types';

/**
 * A year of reading, from the books you finished in it: those marked read,
 * with a finish date in that year.
 */
export interface YearSummary {
  year: number;
  /** finished this year, in the order you finished them */
  books: Book[];
  /** books finished in each month, January first */
  byMonth: Book[][];
  pages: number;
  /** finished books with no page count, left out of `pages` */
  withoutPages: number;
  longest?: Book;
  shortest?: Book;
  /** the highest rated (4 or 5 stars); the later one wins a tie */
  favourite?: Book;
  /** an author you finished more than one book by */
  topAuthor?: { name: string; count: number };
  /** the month you finished the most books in, if more than one */
  busiestMonth?: { month: number; count: number };
}

const finishedIn = (b: Book, year: number) => statusOf(b) === 'read' && b.dateFinished?.startsWith(`${year}-`);

/** The years you finished books in, newest first. */
export function readingYears(books: readonly Book[]): number[] {
  const years = new Set<number>();
  for (const b of books) if (statusOf(b) === 'read' && b.dateFinished) years.add(Number(b.dateFinished.slice(0, 4)));
  return [...years].filter(Number.isFinite).sort((a, b) => b - a);
}

export function summariseYear(all: readonly Book[], year: number): YearSummary {
  const books = all
    .filter((b) => finishedIn(b, year))
    .sort((a, b) => a.dateFinished!.localeCompare(b.dateFinished!) || a.title.localeCompare(b.title));
  const byMonth: Book[][] = Array.from({ length: 12 }, () => []);
  for (const b of books) byMonth[Number(b.dateFinished!.slice(5, 7)) - 1]?.push(b);

  const paged = books.filter((b) => b.pageCount);
  const pages = paged.reduce((n, b) => n + b.pageCount!, 0);
  const byPages = [...paged].sort((a, b) => b.pageCount! - a.pageCount!);

  const rated = books.filter((b) => (b.rating ?? 0) >= 4);
  const favourite = rated.reduce<Book | undefined>((best, b) => (!best || b.rating! >= best.rating! ? b : best), undefined);

  const counts = new Map<string, number>();
  for (const b of books) if (b.author.trim()) counts.set(b.author, (counts.get(b.author) ?? 0) + 1);
  const [topName, topCount] = [...counts].sort((a, b) => b[1] - a[1])[0] ?? ['', 0];

  const busiest = byMonth.reduce((best, m, i) => (m.length > byMonth[best]!.length ? i : best), 0);

  return {
    year,
    books,
    byMonth,
    pages,
    withoutPages: books.length - paged.length,
    longest: byPages[0],
    shortest: byPages.length > 1 ? byPages[byPages.length - 1] : undefined,
    favourite,
    topAuthor: topCount > 1 ? { name: topName, count: topCount } : undefined,
    busiestMonth: byMonth[busiest]!.length > 1 ? { month: busiest, count: byMonth[busiest]!.length } : undefined,
  };
}
