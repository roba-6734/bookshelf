import type { Book, ReadingStatus } from './types';

export const STATUSES: ReadingStatus[] = ['read', 'reading', 'to-read'];

export const STATUS_LABELS: Record<ReadingStatus, string> = {
  read: 'Read',
  reading: 'Reading',
  'to-read': 'To read',
};

export const statusOf = (b: Pick<Book, 'status'>): ReadingStatus => b.status ?? 'read';

export const isStatus = (s: string): s is ReadingStatus => (STATUSES as string[]).includes(s);

const today = () => new Date().toLocaleDateString('en-CA');

/**
 * The changes that go with moving a book to a status: starting fills in the
 * start date, finishing the finish date, if they're empty. Nothing is erased.
 */
export function statusChanges(book: Pick<Book, 'dateStarted' | 'dateFinished'>, status: ReadingStatus): Partial<Book> {
  const changes: Partial<Book> = { status };
  if (status === 'reading' && !book.dateStarted) changes.dateStarted = today();
  if (status === 'read' && !book.dateFinished) changes.dateFinished = today();
  return changes;
}
