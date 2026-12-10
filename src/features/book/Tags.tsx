import { useState } from 'react';
import styles from './Tags.module.css';

/** Tags as plain words. Enter or comma adds; the × removes. */
export function Tags({ tags, onChange }: { tags: string[]; onChange: (tags: string[]) => void }) {
  const [draft, setDraft] = useState('');
  const add = () => {
    const next = draft
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter((t) => t && !tags.includes(t));
    if (next.length) onChange([...tags, ...new Set(next)]);
    setDraft('');
  };
  return (
    <div className={styles.tags}>
      <ul className={styles.list} aria-label="Tags">
        {tags.map((t) => (
          <li key={t} className={styles.tag}>
            {t}
            <button
              type="button"
              className={styles.remove}
              aria-label={`Remove tag ${t}`}
              onClick={() => onChange(tags.filter((x) => x !== t))}
            >
              <svg viewBox="0 0 10 10" aria-hidden="true">
                <path d="M2 2l6 6m0-6L2 8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
              </svg>
            </button>
          </li>
        ))}
      </ul>
      <label className={styles.add}>
        <span className="visually-hidden">Add a tag</span>
        <input
          value={draft}
          placeholder="Add tag"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault();
              add();
            }
          }}
          onBlur={add}
          enterKeyHint="done"
          autoCapitalize="none"
        />
      </label>
    </div>
  );
}
