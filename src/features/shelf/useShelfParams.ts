import { useCallback } from 'react';
import { useSearchParams } from 'react-router';
import { SORT_KEYS, type SortKey } from '../../lib/sort';

/** Sort, search and shelf live in the URL (?sort=color&q=bronte&shelf=…), so they survive reloads and links. */
export function useShelfParams() {
  const [params, setParams] = useSearchParams();
  const raw = params.get('sort');
  const sort: SortKey = SORT_KEYS.includes(raw as SortKey) ? (raw as SortKey) : 'date';
  const query = params.get('q') ?? '';
  const shelf = params.get('shelf') ?? '';

  const update = useCallback(
    (key: 'sort' | 'q' | 'shelf', value: string, isDefault: boolean) =>
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (isDefault) next.delete(key);
          else next.set(key, value);
          return next;
        },
        { replace: true },
      ),
    [setParams],
  );

  const setSort = useCallback((s: SortKey) => update('sort', s, s === 'date'), [update]);
  const setQuery = useCallback((q: string) => update('q', q, q === ''), [update]);
  const setShelf = useCallback((s: string) => update('shelf', s, s === ''), [update]);
  return { sort, query, shelf, setSort, setQuery, setShelf };
}
