import { animate } from 'motion/react';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { useBook } from '../../data/hooks';
import { library } from '../../data/library';
import type { Book } from '../../data/types';
import { layoutSpine, useSpineScale } from '../shelf/spineLayout';
import type { BookPhase } from './BookLayer';
import { BookFlight } from './BookFlight';
import { bookGeometry, type BookGeometry } from './geometry';
import { NotesPage } from './NotesPage';
import { deleteAfterClose } from './deleteBook';
import { TitlePage } from './TitlePage';
import { trapTab } from '../../ui/trapTab';
import styles from './OpenBook.module.css';

interface Props {
  bookId: string;
  phase: BookPhase;
  animateFromShelf: boolean;
  onOpened: () => void;
  onClosed: () => void;
  requestClose: () => void;
}

const EASE_OUT = [0.2, 0.7, 0.2, 1] as const;
/** Dev only: localStorage.slowmo = '8' plays the sequence 8× slower, to inspect it. */
const d = (seconds: number) =>
  import.meta.env.DEV ? seconds * (Number(localStorage.getItem('slowmo')) || 1) : seconds;
const EASE_IN_OUT = [0.45, 0, 0.25, 1] as const;

const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const spineButton = (id: string) => document.querySelector<HTMLElement>(`[data-book-id="${id}"] button`);

function useGeometry(): BookGeometry {
  const [g, setG] = useState(() => bookGeometry(innerWidth, innerHeight));
  useEffect(() => {
    const on = () => setG(bookGeometry(innerWidth, innerHeight));
    addEventListener('resize', on);
    return () => removeEventListener('resize', on);
  }, []);
  return g;
}

/** Loads the cover as an object URL and waits until it has decoded. */
function useDecodedCover(book: Book | null | undefined) {
  const [state, setState] = useState<{ url?: string; ready: boolean }>({ ready: false });
  useEffect(() => {
    if (!book) return;
    let url: string | undefined;
    let live = true;
    void (async () => {
      const cover = book.coverBlobId ? await library.getCover(book.coverBlobId) : undefined;
      if (cover && live) {
        url = URL.createObjectURL(cover.blob);
        const img = new Image();
        img.src = url;
        await img.decode().catch(() => undefined);
      }
      if (live) setState({ url, ready: true });
    })();
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [book?.coverBlobId]); // eslint-disable-line react-hooks/exhaustive-deps
  return state;
}

export function OpenBook({ bookId, phase, animateFromShelf, onOpened, onClosed, requestClose }: Props) {
  const book = useBook(bookId);
  const geometry = useGeometry();
  const shelfScale = useSpineScale();
  const cover = useDecodedCover(book);

  const layerRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const running = useRef<Promise<void>>(Promise.resolve());
  const started = useRef(false);

  // Measured from the shelf once, when the book is picked.
  const [flight, setFlight] = useState<{ thickness: number; scale: number } | null>(null);

  const ready = book !== undefined && cover.ready;
  const spine = book ? layoutSpine(book, shelfScale) : undefined;

  /** Pose that puts the box's spine face exactly over the spine on the shelf. */
  const shelfPose = (rect: DOMRect) => {
    const c = geometry.closed;
    return {
      x: rect.left + rect.width / 2 - c.left,
      y: rect.top + rect.height / 2 - (c.top + c.height / 2),
      scale: rect.height / c.height,
      rotateY: 90,
    };
  };

  // Decide, once data is ready, whether this opening flies or fades.
  useLayoutEffect(() => {
    if (!ready || started.current || phase !== 'opening') return;
    started.current = true;
    const rect = spineButton(bookId)?.getBoundingClientRect();
    if (book && animateFromShelf && rect && !prefersReducedMotion()) {
      const c = geometry.closed;
      setFlight({ thickness: (rect.width * c.height) / rect.height, scale: c.height / rect.height });
    } else {
      running.current = fadeIn();
    }
    dialogRef.current?.focus({ preventScroll: true });
  });

  // Once the flying book is mounted, place it on the shelf and play the opening.
  useLayoutEffect(() => {
    if (!flight || phase !== 'opening' || !boxRef.current) return;
    const rect = spineButton(bookId)?.getBoundingClientRect();
    if (!rect) return;
    const box = boxRef.current;
    const board = boardRef.current!;
    animate(box, shelfPose(rect), { duration: 0 });
    animate(board, { rotateY: 0 }, { duration: 0 });
    running.current = playOpen();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flight]);

  useEffect(() => {
    if (phase !== 'closing') return;
    running.current = running.current.then(playClose);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  async function fadeIn() {
    const targets = [dialogRef.current!, backdropRef.current!];
    await animate(targets, { opacity: [0, 1] }, { duration: d(0.2), ease: 'linear' });
    finishOpen();
  }

  function finishOpen() {
    onOpened();
    // Start screen readers at the title, unless you've already gone somewhere
    // inside the book (say, started typing a note while it was still opening).
    const active = document.activeElement;
    const dialog = dialogRef.current;
    if (!dialog?.contains(active) || active === dialog) headingRef.current?.focus({ preventScroll: true });
  }

  async function playOpen() {
    const box = boxRef.current!;
    const board = boardRef.current!;
    const dialog = dialogRef.current!;
    const backdrop = backdropRef.current!;
    // 1. Off the shelf, towards you.
    animate(backdrop, { opacity: [0, 1] }, { duration: d(0.4), ease: 'linear' });
    await animate(box, { x: 0, y: 0, scale: 1 }, { duration: d(0.42), ease: EASE_OUT });
    // 2. Turn it to show the cover.
    await animate(box, { rotateY: 0 }, { duration: d(0.34), ease: EASE_IN_OUT });
    if (geometry.mode === 'spread') {
      // 3. Open the front board into a spread.
      await animate(board, { rotateY: -180 }, { duration: d(0.52), ease: EASE_IN_OUT });
      dialog.style.opacity = '1';
      await animate(box, { opacity: 0 }, { duration: d(0.18), ease: 'linear' });
    } else {
      // On a phone the open book is the whole screen: the cover gives way to the page.
      animate(box, { opacity: 0, scale: 1.06 }, { duration: d(0.24), ease: 'linear' });
      await animate(dialog, { opacity: [0, 1] }, { duration: d(0.24), ease: 'linear' });
    }
    box.style.visibility = 'hidden';
    finishOpen();
  }

  async function playClose() {
    const dialog = dialogRef.current;
    const backdrop = backdropRef.current;
    const box = boxRef.current;
    const board = boardRef.current;
    const rect = spineButton(bookId)?.getBoundingClientRect();
    if (!dialog || !backdrop) return onClosed();

    if (!box || !board || !rect || !flight || prefersReducedMotion()) {
      await animate([dialog, backdrop], { opacity: 0 }, { duration: d(0.2), ease: 'linear' });
      return onClosed();
    }
    box.style.visibility = 'visible';
    if (geometry.mode === 'spread') {
      animate(box, { x: 0, y: 0, scale: 1, rotateY: 0 }, { duration: 0 });
      animate(board, { rotateY: -180 }, { duration: 0 });
      await animate(box, { opacity: [0, 1] }, { duration: d(0.14), ease: 'linear' });
      dialog.style.opacity = '0';
      await animate(board, { rotateY: 0 }, { duration: d(0.44), ease: EASE_IN_OUT });
    } else {
      animate(box, { x: 0, y: 0, scale: 1.06, rotateY: 0 }, { duration: 0 });
      animate(board, { rotateY: 0 }, { duration: 0 });
      animate(dialog, { opacity: 0 }, { duration: d(0.22), ease: 'linear' });
      await animate(box, { opacity: [0, 1], scale: 1 }, { duration: d(0.22), ease: 'linear' });
    }
    await animate(box, { rotateY: 90 }, { duration: d(0.3), ease: EASE_IN_OUT });
    const { rotateY: _r, ...back } = shelfPose(rect);
    animate(backdrop, { opacity: 0 }, { duration: d(0.38), ease: 'linear' });
    // Back into its slot from a little above; it lands, rebounds a touch, and settles on the ledge.
    const above = Math.min(14, rect.height * 0.06);
    await animate(box, { ...back, y: back.y - above }, { duration: d(0.38), ease: EASE_IN_OUT });
    await animate(
      box,
      { y: [back.y - above, back.y, back.y - above * 0.25, back.y] },
      { duration: d(0.34), times: [0, 0.45, 0.72, 1], ease: ['easeIn', 'easeOut', 'easeIn'] },
    );
    onClosed();
  }

  // While the book is still flying open, focus hasn't reached it yet: an Esc
  // pressed then (anywhere) still closes it. Once open, the book's own handler
  // below takes over, so forms inside it can claim Esc first.
  useEffect(() => {
    if (phase !== 'opening') return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      e.preventDefault();
      requestClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, requestClose]);

  // Keyboard: Esc closes; Tab stays inside the book.
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      requestClose();
      return;
    }
    trapTab(e, dialogRef.current);
  };

  const vars = {
    '--page-w': `${geometry.pageW}px`,
    '--page-h': `${geometry.pageH}px`,
    '--top': `${geometry.top}px`,
    '--gutter': `${geometry.gutterX}px`,
    '--board': book?.spineColor ?? 'var(--stack-enamel)',
  } as CSSProperties;

  const titleId = `book-title-${bookId}`;

  return (
    <div ref={layerRef} className={styles.layer} data-mode={geometry.mode} style={vars} onKeyDown={onKeyDown}>
      <div ref={backdropRef} className={styles.backdrop} onClick={requestClose} style={{ opacity: 0 }} />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={styles.spread}
        style={{ opacity: 0 }}
      >
        <button type="button" className={styles.close} onClick={requestClose}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3.5 3.5l9 9m0-9l-9 9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
          Close book
        </button>
        {book === null ? (
          <section className={`${styles.page} ${styles.missing}`}>
            <h2 id={titleId} ref={headingRef} tabIndex={-1}>
              This book isn’t on your shelf.
            </h2>
            <p>It may have been deleted. Close this page to go back to your shelf.</p>
          </section>
        ) : book ? (
          <>
            <section className={`${styles.page} ${styles.left}`} aria-label="About this book">
              <TitlePage
                book={book}
                coverUrl={cover.url}
                titleId={titleId}
                headingRef={headingRef}
                settled={phase === 'open'}
                onDelete={() => {
                  deleteAfterClose.request(book.id);
                  requestClose();
                }}
              />
            </section>
            <section className={`${styles.page} ${styles.right}`} aria-label="Notes">
              <NotesPage bookId={book.id} />
            </section>
          </>
        ) : null}
      </div>
      {flight && book && spine && (
        <BookFlight
          ref={boxRef}
          coverRef={boardRef}
          book={book}
          coverUrl={cover.url}
          closed={geometry.closed}
          thickness={flight.thickness}
          spine={spine}
          spineScale={flight.scale}
        />
      )}
    </div>
  );
}
