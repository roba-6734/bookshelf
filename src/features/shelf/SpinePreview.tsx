import type { CSSProperties } from 'react';
import type { Book } from '../../data/types';
import { SpineLettering } from './Spine';
import { layoutSpine, useFontsReady } from './spineLayout';
import styles from './Spine.module.css';

type PreviewBook = Pick<Book, 'title' | 'author' | 'pageCount' | 'coverAspect' | 'spineColor' | 'spineTextColor'>;

/** A spine as it will stand on the shelf, for the add flow. Not interactive. */
export function SpinePreview({ book, scale = 1 }: { book: PreviewBook; scale?: number }) {
  useFontsReady();
  const layout = layoutSpine(book as Book, scale);
  const style = {
    '--spine-w': `${layout.width}px`,
    '--spine-h': `${layout.height}px`,
    '--spine-bg': book.spineColor,
    '--spine-fg': book.spineTextColor,
    '--spine-scale': scale,
    cursor: 'default',
  } as CSSProperties;
  return (
    <div className={styles.spine} style={style} aria-hidden="true">
      <SpineLettering layout={layout} />
    </div>
  );
}
