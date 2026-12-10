import { animate, motion } from 'motion/react';
import { statusOf } from '../../data/status';
import { memo, useLayoutEffect, useRef, type CSSProperties, type Ref } from 'react';
import type { Book, ReadingStatus } from '../../data/types';
import type { SpineLayout } from './spineLayout';
import { arrivalStore } from '../add/arrivalStore';
import { useCoverUrl } from '../../data/hooks';
import styles from './Spine.module.css';

interface SpineProps {
  book: Book;
  layout: SpineLayout;
  dimmed: boolean;
  away: boolean;
  arriving: boolean;
  tabbable: boolean;
  layoutKey: string;
  buttonRef: Ref<HTMLButtonElement>;
  onOpen: (id: string) => void;
  onFocus: (id: string) => void;
}

const SORT_SPRING = { type: 'spring', bounce: 0, duration: 0.45 } as const;

/*
 * The one celebratory moment: a new book slides in from the right, leaning a
 * little, and settles upright in its place while its neighbours make room.
 * With reduced motion, MotionConfig drops the transforms and it fades in.
 */
const ARRIVE_FROM = { x: 160, rotate: 5, opacity: 0 };
const ARRIVE_TO = { x: 0, rotate: 0, opacity: 1 };
const ARRIVE_SPRING = { type: 'spring', bounce: 0.3, visualDuration: 0.6 } as const;

/*
 * Weight: a book that changes place on a re-sort lifts a little off the ledge,
 * travels, and settles with a small bounce, instead of gliding flat.
 */
const LIFT = { y: [0, -10, 0, -2, 0] };
const LIFT_TIMING = { duration: 0.55, times: [0, 0.32, 0.7, 0.85, 1], ease: 'easeOut' as const };
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Lifts the book when a re-sort moves it. Its untransformed place (offsetLeft
 * and offsetTop ignore the FLIP transform) is compared before and after.
 */
function useLiftOnMove(ref: React.RefObject<HTMLDivElement | null>, layoutKey: string, arriving: boolean) {
  const last = useRef<{ key: string; x: number; y: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current?.parentElement;
    if (!el) return;
    const now = { key: layoutKey, x: el.offsetLeft, y: el.offsetTop };
    const before = last.current;
    last.current = now;
    if (!before || before.key === layoutKey || arriving || reducedMotion()) return;
    if (before.x !== now.x || before.y !== now.y) animate(ref.current!, LIFT, LIFT_TIMING);
  });
}

function landed(id: string) {
  arrivalStore.done(id);
}

export const Spine = memo(function Spine({
  book,
  layout,
  dimmed,
  away,
  arriving,
  tabbable,
  layoutKey,
  buttonRef,
  onOpen,
  onFocus,
}: SpineProps) {
  const liftRef = useRef<HTMLDivElement>(null);
  useLiftOnMove(liftRef, layoutKey, arriving);
  const style = {
    '--spine-w': `${layout.width}px`,
    '--spine-h': `${layout.height}px`,
    '--spine-bg': book.spineColor,
    '--spine-fg': book.spineTextColor,
    // how far the book reaches back into the shelf: its cover's width
    '--spine-d': `${Math.round(layout.height * (book.coverAspect ?? 0.66))}px`,
  } as CSSProperties;

  const status = statusOf(book);
  const photo = useSpinePhoto(book.spinePhotoId);
  return (
    <motion.li
      className={styles.slot}
      style={arriving ? { ...style, originY: 1 } : style}
      layout="position"
      layoutDependency={layoutKey}
      transition={SORT_SPRING}
      {...(arriving && {
        initial: ARRIVE_FROM,
        animate: ARRIVE_TO,
        transition: { ...SORT_SPRING, default: ARRIVE_SPRING, opacity: { duration: 0.3 } },
        onAnimationComplete: () => landed(book.id),
      })}
      data-book-id={book.id}
      data-dimmed={dimmed || undefined}
      data-away={away || undefined}
    >
      <div ref={liftRef} className={styles.lift}>
        {/* The book in hand: it tilts as a whole, top edge and all. A <button>
            flattens 3D children, so the top edge is the button's sibling. */}
        <div className={styles.book} data-part="book">
          <span className={styles.head} data-part="head" aria-hidden="true" />
          {status === 'reading' && <span className={styles.bookmark} aria-hidden="true" />}
          <button
            ref={buttonRef}
            type="button"
            className={styles.spine}
            data-dimmed={dimmed || undefined}
            data-away={away || undefined}
            tabIndex={tabbable ? 0 : -1}
            aria-label={`${book.title} by ${book.author}${STATUS_SUFFIX[status]}${dimmed ? ', not a match' : ''}`}
            onClick={() => onOpen(book.id)}
            onFocus={() => onFocus(book.id)}
            data-spine
            data-photo={book.spinePhotoId ? '' : undefined}
            style={photo}
          >
            <span className={styles.sheen} data-part="sheen" aria-hidden="true" />
            {!book.spinePhotoId && <SpineLettering layout={layout} />}
          </button>
        </div>
      </div>
    </motion.li>
  );
});

/** The real spine, photographed, as the spine's background (its own lettering included). */
export function useSpinePhoto(id: string | undefined): CSSProperties | undefined {
  const url = useCoverUrl(id);
  return url ? { backgroundImage: `url(${url})` } : undefined;
}

/** The title and surname on a spine, as fitted by layoutSpine. */
/** Read is the default, so only the other two are spoken. */
const STATUS_SUFFIX: Record<ReadingStatus, string> = { read: '', reading: ', reading', 'to-read': ', to read' };

export function SpineLettering({ layout }: { layout: SpineLayout }) {
  const { title, author } = layout;
  return (
    <>
      <span
        className={styles.title}
        data-truncated={title.truncated || undefined}
        style={{
          fontSize: `${title.size}px`,
          fontStretch: `${title.stretch}%`,
          maxHeight: `${layout.titleLength}px`,
        }}
        aria-hidden="true"
      >
        {title.lines.map((line, i) => (
          <span key={i} className={styles.line}>
            {line}
          </span>
        ))}
      </span>
      <span
        className={styles.author}
        style={{
          fontSize: `${author.size}px`,
          fontStretch: `${author.stretch}%`,
          maxHeight: author.length ? `${author.length + 1}px` : undefined,
        }}
        aria-hidden="true"
      >
        {author.text}
      </span>
    </>
  );
}
