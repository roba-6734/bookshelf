import { useRef } from 'react';
import { formatDay } from '../../lib/dates';
import styles from './DateSlip.module.css';

type Field = 'dateStarted' | 'dateFinished';

interface Props {
  started?: string;
  finished?: string;
  onChange: (changes: Partial<Record<Field, string | undefined>>) => void;
}

/** The library date-due slip, with the reading dates stamped on it. */
export function DateSlip({ started, finished, onChange }: Props) {
  return (
    <div className={styles.slip}>
      <p className={styles.heading}>Read</p>
      <dl className={styles.rows}>
        <StampRow label="Started" value={started} tilt={-1.2} onChange={(v) => onChange({ dateStarted: v })} />
        <StampRow label="Finished" value={finished} tilt={0.9} onChange={(v) => onChange({ dateFinished: v })} />
      </dl>
    </div>
  );
}

function StampRow({
  label,
  value,
  tilt,
  onChange,
}: {
  label: string;
  value?: string;
  tilt: number;
  onChange: (v: string | undefined) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const shown = formatDay(value);
  const open = () => {
    const el = input.current;
    if (!el) return;
    try {
      el.showPicker();
    } catch {
      el.focus();
    }
  };
  return (
    <div className={styles.row}>
      <dt>{label}</dt>
      <dd>
        <button
          type="button"
          className={styles.stamp}
          data-empty={!shown || undefined}
          style={{ rotate: shown ? `${tilt}deg` : undefined }}
          onClick={open}
          aria-label={shown ? `${label} ${shown}. Change date` : `Add the date you ${label.toLowerCase()}`}
        >
          {shown ?? 'Add date'}
        </button>
        <input
          ref={input}
          type="date"
          className={styles.picker}
          tabIndex={-1}
          aria-hidden="true"
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value || undefined)}
        />
      </dd>
    </div>
  );
}
