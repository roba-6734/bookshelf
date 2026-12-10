import { useEffect, useRef } from 'react';
import type { Book } from '../../data/types';
import { backupDates, backupReminder, reminderMessage } from '../../lib/backup/reminder';
import { toast } from '../../ui/toast';
import { exportLibrary } from './exportLibrary';

/**
 * Once per visit, a little after the shelf settles, suggest exporting a copy
 * if it's due (see backupReminder). Waits while a book or the add sheet is
 * open, and never pushes another message aside.
 */
export function useBackupReminder(books: Book[] | undefined, idle: boolean) {
  const done = useRef(false);
  useEffect(() => {
    if (done.current || !books || !idle) return;
    const t = setTimeout(() => {
      if (toast.isShowing()) return;
      done.current = true;
      const due = backupReminder({
        books,
        lastExport: backupDates.lastExport(),
        lastNudge: backupDates.lastNudge(),
        now: new Date(),
      });
      if (!due) return;
      backupDates.nudged();
      toast.show(reminderMessage(due), { label: 'Export', run: () => void exportLibrary() }, Infinity);
    }, 2500);
    return () => clearTimeout(t);
  }, [books, idle]);
}
