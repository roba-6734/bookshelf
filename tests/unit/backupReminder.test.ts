import { describe, expect, it } from 'vitest';
import { backupReminder, reminderMessage } from '../../src/lib/backup/reminder';

const now = new Date('2026-12-10T12:00:00Z');
const daysAgo = (n: number) => new Date(now.getTime() - n * 86_400_000).toISOString();
const books = (n: number, at = daysAgo(100)) => Array.from({ length: n }, () => ({ createdAt: at, updatedAt: at }));

describe('backupReminder', () => {
  it('stays quiet for a nearly empty library', () => {
    expect(backupReminder({ books: books(2), now })).toBeNull();
  });

  it('suggests a first copy once there are a few books', () => {
    const r = backupReminder({ books: books(3), now });
    expect(r).toEqual({ kind: 'never', bookCount: 3 });
    expect(reminderMessage(r!)).toBe('Your 3 books live only in this browser. Export a copy to keep them safe.');
  });

  it('never repeats within a week', () => {
    expect(backupReminder({ books: books(5), lastNudge: daysAgo(6), now })).toBeNull();
    expect(backupReminder({ books: books(5), lastNudge: daysAgo(8), now })).not.toBeNull();
  });

  it('asks again after ten new books', () => {
    const lib = [...books(5), ...books(10, daysAgo(2))];
    expect(backupReminder({ books: lib, lastExport: daysAgo(5), now })).toEqual({ kind: 'new-books', added: 10 });
    expect(backupReminder({ books: lib.slice(0, 14), lastExport: daysAgo(5), now })).toBeNull();
  });

  it('asks after a month, but only if something changed', () => {
    expect(backupReminder({ books: books(5), lastExport: daysAgo(40), now })).toBeNull();
    const lib = [...books(4), { createdAt: daysAgo(100), updatedAt: daysAgo(3) }];
    expect(backupReminder({ books: lib, lastExport: daysAgo(40), now })).toEqual({ kind: 'stale', days: 40 });
    expect(backupReminder({ books: lib, lastExport: daysAgo(20), now })).toBeNull();
  });
});
