import { describe, expect, it } from 'vitest';
import { buildQuery, cleanWord, type OcrWord } from '../../src/lib/ocr/query';

const w = (text: string, x0: number, y0: number, h: number, confidence = 90): OcrWord => ({
  text,
  confidence,
  x0,
  y0,
  x1: x0 + text.length * h * 0.6,
  y1: y0 + h,
});

describe('cleanWord', () => {
  it('strips punctuation but keeps apostrophes and letters with accents', () => {
    expect(cleanWord('“Brontë,')).toBe('Brontë');
    expect(cleanWord("D'If.")).toBe("D'If");
    expect(cleanWord('—')).toBe('');
  });
});

describe('buildQuery', () => {
  it('prefers the biggest type (title and author) in reading order', () => {
    const words = [
      w('A', 40, 20, 14),
      w('PENGUIN', 60, 20, 14),
      w('CLASSIC', 150, 20, 14),
      w('WUTHERING', 30, 100, 60),
      w('HEIGHTS', 40, 170, 60),
      w('EMILY', 60, 400, 30),
      w('BRONTË', 160, 400, 30),
      w('Introduction', 40, 500, 10),
      w('by', 200, 500, 10),
      w('Pauline', 230, 500, 10),
    ];
    expect(buildQuery(words)).toBe('WUTHERING HEIGHTS EMILY BRONTË');
  });

  it('drops low-confidence and junk words', () => {
    const words = [w('MIDDLEMARCH', 20, 50, 50), w('~|', 20, 120, 40), w('lll', 20, 200, 40), w('Eliot', 20, 300, 40, 30)];
    expect(buildQuery(words)).toBe('MIDDLEMARCH');
  });

  it('returns an empty query when nothing is readable', () => {
    expect(buildQuery([])).toBe('');
    expect(buildQuery([w('..', 0, 0, 30)])).toBe('');
  });
});

import { buildQueries, mergePasses } from '../../src/lib/ocr/query';

describe('mergePasses', () => {
  it('keeps the more confident reading where passes overlap', () => {
    const a = [w('Wathering', 20, 100, 50, 70), w('Heights', 300, 100, 50, 92)];
    const b = [w('Wuthering', 22, 102, 48, 88), w('EMILY', 60, 400, 30, 90)];
    const texts = mergePasses([a, b]).map((x) => x.text).sort();
    expect(texts).toEqual(['EMILY', 'Heights', 'Wuthering']);
  });

  it('doesn’t let a small confident speck replace the word around it', () => {
    const merged = mergePasses([[w('Shelley', 100, 50, 40, 90)], [w('a', 120, 60, 12, 96)]]);
    expect(merged.map((x) => x.text)).toContain('Shelley');
  });
});

describe('buildQueries', () => {
  it('falls back to fewer, bigger words', () => {
    const words = [w('THE', 20, 20, 30), w('MOB', 20, 80, 70), w('DIC', 200, 80, 70), w('HERMAN', 20, 400, 30), w('MELYI', 200, 400, 30)];
    expect(buildQueries(words)).toEqual(['MOB DIC HERMAN MELYI', 'MOB DIC']);
  });
});
