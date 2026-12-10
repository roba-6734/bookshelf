import { motion } from 'motion/react';
import { memo, type CSSProperties, type Ref } from 'react';
import type { Book } from '../../data/types';
import type { SpineLayout } from './spineLayout';
import { arrivalStore } from '../add/arrivalStore';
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
  const style = {
    '--spine-w': `${layout.width}px`,
    '--spine-h': `${layout.height}px`,
    '--spine-bg': book.spineColor,
    '--spine-fg': book.spineTextColor,
  } as CSSProperties;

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
    >
      <button
        ref={buttonRef}
        type="button"
        className={styles.spine}
        data-dimmed={dimmed || undefined}
        data-away={away || undefined}
        tabIndex={tabbable ? 0 : -1}
        aria-label={`${book.title} by ${book.author}${dimmed ? ', not a match' : ''}`}
        onClick={() => onOpen(book.id)}
        onFocus={() => onFocus(book.id)}
      >
        <SpineLettering layout={layout} />
      </button>
    </motion.li>
  );
});

/** The title and surname on a spine, as fitted by layoutSpine. */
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
