import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { useQuotes } from '../../data/hooks';
import { library } from '../../data/library';
import { PagePhoto } from './PagePhoto';
import styles from './QuoteList.module.css';

/** Quotes are their own entries (text + page), shown as pulled quotes. */
export function QuoteList({ bookId }: { bookId: string }) {
  const quotes = useQuotes(bookId);
  const [adding, setAdding] = useState(false);
  const addButton = useRef<HTMLButtonElement>(null);
  const headingId = useId();
  // When the form closes, focus returns to "Add quote" (not to the page).
  const wasAdding = useRef(false);
  useEffect(() => {
    if (wasAdding.current && !adding) addButton.current?.focus();
    wasAdding.current = adding;
  }, [adding]);

  return (
    <section className={styles.quotes} aria-labelledby={headingId}>
      <h3 id={headingId} className={styles.heading}>
        Quotes
      </h3>
      {quotes && quotes.length > 0 && (
        <ul className={styles.list}>
          {quotes.map((q) => (
            <li key={q.id} className={styles.quote}>
              <figure>
                <blockquote>{q.text}</blockquote>
                {q.page != null && <figcaption>p. {q.page}</figcaption>}
              </figure>
              <button
                type="button"
                className={styles.remove}
                aria-label={`Remove quote “${q.text.slice(0, 40)}${q.text.length > 40 ? '…' : ''}”`}
                onClick={() => void library.deleteQuote(q.id)}
              >
                <svg viewBox="0 0 10 10" aria-hidden="true">
                  <path d="M2 2l6 6m0-6L2 8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      )}
      {adding ? (
        <QuoteForm
          bookId={bookId}
          onDone={() => setAdding(false)}
        />
      ) : (
        <button ref={addButton} type="button" className={styles.addButton} onClick={() => setAdding(true)}>
          Add quote
        </button>
      )}
    </section>
  );
}

function QuoteForm({ bookId, onDone }: { bookId: string; onDone: () => void }) {
  const [text, setText] = useState('');
  const [page, setPage] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    const n = Number.parseInt(page, 10);
    await library.putQuote({
      id: crypto.randomUUID(),
      bookId,
      text: text.trim(),
      page: Number.isFinite(n) && n > 0 ? n : undefined,
      createdAt: new Date().toISOString(),
    });
    onDone();
  };
  return (
    <form className={styles.form} onSubmit={submit} onKeyDown={(e) => e.key === 'Escape' && (e.stopPropagation(), onDone())}>
      <PagePhoto
        onUse={(found, foundPage) => {
          setText((t) => (t.trim() ? `${t.trim()} ${found}` : found));
          if (foundPage) setPage(String(foundPage));
        }}
      />
      <label className={styles.field}>
        <span>Quote</span>
        <textarea autoFocus rows={3} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <label className={`${styles.field} ${styles.page}`}>
        <span>Page</span>
        <input inputMode="numeric" pattern="[0-9]*" value={page} onChange={(e) => setPage(e.target.value)} />
      </label>
      <div className={styles.actions}>
        <button type="submit" className={styles.save} disabled={!text.trim()}>
          Save quote
        </button>
        <button type="button" className={styles.cancel} onClick={onDone}>
          Cancel
        </button>
      </div>
    </form>
  );
}
