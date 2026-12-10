import { describe, expect, it } from 'vitest';
import { findPageNumber, joinLines, quoteLines, type PageLine } from '../../src/lib/ocr/pageText';

const H = 1000;
const line = (text: string, y: number): PageLine => ({ text, y0: y, y1: y + 20 });

describe('page text', () => {
  it('finds the page number in the bottom or top margin', () => {
    expect(findPageNumber([line('It was a dark night.', 300), line('217', 960)], H)).toBe(217);
    expect(findPageNumber([line('- 12 -', 20), line('Text', 300)], H)).toBe(12);
  });

  it('ignores numbers in the body of the page', () => {
    expect(findPageNumber([line('1847', 500)], H)).toBeUndefined();
  });

  it('offers the text lines, without the page number or stray marks', () => {
    const lines = [line('CHAPTER IV', 40), line('Reader, I married him.', 300), line('~ ,', 320), line('217', 960)];
    expect(quoteLines(lines, H)).toEqual(['CHAPTER IV', 'Reader, I married him.']);
  });

  it('mends words split across lines and keeps real hyphens', () => {
    expect(joinLines(['It is a truth univer-', 'sally acknowledged, that a', 'single man'])).toBe(
      'It is a truth universally acknowledged, that a single man',
    );
    expect(joinLines(['a well-', 'Known face'])).toBe('a well- Known face');
  });
});
