import { useEffect, useMemo, useState } from 'react';
import { useLocation, useMatch, useNavigate } from 'react-router';
import { useArrival } from '../add/arrivalStore';
import { useOffShelfId } from '../book/openBookStore';
import { useBooks, useShelves } from '../../data/hooks';
import { library } from '../../data/library';
import { isUserShelf } from '../../data/shelves';
import { isStatus, STATUSES, STATUS_LABELS, statusOf } from '../../data/status';
import type { ReadingStatus } from '../../data/types';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { toast } from '../../ui/toast';
import { useMediaQuery } from '../../ui/useMediaQuery';
import { matchesQuery } from '../../lib/search';
import { place, sameOrder, stepAnchor, type Anchor } from '../../lib/arrange';
import { sortBooks } from '../../lib/sort';
import { EmptyShelf, Shelf } from './Shelf';
import { LibraryFooter } from './LibraryFooter';
import { ShelfTabs, ShelfToolbar, SortControl } from './ShelfToolbar';
import { useBackupReminder } from './useBackupReminder';
import { useShelfParams } from './useShelfParams';
import styles from './ShelfPage.module.css';

const plural = (n: number) => (n === 1 ? '1 book' : `${n} books`);

const STATUS_COUNT: Record<ReadingStatus, (n: number) => string> = {
  read: (n) => `${plural(n)} read.`,
  reading: (n) => `${plural(n)} you’re reading.`,
  'to-read': (n) => `${plural(n)} to read.`,
};

const STATUS_EMPTY: Record<ReadingStatus, string> = {
  read: 'No finished books yet. When you finish one, open it and set it to Read.',
  reading: 'Nothing on the go. Open a book and set it to Reading.',
  'to-read': 'No books waiting. Add a book and choose To read.',
};

export function ShelfPage() {
  const books = useBooks();
  const navigate = useNavigate();
  const { sort, query, shelf: shelfParam, setSort, setQuery, setShelf } = useShelfParams();
  const userShelves = (useShelves() ?? []).filter(isUserShelf);
  // An unknown ?shelf= (deleted, or a stale link) shows everything.
  const shelf = userShelves.find((s) => s.id === shelfParam);
  // ?shelf=read|reading|to-read filters by reading status instead
  const status = isStatus(shelfParam) ? shelfParam : undefined;
  const tabs = useMemo(
    () => [...STATUSES.map((s) => ({ id: s, name: STATUS_LABELS[s] })), ...userShelves],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userShelves.map((s) => s.id + s.name).join()],
  );
  const [removing, setRemoving] = useState(false);

  const arrival = useArrival();
  // A book just added waits off the shelf until the add sheet has gone.
  const waiting = arrival && !arrival.ready ? arrival.id : null;
  const sorted = useMemo(
    () =>
      books
        ? sortBooks(
            books.filter(
              (b) =>
                b.id !== waiting &&
                (!shelf || b.shelfIds.includes(shelf.id)) &&
                (!status || statusOf(b) === status),
            ),
            sort,
          )
        : [],
    [books, sort, waiting, shelf, status],
  );
  const arrived = arrival?.ready ? books?.find((b) => b.id === arrival.id) : undefined;

  // Bring the new book into view and put focus on it, where Enter opens it.
  const arrivedId = arrived?.id;
  const [announce, setAnnounce] = useState('');
  useEffect(() => {
    if (!arrived) return;
    setAnnounce(`Added ${arrived.title} to your shelf.`);
    const t = setTimeout(() => setAnnounce(''), 6000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arrivedId]);
  useEffect(() => {
    if (!arrivedId) return;
    const raf = requestAnimationFrame(() => {
      const spine = document.querySelector<HTMLButtonElement>(`[data-book-id="${arrivedId}"] button`);
      if (!spine) return;
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      spine.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
      spine.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(raf);
  }, [arrivedId]);
  const matches = useMemo(
    () => (query.trim() ? new Set(sorted.filter((b) => matchesQuery(b, query)).map((b) => b.id)) : undefined),
    [sorted, query],
  );
  // In your own order a move changes no key above, so the order itself is part of it.
  const layoutKey = `${sort}|${shelf?.id ?? status ?? ''}|${sorted.length}${
    sort === 'mine' ? `|${sorted.map((b) => b.id).join()}` : ''
  }`;
  const arrange = useMemo(() => {
    if (sort !== 'mine' || !books) return undefined;
    const move = (id: string, anchor: Anchor) => {
      const full = sortBooks(books, 'mine').map((b) => b.id);
      const next = place(full, id, anchor);
      if (sameOrder(full, next)) return;
      const shown = new Set(sorted.map((b) => b.id));
      const visible = next.filter((x) => shown.has(x));
      const title = books.find((b) => b.id === id)?.title ?? 'Book';
      setAnnounce(`Moved ${title} to place ${visible.indexOf(id) + 1} of ${visible.length}.`);
      void library.arrangeBooks(next);
    };
    return {
      drop: move,
      step: (id: string, visible: readonly string[], dir: 1 | -1) => {
        const anchor = stepAnchor(visible, id, dir);
        if (anchor) move(id, anchor);
        else setAnnounce(dir === 1 ? 'Already at the end.' : 'Already at the start.');
      },
    };
  }, [sort, books, sorted]);
  const coarse = useMediaQuery('(pointer: coarse)');
  const { search } = useLocation();
  const offShelf = useOffShelfId();
  // Keep ?sort and ?q in the book's URL, so the shelf behind doesn't re-sort.
  const openBook = useMemo(
    () => (id: string) => navigate({ pathname: `/book/${id}`, search }, { state: { fromShelf: true } }),
    [navigate, search],
  );
  const adding = !!useMatch('/add');
  const yearOpen = !!useMatch('/year/:year');
  const thisYear = new Date().getFullYear();
  const addBook = () => navigate({ pathname: '/add', search }, { state: { fromShelf: true } });
  const hasBooks = !!books && books.length > 0;
  useBackupReminder(books, offShelf === null && !adding && !arrival && !yearOpen);

  return (
    <div className={styles.page} inert={offShelf !== null || adding || yearOpen}>
      <header className={styles.header}>
        <ShelfToolbar
          query={query}
          onQuery={setQuery}
          onAdd={addBook}
          showSearch={hasBooks}
          bookCount={books?.length}
        />
      </header>
      <main>
        {books === undefined ? null : !hasBooks ? (
          <EmptyShelf onAdd={addBook} />
        ) : (
          <>
            <div className={styles.tabsRow}>
              <ShelfTabs tabs={tabs} value={shelf?.id ?? status ?? ''} onChange={setShelf} />
              <div className={styles.rowEnd}>
                <button
                  type="button"
                  className={styles.yearLink}
                  onClick={() => navigate(`/year/${thisYear}`, { state: { fromShelf: true } })}
                >
                  Your {thisYear}
                </button>
                <SortControl sort={sort} onSort={setSort} />
              </div>
            </div>
            <div className={styles.statusRow}>
              <p className={styles.status} aria-live="polite">
                {!matches ? (
                  shelf ? (
                    <>
                      {plural(sorted.length)} on {shelf.name}.{' '}
                      <button type="button" className={styles.textButton} onClick={() => setRemoving(true)}>
                        Remove this shelf
                      </button>
                    </>
                  ) : status && sorted.length > 0 ? (
                    STATUS_COUNT[status](sorted.length)
                  ) : null
                ) : matches.size === 0 ? (
                  <>
                    No books match “{query.trim()}”.{' '}
                    <button type="button" className={styles.textButton} onClick={() => setQuery('')}>
                      Clear search
                    </button>
                  </>
                ) : (
                  `${matches.size} of ${plural(sorted.length)} match`
                )}
                {sort === 'mine' && !matches && !shelf && !(status && sorted.length > 0) && (
                  <span className={styles.hint}>
                    {coarse
                      ? 'To move a book, press and hold it, then drag.'
                      : 'Drag books to arrange them, or hold Alt and press an arrow key.'}
                  </span>
                )}
              </p>
            </div>
            {status && sorted.length === 0 && <p className={styles.emptyShelf}>{STATUS_EMPTY[status]}</p>}
            {shelf && sorted.length === 0 && (
              <p className={styles.emptyShelf}>
                No books on {shelf.name} yet. Open a book and tick {shelf.name} under Shelves.
              </p>
            )}
            <Shelf
              books={sorted}
              matches={matches}
              layoutKey={layoutKey}
              offShelfId={offShelf}
              arrivingId={arrival?.ready ? arrival.id : null}
              onOpen={openBook}
              arrange={arrange}
            />
          </>
        )}
      </main>
      {books !== undefined && <LibraryFooter bookCount={books.length} />}
      <ConfirmDialog
        open={removing && !!shelf}
        title={shelf ? `Remove the ${shelf.name} shelf?` : ''}
        confirmLabel="Remove shelf"
        danger
        onConfirm={() => {
          const s = shelf!;
          setRemoving(false);
          setShelf('');
          void library.deleteShelf(s.id).then(() => toast.show(`Removed the ${s.name} shelf.`));
        }}
        onCancel={() => setRemoving(false)}
      >
        <p>The books on it stay in your library.</p>
      </ConfirmDialog>
      <p className="visually-hidden" role="status">
        {announce}
      </p>
    </div>
  );
}
