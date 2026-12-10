import { useEffect, useRef } from 'react';
import type { SortKey } from '../../lib/sort';
import styles from './ShelfToolbar.module.css';

const SORT_LABELS: Record<SortKey, string> = {
  date: 'Date read',
  author: 'Author',
  title: 'Title',
  color: 'Spine colour',
  mine: 'Your order',
};

interface ToolbarProps {
  query: string;
  onQuery: (q: string) => void;
  onAdd: () => void;
  /** Search is hidden until there are books to search. */
  showSearch: boolean;
  /** Undefined while the library loads. */
  bookCount: number | undefined;
}

export function ShelfToolbar({ query, onQuery, onAdd, showSearch, bookCount }: ToolbarProps) {
  const search = useRef<HTMLInputElement>(null);

  // "/" jumps to search, as in most reading and browsing tools.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== '/' || t.closest('input, textarea, select, [contenteditable]')) return;
      e.preventDefault();
      search.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className={styles.bar} data-empty={bookCount === 0 || undefined}>
      <div className={styles.mark}>
        <h1 className={styles.wordmark}>My Library</h1>
        {bookCount !== undefined && bookCount > 0 && (
          <p className={styles.count}>{bookCount === 1 ? '1 book' : `${bookCount} books`}</p>
        )}
      </div>
      {showSearch && (
        <div className={styles.controls} role="search">
          <label className={styles.search}>
            <span className="visually-hidden">Search books, notes and quotes</span>
            <svg className={styles.searchIcon} viewBox="0 0 16 16" aria-hidden="true">
              <circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <path d="M10.4 10.4 14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <input
              ref={search}
              type="search"
              value={query}
              placeholder="Search books, notes and quotes"
              autoComplete="off"
              spellCheck={false}
              onChange={(e) => onQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape' && query) {
                  e.preventDefault();
                  onQuery('');
                }
              }}
            />
          </label>
        </div>
      )}
      <button type="button" className={styles.add} onClick={onAdd} data-add-book>
        Add book
      </button>
    </div>
  );
}

export function SortControl({ sort, onSort }: { sort: SortKey; onSort: (s: SortKey) => void }) {
  return (
    <label className={styles.sort}>
      <span>Sort by</span>
      <select value={sort} onChange={(e) => onSort(e.target.value as SortKey)}>
        {(Object.keys(SORT_LABELS) as SortKey[]).map((k) => (
          <option key={k} value={k}>
            {SORT_LABELS[k]}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Reading statuses and shelves as tabs, like the labels along a real bookcase. */
export function ShelfTabs({
  tabs: rest,
  value,
  onChange,
}: {
  tabs: { id: string; name: string }[];
  value: string;
  onChange: (id: string) => void;
}) {
  const tabs = [{ id: '', name: 'All books' }, ...rest];
  return (
    <nav className={styles.tabs} aria-label="Shelves">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          className={styles.tab}
          aria-pressed={t.id === value}
          onClick={() => onChange(t.id)}
        >
          {t.name}
        </button>
      ))}
    </nav>
  );
}
