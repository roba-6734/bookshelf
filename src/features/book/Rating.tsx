import { useEffect, useId, useState } from 'react';
import type { Rating as RatingValue } from '../../data/types';
import styles from './Rating.module.css';

const STARS = [1, 2, 3, 4, 5] as const;

/** Five radios drawn as stars. Choosing the current rating again clears it. */
export function Rating({ value, onChange }: { value?: RatingValue; onChange: (v: RatingValue | undefined) => void }) {
  const name = useId();
  const [hover, setHover] = useState<number>();
  // Show the choice at once; the stored value catches up a moment later.
  const [local, setLocal] = useState(value);
  useEffect(() => setLocal(value), [value]);
  const choose = (v: RatingValue | undefined) => {
    setLocal(v);
    onChange(v);
  };
  const shown = hover ?? local ?? 0;
  return (
    <fieldset className={styles.rating} onMouseLeave={() => setHover(undefined)}>
      <legend className="visually-hidden">Rating</legend>
      {STARS.map((n) => (
        <label key={n} className={styles.star} data-on={n <= shown || undefined} onMouseEnter={() => setHover(n)}>
          <input
            type="radio"
            name={name}
            value={n}
            checked={local === n}
            onChange={() => choose(n)}
            onClick={() => local === n && choose(undefined)}
            className="visually-hidden"
          />
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 2.8l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.6l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z" />
          </svg>
          <span className="visually-hidden">{n === 1 ? '1 star' : `${n} stars`}</span>
        </label>
      ))}
      {!local && <span className={styles.hint}>Not rated</span>}
    </fieldset>
  );
}
