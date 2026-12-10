/**
 * When to suggest exporting a copy. The library lives only in this browser,
 * so a gentle, occasional nudge protects it; it never repeats within a week.
 */

const DAY = 24 * 60 * 60 * 1000;
export const NEW_BOOKS = 10;
export const STALE_DAYS = 30;
export const SNOOZE_DAYS = 7;
const MIN_BOOKS = 3;

export interface ReminderInput {
  /** createdAt / updatedAt of every book */
  books: { createdAt: string; updatedAt: string }[];
  /** ISO time of the last export, if any */
  lastExport?: string;
  /** ISO time the reminder was last shown, if ever */
  lastNudge?: string;
  now: Date;
}

export type Reminder =
  | { kind: 'never'; bookCount: number }
  | { kind: 'new-books'; added: number }
  | { kind: 'stale'; days: number };

export function backupReminder({ books, lastExport, lastNudge, now }: ReminderInput): Reminder | null {
  const t = now.getTime();
  if (books.length < MIN_BOOKS) return null;
  if (lastNudge && t - Date.parse(lastNudge) < SNOOZE_DAYS * DAY) return null;
  if (!lastExport) return { kind: 'never', bookCount: books.length };

  const since = Date.parse(lastExport);
  const added = books.filter((b) => Date.parse(b.createdAt) > since).length;
  if (added >= NEW_BOOKS) return { kind: 'new-books', added };

  const days = Math.floor((t - since) / DAY);
  const changed = books.some((b) => Date.parse(b.updatedAt) > since || Date.parse(b.createdAt) > since);
  if (days >= STALE_DAYS && changed) return { kind: 'stale', days };
  return null;
}

export function reminderMessage(r: Reminder): string {
  switch (r.kind) {
    case 'never':
      return `Your ${r.bookCount} books live only in this browser. Export a copy to keep them safe.`;
    case 'new-books':
      return `You’ve added ${r.added} books since your last copy. Export the library to keep them safe.`;
    case 'stale':
      return `Your last copy is ${r.days} days old. Export the library to keep your recent changes.`;
  }
}

/* Where the dates are kept: this browser's localStorage (not library data). */
const KEY_EXPORT = 'myLibrary:lastExport';
const KEY_NUDGE = 'myLibrary:lastBackupNudge';

const read = (k: string) => {
  try {
    return localStorage.getItem(k) ?? undefined;
  } catch {
    return undefined;
  }
};
const write = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* storage unavailable: the reminder just won't remember */
  }
};

export const backupDates = {
  lastExport: () => read(KEY_EXPORT),
  lastNudge: () => read(KEY_NUDGE),
  exported: (at = new Date()) => write(KEY_EXPORT, at.toISOString()),
  nudged: (at = new Date()) => write(KEY_NUDGE, at.toISOString()),
};
