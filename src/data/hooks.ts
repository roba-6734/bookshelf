import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { library } from './library';
import type { Book, Note, Quote, Shelf } from './types';

/*
 * The only place the UI touches live queries. useLiveQuery re-runs whenever
 * the IndexedDB tables read inside it change, so the shelf follows every save.
 * `undefined` means "still loading".
 */

export function useBooks(): Book[] | undefined {
  return useLiveQuery(() => library.listBooks(), []);
}

export function useShelves(): Shelf[] | undefined {
  return useLiveQuery(() => library.listShelves(), []);
}

export function useBook(id: string | undefined): Book | null | undefined {
  return useLiveQuery(async () => (id ? ((await library.getBook(id)) ?? null) : null), [id]);
}

export function useNote(bookId: string): Note | null | undefined {
  return useLiveQuery(async () => (await library.getNote(bookId)) ?? null, [bookId]);
}

/** Every note and quote, kept current; only read while searching. */
export function useWritings(active: boolean): { notes: Note[]; quotes: Quote[] } | undefined {
  return useLiveQuery(() => (active ? library.listWritings() : undefined), [active]);
}

export function useQuotes(bookId: string): Quote[] | undefined {
  return useLiveQuery(() => library.listQuotes(bookId), [bookId]);
}

/** Object URL for a cover blob, revoked when the component lets go of it. */
export function useCoverUrl(coverId: string | undefined): string | undefined {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!coverId) return;
    let objectUrl: string | undefined;
    let cancelled = false;
    void library.getCover(coverId).then((cover) => {
      if (cancelled || !cover) return;
      objectUrl = URL.createObjectURL(cover.blob);
      setUrl(objectUrl);
    });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      setUrl(undefined);
    };
  }, [coverId]);
  return url;
}
