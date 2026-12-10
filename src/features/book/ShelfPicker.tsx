import { useId, useState } from 'react';
import { library } from '../../data/library';
import { useShelves } from '../../data/hooks';
import { createShelf, isUserShelf } from '../../data/shelves';
import type { Book } from '../../data/types';
import styles from './ShelfPicker.module.css';

/** Which of your shelves this book stands on. Toggle one, or start a new shelf. */
export function ShelfPicker({ book }: { book: Book }) {
  const id = useId();
  const shelves = (useShelves() ?? []).filter(isUserShelf);
  const [draft, setDraft] = useState('');
  const on = new Set(book.shelfIds);

  const toggle = (shelfId: string) =>
    void library.updateBook(book.id, {
      shelfIds: on.has(shelfId) ? book.shelfIds.filter((s) => s !== shelfId) : [...book.shelfIds, shelfId],
    });

  const add = async () => {
    const name = draft.trim();
    setDraft('');
    if (!name) return;
    const shelf = await createShelf(name);
    if (!on.has(shelf.id)) await library.updateBook(book.id, { shelfIds: [...book.shelfIds, shelf.id] });
  };

  return (
    <div className={styles.picker} role="group" aria-labelledby={`${id}-l`}>
      <span id={`${id}-l`} className={styles.label}>
        Shelves
      </span>
      {shelves.map((s) => (
        <button
          key={s.id}
          type="button"
          className={styles.shelf}
          aria-pressed={on.has(s.id)}
          onClick={() => toggle(s.id)}
        >
          <svg viewBox="0 0 12 12" aria-hidden="true">
            <path d="M2.5 6.2l2.3 2.3 4.7-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
          {s.name}
        </button>
      ))}
      <label className={styles.add}>
        <span className="visually-hidden">New shelf</span>
        <input
          value={draft}
          placeholder="New shelf"
          enterKeyHint="done"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              void add();
            }
          }}
          onBlur={() => void add()}
        />
      </label>
    </div>
  );
}
