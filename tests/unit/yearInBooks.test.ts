import { describe, expect, it } from 'vitest';
import type { Book } from '../../src/data/types';
import { readingYears, summariseYear } from '../../src/lib/yearInBooks';

let n = 0;
const book = (b: Partial<Book>): Book => ({
  id: String(++n),
  title: `Book ${n}`,
  author: 'A. Author',
  coverBlobId: '',
  spineColor: '#000000',
  spineTextColor: '#ffffff',
  shelfIds: [],
  tags: [],
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  ...b,
});

const lib = [
  book({ title: 'Long', author: 'Eliot', dateFinished: '2026-03-02', pageCount: 800, rating: 4 }),
  book({ title: 'Short', author: 'Eliot', dateFinished: '2026-03-20', pageCount: 120, rating: 5 }),
  book({ title: 'Unknown pages', author: 'Woolf', dateFinished: '2026-07-01' }),
  book({ title: 'Last year', dateFinished: '2025-12-30', pageCount: 300 }),
  book({ title: 'On the go', status: 'reading', dateStarted: '2026-11-01' }),
  book({ title: 'Waiting', status: 'to-read' }),
];

describe('a year of reading', () => {
  it('lists the years with finished books, newest first', () => {
    expect(readingYears(lib)).toEqual([2026, 2025]);
  });

  it('counts only books read and finished that year, in order', () => {
    const y = summariseYear(lib, 2026);
    expect(y.books.map((b) => b.title)).toEqual(['Long', 'Short', 'Unknown pages']);
    expect(y.byMonth[2]!.map((b) => b.title)).toEqual(['Long', 'Short']);
    expect(y.byMonth[6]).toHaveLength(1);
  });

  it('adds up pages, and says how many had none', () => {
    const y = summariseYear(lib, 2026);
    expect(y.pages).toBe(920);
    expect(y.withoutPages).toBe(1);
  });

  it('finds the highlights', () => {
    const y = summariseYear(lib, 2026);
    expect(y.longest?.title).toBe('Long');
    expect(y.shortest?.title).toBe('Short');
    expect(y.favourite?.title).toBe('Short');
    expect(y.topAuthor).toEqual({ name: 'Eliot', count: 2 });
    expect(y.busiestMonth).toEqual({ month: 2, count: 2 });
  });

  it('leaves out highlights that would say nothing', () => {
    const y = summariseYear(lib, 2025);
    expect(y.books).toHaveLength(1);
    expect(y.shortest).toBeUndefined();
    expect(y.topAuthor).toBeUndefined();
    expect(y.busiestMonth).toBeUndefined();
    expect(y.favourite).toBeUndefined();
  });
});
