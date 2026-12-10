import { useRef, useState, type Ref } from 'react';
import { library } from '../../data/library';
import type { Book } from '../../data/types';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { CoverObject } from './CoverObject';
import { DateSlip } from './DateSlip';
import { EditDetails } from './EditDetails';
import { ShelfPicker } from './ShelfPicker';
import { Rating } from './Rating';
import { StatusPicker } from './StatusPicker';
import { statusChanges, statusOf } from '../../data/status';
import { Tags } from './Tags';
import styles from './TitlePage.module.css';

interface Props {
  book: Book;
  coverUrl: string | undefined;
  titleId: string;
  headingRef: Ref<HTMLHeadingElement>;
  /** The book is open and still: the cover may turn to rest. */
  settled: boolean;
  onDelete: () => void;
}

export function TitlePage({ book, coverUrl, titleId, headingRef, settled, onDelete }: Props) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const editRef = useRef<HTMLButtonElement>(null);
  const stopEditing = () => {
    setEditing(false);
    requestAnimationFrame(() => editRef.current?.focus());
  };
  const update = (changes: Partial<Book>) => void library.updateBook(book.id, changes);
  const meta = [book.year, book.pageCount ? `${book.pageCount} pages` : undefined].filter(Boolean).join(', ');

  return (
    <div className={styles.titlePage}>
      <div className={styles.head}>
        <CoverObject book={book} coverUrl={coverUrl} turned={settled} />
        <div className={styles.titleBlock} hidden={editing}>
          <h2
            id={titleId}
            ref={headingRef}
            tabIndex={-1}
            className={styles.title}
            data-long={book.title.length > 18 || undefined}
          >
            {book.title}
          </h2>
          <p className={styles.author}>{book.author}</p>
          {meta && <p className={styles.meta}>{meta}</p>}
        </div>
        {editing && <EditDetails book={book} onDone={stopEditing} />}
      </div>

      <StatusPicker value={statusOf(book)} onChange={(status) => update(statusChanges(book, status))} />
      <Rating value={book.rating} onChange={(rating) => update({ rating })} />
      <DateSlip
        started={book.dateStarted}
        finished={book.dateFinished}
        onChange={(changes) => update(changes)}
      />
      <Tags tags={book.tags} onChange={(tags) => update({ tags })} />
      <ShelfPicker book={book} />

      <div className={styles.bookActions}>
        <button ref={editRef} type="button" className={styles.quiet} onClick={() => setEditing(true)} hidden={editing}>
          Edit details
        </button>
        <button type="button" className={`${styles.quiet} ${styles.delete}`} onClick={() => setConfirming(true)}>
          Delete book
        </button>
      </div>
      <ConfirmDialog
        open={confirming}
        title={`Delete ${book.title}?`}
        confirmLabel="Delete book"
        danger
        onConfirm={() => {
          setConfirming(false);
          onDelete();
        }}
        onCancel={() => setConfirming(false)}
      >
        <p>Its notes and quotes go with it. You can undo this for a few seconds.</p>
      </ConfirmDialog>
    </div>
  );
}
