import { library } from '../../data/library';
import { buildArchive } from '../../lib/backup/archive';
import { backupDates } from '../../lib/backup/reminder';
import { toast } from '../../ui/toast';

const plural = (n: number) => `${n} book${n === 1 ? '' : 's'}`;
export const EXPORTED_EVENT = 'my-library:exported';

/** Downloads the whole library as one .zip and remembers when. */
export async function exportLibrary(): Promise<void> {
  try {
    const snap = await library.exportAll();
    const zip = await buildArchive(snap);
    const url = URL.createObjectURL(new Blob([zip as BlobPart], { type: 'application/zip' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `my-library-${new Date().toLocaleDateString('en-CA')}.zip`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    backupDates.exported();
    window.dispatchEvent(new Event(EXPORTED_EVENT));
    toast.show(`Exported ${plural(snap.books.length)}.`);
  } catch {
    toast.show('Couldn’t export the library. Try again.');
  }
}
