import type { Book } from '../data/types';
import { hueOf } from './spine/color';

export type SortKey = 'date' | 'author' | 'title' | 'color' | 'mine';
export const SORT_KEYS: readonly SortKey[] = ['date', 'author', 'title', 'color', 'mine'];

const collator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });

/** "The Moonstone" files under M, as on a library shelf. */
export function filingTitle(title: string): string {
  return title.replace(/^(the|a|an)\s+/i, '');
}

/** Surname = last word, ignoring suffixes like "Jr." */
export function surname(author: string): string {
  const parts = author.trim().split(/\s+/).filter((p) => !/^(jr|sr|ii|iii)\.?$/i.test(p));
  return parts[parts.length - 1] ?? author;
}

const readDate = (b: Book) => b.dateFinished ?? b.dateStarted ?? b.createdAt;

export function sortBooks(books: readonly Book[], key: SortKey): Book[] {
  const list = [...books];
  switch (key) {
    case 'date':
      return list.sort((a, b) => readDate(b).localeCompare(readDate(a)));
    case 'mine':
      // Your arrangement; books not placed yet stand first, newest first.
      return list.sort((a, b) => {
        if (a.shelfOrder === undefined || b.shelfOrder === undefined) {
          if (a.shelfOrder !== b.shelfOrder) return a.shelfOrder === undefined ? -1 : 1;
          return readDate(b).localeCompare(readDate(a));
        }
        return a.shelfOrder - b.shelfOrder;
      });
    case 'author':
      return list.sort(
        (a, b) =>
          collator.compare(surname(a.author), surname(b.author)) ||
          collator.compare(filingTitle(a.title), filingTitle(b.title)),
      );
    case 'title':
      return list.sort((a, b) => collator.compare(filingTitle(a.title), filingTitle(b.title)));
    case 'color': {
      // Chromatic spines by hue (a rainbow), then greys and blacks, light to dark.
      const keyed = list.map((b) => ({ b, h: hueOf(b.spineColor) }));
      const GREY = 12;
      return keyed
        .sort((x, y) => {
          const xg = x.h.chroma < GREY;
          const yg = y.h.chroma < GREY;
          if (xg !== yg) return xg ? 1 : -1;
          if (xg) return y.h.lightness - x.h.lightness;
          return x.h.hue - y.h.hue;
        })
        .map((k) => k.b);
    }
  }
}
