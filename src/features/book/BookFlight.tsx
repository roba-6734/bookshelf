import { forwardRef, type CSSProperties } from 'react';
import type { Book } from '../../data/types';
import type { SpineLayout } from '../shelf/spineLayout';
import styles from './BookFlight.module.css';

interface Props {
  book: Book;
  coverUrl: string | undefined;
  /** The closed book's size and place, cover facing you. */
  closed: { left: number; top: number; width: number; height: number };
  /** Depth of the book at this size, px. */
  thickness: number;
  /** The shelf's spine layout, and how much bigger the flying book is than it. */
  spine: SpineLayout;
  spineScale: number;
  coverRef: React.Ref<HTMLDivElement>;
}

/**
 * The book as an object: a box whose left face is the spine and whose front
 * board swings open on its left edge. Only transforms and opacity animate.
 *
 *   rotateY(90deg)  -> spine faces you (as on the shelf)
 *   rotateY(0)      -> cover faces you
 *   board rotateY(-180deg) -> open, endpaper on the left, first page on the right
 */
export const BookFlight = forwardRef<HTMLDivElement, Props>(function BookFlight(
  { book, coverUrl, closed, thickness, spine, spineScale, coverRef },
  ref,
) {
  const style = {
    left: closed.left,
    top: closed.top,
    width: closed.width,
    height: closed.height,
    '--t': `${thickness}px`,
    '--board': book.spineColor,
    '--board-fg': book.spineTextColor,
  } as CSSProperties;

  return (
    <div ref={ref} className={styles.book} style={style} aria-hidden="true">
      <div className={styles.pages} />
      <div className={styles.spine}>
        <span
          className={styles.spineTitle}
          style={{
            fontSize: spine.title.size * spineScale,
            fontStretch: `${spine.title.stretch}%`,
            maxHeight: spine.titleLength * spineScale,
          }}
        >
          {spine.title.lines.map((l, i) => (
            <span key={i}>{l}</span>
          ))}
        </span>
        <span
          className={styles.spineAuthor}
          style={{ fontSize: spine.author.size * spineScale, fontStretch: `${spine.author.stretch}%` }}
        >
          {spine.author.text}
        </span>
      </div>
      <div ref={coverRef} className={styles.board}>
        <div className={styles.front}>
          {coverUrl ? (
            <img src={coverUrl} alt="" />
          ) : !book.coverBlobId ? (
            <span className={styles.cloth} style={{ color: book.spineTextColor }}>
              {book.title}
            </span>
          ) : null}
        </div>
        <div className={styles.inside} />
      </div>
    </div>
  );
});
