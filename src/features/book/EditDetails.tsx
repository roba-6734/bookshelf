import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { library } from '../../data/library';
import type { Book } from '../../data/types';
import controls from '../../ui/controls.module.css';
import styles from './EditDetails.module.css';

const int = (s: string) => {
  const n = Number.parseInt(s, 10);
  return Number.isFinite(n) && n > 0 ? n : undefined;
};

/** Title, author, year and pages, edited in place of the title block. */
export function EditDetails({ book, onDone }: { book: Book; onDone: () => void }) {
  const id = useId();
  const [title, setTitle] = useState(book.title);
  const [author, setAuthor] = useState(book.author);
  const [year, setYear] = useState(book.year ? String(book.year) : '');
  const [pages, setPages] = useState(book.pageCount ? String(book.pageCount) : '');
  const [error, setError] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // "Edit details" sits at the foot of the page; the form is at its head.
    const input = titleRef.current;
    input?.closest('section')?.scrollTo({ top: 0 });
    input?.focus({ preventScroll: true });
  }, []);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError(true);
      titleRef.current?.focus();
      return;
    }
    await library.updateBook(book.id, { title: title.trim(), author: author.trim(), year: int(year), pageCount: int(pages) });
    onDone();
  };

  return (
    <form
      className={styles.form}
      onSubmit={save}
      noValidate
      aria-label="Edit details"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation(); // cancel the edit, don't close the book
          onDone();
        }
      }}
    >
      <div className={`${controls.field} ${styles.wide}`}>
        <label htmlFor={`${id}-t`}>Title</label>
        <input
          ref={titleRef}
          id={`${id}-t`}
          value={title}
          aria-invalid={error || undefined}
          aria-describedby={error ? `${id}-err` : undefined}
          onChange={(e) => {
            setTitle(e.target.value);
            if (e.target.value.trim()) setError(false);
          }}
        />
        {error && (
          <span id={`${id}-err`} className={controls.error}>
            Add a title. It goes on the spine.
          </span>
        )}
      </div>
      <label className={`${controls.field} ${styles.wide}`}>
        Author
        <input value={author} onChange={(e) => setAuthor(e.target.value)} />
      </label>
      <label className={controls.field}>
        Year
        <input value={year} inputMode="numeric" onChange={(e) => setYear(e.target.value)} />
      </label>
      <label className={controls.field}>
        Pages
        <input value={pages} inputMode="numeric" onChange={(e) => setPages(e.target.value)} />
      </label>
      <div className={styles.actions}>
        <button type="submit" className={controls.primary}>
          Save details
        </button>
        <button type="button" className={controls.secondary} onClick={onDone}>
          Cancel
        </button>
      </div>
    </form>
  );
}
