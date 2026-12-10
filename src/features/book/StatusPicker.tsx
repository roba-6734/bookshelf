import { useEffect, useId, useState } from 'react';
import { STATUS_LABELS } from '../../data/status';
import type { ReadingStatus } from '../../data/types';
import styles from './StatusPicker.module.css';

const ORDER: ReadingStatus[] = ['to-read', 'reading', 'read'];

/** To read, Reading, Read: three radios drawn as one segmented control. */
export function StatusPicker({ value, onChange }: { value: ReadingStatus; onChange: (s: ReadingStatus) => void }) {
  const name = useId();
  // Show the choice at once; the stored value catches up a moment later.
  const [local, setLocal] = useState(value);
  useEffect(() => setLocal(value), [value]);
  return (
    <fieldset className={styles.picker}>
      <legend className="visually-hidden">Reading status</legend>
      {ORDER.map((s) => (
        <label key={s} className={styles.option}>
          <input
            type="radio"
            name={name}
            value={s}
            checked={local === s}
            onChange={() => {
              setLocal(s);
              onChange(s);
            }}
          />
          <span>{STATUS_LABELS[s]}</span>
        </label>
      ))}
    </fieldset>
  );
}
