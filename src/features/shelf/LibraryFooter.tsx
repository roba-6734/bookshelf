import { useEffect, useRef, useState } from 'react';
import { library } from '../../data/library';
import { ArchiveError, readArchive, type ReadResult } from '../../lib/backup/archive';
import { backupDates } from '../../lib/backup/reminder';
import { formatDay } from '../../lib/dates';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { toast } from '../../ui/toast';
import { EXPORTED_EVENT, exportLibrary } from './exportLibrary';
import { ShelfStyleControl } from './ShelfStyleControl';
import { SoundToggle } from './SoundToggle';
import styles from './LibraryFooter.module.css';

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

/** The date of the last export, kept up to date when one happens. */
function useLastExport() {
  const [at, setAt] = useState(backupDates.lastExport);
  useEffect(() => {
    const update = () => setAt(backupDates.lastExport());
    window.addEventListener(EXPORTED_EVENT, update);
    return () => window.removeEventListener(EXPORTED_EVENT, update);
  }, []);
  return at;
}

/** Export and import: the library is yours, as one .zip. */
export function LibraryFooter({ bookCount }: { bookCount: number }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<ReadResult | null>(null);
  const [busy, setBusy] = useState(false);

  const lastExport = useLastExport();
  const runExport = async () => {
    setBusy(true);
    await exportLibrary();
    setBusy(false);
  };

  const pick = async (file: File | undefined) => {
    if (!file) return;
    try {
      setPending(readArchive(new Uint8Array(await file.arrayBuffer())));
    } catch (e) {
      toast.show(e instanceof ArchiveError ? e.message : 'Couldn’t read that file. Choose a library export (.zip).');
    }
  };

  const confirmImport = async () => {
    if (!pending) return;
    setBusy(true);
    try {
      await library.importAll(pending.snapshot);
      toast.show(`Imported ${plural(pending.snapshot.books.length, 'book')}.`);
      setPending(null);
    } catch {
      toast.show('Couldn’t import the library. Nothing was changed.');
    } finally {
      setBusy(false);
    }
  };

  const n = pending?.snapshot.books.length ?? 0;
  const exported = pending?.exportedAt ? formatDay(pending.exportedAt.slice(0, 10)) : undefined;

  return (
    <footer className={styles.footer}>
      <p className={styles.note}>
        Your library lives only in this browser.{' '}
        {bookCount === 0
          ? 'Import a copy to bring it back.'
          : lastExport
            ? `Last copy exported ${formatDay(new Date(lastExport).toLocaleDateString('en-CA'))}.`
            : 'Export a copy to keep it safe.'}
      </p>
      <div className={styles.actions}>
        {bookCount > 0 && (
          <button type="button" className={styles.button} onClick={() => void runExport()} disabled={busy}>
            Export library
          </button>
        )}
        <button type="button" className={styles.button} onClick={() => fileRef.current?.click()} disabled={busy}>
          Import library
        </button>
      </div>
      {bookCount > 0 && <SoundToggle />}
      {bookCount > 0 && <ShelfStyleControl />}
      <input
        ref={fileRef}
        type="file"
        accept=".zip,application/zip"
        hidden
        onChange={(e) => {
          void pick(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <ConfirmDialog
        open={!!pending}
        title={`Import ${plural(n, 'book')}?`}
        confirmLabel={`Import ${plural(n, 'book')}`}
        busy={busy}
        onConfirm={() => void confirmImport()}
        onCancel={() => setPending(null)}
      >
        <p>
          {exported ? `From an export made on ${exported}. ` : ''}Books already on your shelf are updated with the
          exported version. Nothing is deleted.
        </p>
      </ConfirmDialog>
    </footer>
  );
}
