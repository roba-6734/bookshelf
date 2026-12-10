import type { CSSProperties } from 'react';
import type { Book } from '../../data/types';
import { SpineLettering, useSpinePhoto } from './Spine';
import { layoutSpine, useFontsReady } from './spineLayout';
import styles from './Spine.module.css';

type PreviewBook = Pick<Book, 'title' | 'author' | 'pageCount' | 'coverAspect' | 'spineColor' | 'spineTextColor'> &
  Partial<Pick<Book, 'spinePhotoId' | 'spinePhotoAspect'>>;

/** A spine as it will stand on the shelf, for the add flow. Not interactive. */
export function SpinePreview({ book, scale = 1, photoUrl }: { book: PreviewBook; scale?: number; photoUrl?: string }) {
  useFontsReady();
  const stored = useSpinePhoto(photoUrl ? undefined : book.spinePhotoId);
  const photo = photoUrl ? { backgroundImage: `url(${photoUrl})` } : stored;
  const hasPhoto = !!(photoUrl || book.spinePhotoId);
  const layout = layoutSpine(book as Book, scale);
  const style = {
    '--spine-w': `${layout.width}px`,
    '--spine-h': `${layout.height}px`,
    '--spine-bg': book.spineColor,
    '--spine-fg': book.spineTextColor,
    '--spine-scale': scale,
    cursor: 'default',
    ...photo,
  } as CSSProperties;
  return (
    <div className={styles.spine} style={style} aria-hidden="true" data-photo={hasPhoto ? '' : undefined}>
      {!hasPhoto && <SpineLettering layout={layout} />}
    </div>
  );
}
