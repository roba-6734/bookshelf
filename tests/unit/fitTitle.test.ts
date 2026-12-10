import { describe, expect, it } from 'vitest';
import { fitTitle, splitTwoLines, type Measure } from '../../src/lib/spine/fitTitle';

// Fake metrics: each character is 0.55em wide at 100% width, scaled by stretch.
const measure: Measure = (text, size, stretch) => text.length * size * 0.55 * (stretch / 100);
const opts = { thickness: 24, baseSize: 14, minSize: 10 };

describe('fitTitle', () => {
  it('keeps short titles at full size and the widest stretch', () => {
    expect(fitTitle('Dracula', measure, { ...opts, length: 150 })).toEqual({
      lines: ['Dracula'],
      size: 14,
      stretch: 87.5,
      truncated: false,
    });
  });

  it('narrows the type before anything else', () => {
    // 'Wuthering Heights' = 17 chars: 114.5px at 87.5%, 98.2px at 75%
    const r = fitTitle('Wuthering Heights', measure, { ...opts, length: 100 });
    expect(r.stretch).toBe(75);
    expect(r.size).toBe(14);
    expect(r.lines).toHaveLength(1);
  });

  it('breaks onto two lines on a thick spine before shrinking', () => {
    const r = fitTitle('The Count of Monte Cristo', measure, { ...opts, thickness: 40, length: 90 });
    expect(r.lines).toEqual(['The Count of', 'Monte Cristo']);
    expect(r.size).toBe(14);
    expect(r.truncated).toBe(false);
  });

  it('shrinks on a thin spine instead of breaking', () => {
    const r = fitTitle('The Count of Monte Cristo', measure, { ...opts, thickness: 20, length: 105 });
    expect(r.lines).toHaveLength(1);
    expect(r.size).toBeLessThan(14);
    expect(r.size).toBeGreaterThanOrEqual(10);
    expect(r.truncated).toBe(false);
  });

  it('truncates only as a last resort', () => {
    const r = fitTitle('A Very Long Title That Will Never Fit Here', measure, { ...opts, length: 60 });
    expect(r).toMatchObject({ size: 10, stretch: 62.5, truncated: true });
  });
});

describe('splitTwoLines', () => {
  it('balances the lines', () => {
    expect(splitTwoLines('Pride and Prejudice', (s) => s.length)).toEqual(['Pride and', 'Prejudice']);
    expect(splitTwoLines('Middlemarch', (s) => s.length)).toBeNull();
  });
});
