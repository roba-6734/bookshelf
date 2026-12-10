import { describe, expect, it } from 'vitest';
import { statusChanges, statusOf } from '../../src/data/status';

const today = new Date().toLocaleDateString('en-CA');

describe('reading status', () => {
  it('counts books from before statuses as read', () => {
    expect(statusOf({})).toBe('read');
    expect(statusOf({ status: 'reading' })).toBe('reading');
  });

  it('starting a book fills in the start date if it is empty', () => {
    expect(statusChanges({}, 'reading')).toEqual({ status: 'reading', dateStarted: today });
    expect(statusChanges({ dateStarted: '2026-03-01' }, 'reading')).toEqual({ status: 'reading' });
  });

  it('finishing fills in the finish date, and never erases a date', () => {
    expect(statusChanges({ dateStarted: '2026-03-01' }, 'read')).toEqual({ status: 'read', dateFinished: today });
    expect(statusChanges({ dateStarted: '2026-03-01', dateFinished: '2026-04-01' }, 'to-read')).toEqual({
      status: 'to-read',
    });
  });
});
