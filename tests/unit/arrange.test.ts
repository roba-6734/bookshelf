import { describe, expect, it } from 'vitest';
import { place, stepAnchor } from '../../src/lib/arrange';
import { sortBooks } from '../../src/lib/sort';
import type { Book } from '../../src/data/types';

describe('arranging the shelf', () => {
  const order = ['a', 'b', 'c', 'd', 'e'];

  it('moves a book before or after another', () => {
    expect(place(order, 'a', { after: 'c' })).toEqual(['b', 'c', 'a', 'd', 'e']);
    expect(place(order, 'e', { before: 'b' })).toEqual(['a', 'e', 'b', 'c', 'd']);
    expect(place(order, 'c', { after: 'e' })).toEqual(['a', 'b', 'd', 'e', 'c']);
  });

  it('leaves the order alone for a move onto itself or an unknown book', () => {
    expect(place(order, 'c', { before: 'c' })).toEqual(order);
    expect(place(order, 'c', { after: 'zzz' })).toEqual(order);
  });

  it('steps past the next visible book, skipping hidden ones', () => {
    // only a, c and e are on this tab
    const visible = ['a', 'c', 'e'];
    expect(place(order, 'a', stepAnchor(visible, 'a', 1)!)).toEqual(['b', 'c', 'a', 'd', 'e']);
    expect(place(order, 'e', stepAnchor(visible, 'e', -1)!)).toEqual(['a', 'b', 'e', 'c', 'd']);
    expect(stepAnchor(visible, 'a', -1)).toBeUndefined();
    expect(stepAnchor(visible, 'e', 1)).toBeUndefined();
  });

  it('sorts your order with unplaced books first, newest first', () => {
    const b = (id: string, shelfOrder?: number, dateFinished?: string) =>
      ({ id, shelfOrder, dateFinished, createdAt: '2026-01-01' }) as Book;
    const sorted = sortBooks([b('x', 1), b('new', undefined, '2026-05-01'), b('y', 0), b('newer', undefined, '2026-06-01')], 'mine');
    expect(sorted.map((x) => x.id)).toEqual(['newer', 'new', 'y', 'x']);
  });
});
