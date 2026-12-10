import { describe, expect, it } from 'vitest';
import type { Book } from '../../src/data/types';
import { matchesQuery } from '../../src/lib/search';
import { filingTitle, sortBooks, surname } from '../../src/lib/sort';

const b = (title: string, author: string, spineColor: string, dateFinished?: string): Book => ({
  id: title,
  title,
  author,
  spineColor,
  spineTextColor: '#000000',
  coverBlobId: '',
  shelfIds: [],
  tags: [],
  dateFinished,
  createdAt: '2020-01-01',
  updatedAt: '2020-01-01',
});

const books = [
  b('The Moonstone', 'Wilkie Collins', '#2E5EAA', '2026-10-21'),
  b('Dracula', 'Bram Stoker', '#F7F7E2', '2026-02-01'),
  b('Wuthering Heights', 'Emily Brontë', '#C0392B', '2025-12-12'),
  b('A Room with a View', 'E. M. Forster', '#2F8F4E', '2026-05-01'),
];
const titles = (list: Book[]) => list.map((x) => x.title);

describe('sortBooks', () => {
  it('date: newest first', () => {
    expect(titles(sortBooks(books, 'date'))).toEqual([
      'The Moonstone',
      'A Room with a View',
      'Dracula',
      'Wuthering Heights',
    ]);
  });
  it('title: ignores leading articles', () => {
    expect(titles(sortBooks(books, 'title'))).toEqual([
      'Dracula',
      'The Moonstone',
      'A Room with a View',
      'Wuthering Heights',
    ]);
    expect(filingTitle('An Ideal Husband')).toBe('Ideal Husband');
  });
  it('author: by surname', () => {
    expect(sortBooks(books, 'author').map((x) => surname(x.author))).toEqual([
      'Brontë',
      'Collins',
      'Forster',
      'Stoker',
    ]);
  });
  it('colour: rainbow, then neutrals', () => {
    expect(titles(sortBooks(books, 'color'))).toEqual([
      'Wuthering Heights',
      'A Room with a View',
      'The Moonstone',
      'Dracula',
    ]);
  });
  it('does not mutate its input', () => {
    const copy = [...books];
    sortBooks(books, 'title');
    expect(books).toEqual(copy);
  });
});

describe('matchesQuery', () => {
  it('matches title or author, ignoring case and accents', () => {
    expect(matchesQuery(books[2]!, 'bronte')).toBe(true);
    expect(matchesQuery(books[0]!, 'MOON')).toBe(true);
    expect(matchesQuery(books[0]!, 'collins moon')).toBe(true);
    expect(matchesQuery(books[0]!, 'collins dracula')).toBe(false);
    expect(matchesQuery(books[1]!, '   ')).toBe(true);
  });
});
