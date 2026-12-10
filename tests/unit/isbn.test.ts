import { describe, expect, it } from 'vitest';
import { looksLikeIsbn, toIsbn13 } from '../../src/lib/isbn';

describe('ISBNs', () => {
  it('accepts an ISBN-13, with or without hyphens and spaces', () => {
    expect(toIsbn13('9780141439518')).toBe('9780141439518');
    expect(toIsbn13('978-0-14-143951-8')).toBe('9780141439518');
    expect(toIsbn13(' 978 0141 439518 ')).toBe('9780141439518');
    expect(toIsbn13('ISBN: 978-0-14-143951-8')).toBe('9780141439518');
  });

  it('turns an ISBN-10 into its ISBN-13, including an X check digit', () => {
    expect(toIsbn13('0141439513')).toBe('9780141439518');
    expect(toIsbn13('0-8044-2957-X')).toBe('9780804429573');
  });

  it('refuses typos and barcodes that are not books', () => {
    expect(toIsbn13('9780141439519')).toBeUndefined(); // wrong check digit
    expect(toIsbn13('0141439514')).toBeUndefined();
    expect(toIsbn13('5012345678900')).toBeUndefined(); // a grocery barcode
    expect(toIsbn13('Pride and Prejudice')).toBeUndefined();
  });

  it('tells a mistyped ISBN from a title', () => {
    expect(looksLikeIsbn('978-0-14-143951-9')).toBe(true);
    expect(looksLikeIsbn('1984')).toBe(false);
    expect(looksLikeIsbn('Catch-22')).toBe(false);
  });
});
