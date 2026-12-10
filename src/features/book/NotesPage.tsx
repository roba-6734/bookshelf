import { lazy, Suspense, useEffect, useState } from 'react';
import { useNote } from '../../data/hooks';
import type { SaveState } from '../../lib/autosave';
import { QuoteList } from './QuoteList';
import styles from './NotesPage.module.css';

/** The editor (TipTap + ProseMirror) is most of the app's weight; the shelf doesn't need it. */
export const loadNotesEditor = () => import('./NotesEditor');
const NotesEditor = lazy(() => loadNotesEditor().then((m) => ({ default: m.NotesEditor })));

const STATUS: Partial<Record<SaveState, string>> = {
  saved: 'Saved',
  error: 'Couldn’t save. Copy your notes somewhere safe, then reload.',
};

export function NotesPage({ bookId }: { bookId: string }) {
  const note = useNote(bookId);
  const [save, setSave] = useState<SaveState>('idle');
  // Read the stored note once: the editor owns the text after that.
  const [initial, setInitial] = useState<string>();
  useEffect(() => {
    if (note !== undefined && initial === undefined) setInitial(note?.markdown ?? '');
  }, [note, initial]);

  const headingId = `notes-${bookId}`;
  return (
    <div className={styles.notes}>
      <div className={styles.head}>
        <h3 id={headingId} className={styles.heading}>
          Notes
        </h3>
        <p className={styles.status} data-state={save} role={save === 'error' ? 'alert' : undefined}>
          {STATUS[save] ?? ''}
        </p>
      </div>
      <Suspense fallback={<div className={styles.loading} />}>
        {initial !== undefined && (
          <NotesEditor bookId={bookId} initialMarkdown={initial} labelledBy={headingId} onSaveState={setSave} />
        )}
      </Suspense>
      <p className={styles.hint}>
        Markdown works as you type: # heading, &gt; quote, - list, **bold**, _italic_.
      </p>
      <QuoteList bookId={bookId} />
    </div>
  );
}
