import { useMemo, useRef } from 'react';
import type { Anchor, Step } from '../../lib/arrange';
import type { Book } from '../../data/types';
import { layoutSpine, useFontsReady, useSpineScale } from './spineLayout';
import { Candle, Plant } from './Decor';
import { Spine } from './Spine';
import { useShelfDrag } from './useShelfDrag';
import { useShelfKeyboard } from './useShelfKeyboard';
import { useSpineTilt } from './useSpineTilt';
import styles from './Shelf.module.css';

interface ShelfProps {
  books: Book[];
  /** Ids that match the search; undefined when not searching. */
  matches: Set<string> | undefined;
  layoutKey: string;
  /** The book that is open or in flight: its place on the shelf stays empty. */
  offShelfId: string | null;
  /** A book just added: it slides into its place. */
  arrivingId: string | null;
  onOpen: (id: string) => void;
  /** Your own order: books can be dragged, or moved with Alt and the arrow keys. */
  arrange?: {
    step: (id: string, visible: readonly string[], dir: Step) => void;
    drop: (id: string, anchor: Anchor) => void;
  };
}

export function Shelf({ books, matches, layoutKey, offShelfId, arrivingId, onOpen, arrange }: ShelfProps) {
  const fontsReady = useFontsReady();
  const scale = useSpineScale();
  const layouts = useMemo(
    () => new Map(books.map((b) => [b.id, layoutSpine(b, scale)])),
    // fontsReady: re-measure with the real font once it has loaded
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [books, scale, fontsReady],
  );
  const navigable = useMemo(
    () => books.filter((b) => !matches || matches.has(b.id)).map((b) => b.id),
    [books, matches],
  );
  const { activeId, setActiveId, register, onKeyDown } = useShelfKeyboard(
    navigable,
    arrange && ((id, dir) => arrange.step(id, navigable, dir)),
  );
  const tilt = useSpineTilt();
  const listRef = useRef<HTMLUListElement>(null);
  useShelfDrag(listRef, !!arrange, (id, anchor) => arrange?.drop(id, anchor));

  return (
    <div className={styles.stack}>
      <ul
        ref={listRef}
        className={styles.rows}
        aria-label="Bookshelf"
        aria-describedby="shelf-keys"
        data-arranging={arrange ? '' : undefined}
        onKeyDown={onKeyDown}
        {...tilt}
      >
        <li className={`${styles.decor} ${styles.plant}`} aria-hidden="true">
          <Plant />
        </li>
        {books.map((b) => (
          <Spine
            key={b.id}
            book={b}
            layout={layouts.get(b.id)!}
            dimmed={!!matches && !matches.has(b.id)}
            away={b.id === offShelfId}
            arriving={b.id === arrivingId}
            tabbable={b.id === activeId}
            layoutKey={layoutKey}
            buttonRef={register(b.id)}
            onOpen={onOpen}
            onFocus={setActiveId}
          />
        ))}
        <li className={`${styles.decor} ${styles.candle}`} aria-hidden="true">
          <Candle />
        </li>
      </ul>
      <p id="shelf-keys" className="visually-hidden">
        Use the arrow keys to move between books, and Enter to open one.
        {arrange && ' To move the focused book, hold Alt and press Left or Right.'}
      </p>
    </div>
  );
}

export function EmptyShelf({ onAdd }: { onAdd: () => void }) {
  return (
    <div className={styles.stack}>
      <div className={`${styles.rows} ${styles.emptyRow}`}>
        <div className={`${styles.decor} ${styles.plant}`} aria-hidden="true">
          <Plant />
        </div>
        <div className={styles.emptyCopy}>
          <p className={styles.emptyText}>Your shelf is empty.</p>
          <button type="button" className={styles.primary} onClick={onAdd} data-add-book>
            Add your first book
          </button>
        </div>
        <div className={`${styles.decor} ${styles.candle}`} aria-hidden="true">
          <Candle />
        </div>
      </div>
    </div>
  );
}
