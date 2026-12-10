import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAutosaver, type SaveState } from '../../src/lib/autosave';

describe('createAutosaver', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('saves only the latest value once typing pauses', async () => {
    const saved: string[] = [];
    const states: SaveState[] = [];
    const s = createAutosaver(async (v: string) => void saved.push(v), (x) => states.push(x), 800);
    s.queue('a');
    s.queue('ab');
    await vi.advanceTimersByTimeAsync(500);
    s.queue('abc');
    await vi.advanceTimersByTimeAsync(799);
    expect(saved).toEqual([]);
    await vi.advanceTimersByTimeAsync(1);
    expect(saved).toEqual(['abc']);
    expect(states.at(-1)).toBe('saved');
  });

  it('flush writes pending changes immediately', async () => {
    const saved: string[] = [];
    const s = createAutosaver(async (v: string) => void saved.push(v), () => {}, 800);
    s.queue('draft');
    await s.flush();
    expect(saved).toEqual(['draft']);
    await s.flush();
    expect(saved).toEqual(['draft']);
  });

  it('reports errors', async () => {
    const states: SaveState[] = [];
    const s = createAutosaver(async () => Promise.reject(new Error('quota')), (x) => states.push(x));
    s.queue('x');
    await s.flush();
    expect(states.at(-1)).toBe('error');
  });
});
