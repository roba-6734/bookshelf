import { describe, expect, it } from 'vitest';
import { plainText, searchWritings } from '../../src/lib/search';
import type { Note, Quote } from '../../src/data/types';

const note = (bookId: string, markdown: string): Note => ({ bookId, markdown, updatedAt: '' });
const quote = (bookId: string, text: string, page?: number): Quote => ({ id: bookId + text.length, bookId, text, page, createdAt: '' });

describe('searching what you wrote', () => {
  it('reads markdown as plain words', () => {
    expect(plainText('# The sea\n\n> a *long* swell, see [here](http://x)\n- item')).toBe('The sea a long swell, see here item');
  });

  it('finds every word in one note or quote, ignoring case and accents', () => {
    const hits = searchWritings('SEA bronte', [note('a', 'Brontë writes the sea as a character.'), note('b', 'The sea only.')], []);
    expect(hits.map((h) => h.bookId)).toEqual(['a']);
  });

  it('prefers a quote to a note for the same book, and keeps its page', () => {
    const [hit] = searchWritings('whale', [note('m', 'the whale again')], [quote('m', 'Call me Ishmael. The whale…', 1)]);
    expect(hit).toMatchObject({ kind: 'quote', page: 1 });
  });

  it('marks the matched words in a short excerpt', () => {
    const long = `${'word '.repeat(40)}the lighthouse at the end ${'more '.repeat(40)}`;
    const [hit] = searchWritings('lighthouse', [note('t', long)], []);
    const marked = hit!.parts.filter((p) => p.match).map((p) => p.text);
    expect(marked).toEqual(['lighthouse']);
    expect(hit!.parts[0]!.text).toBe('…');
    expect(hit!.parts.map((p) => p.text).join('').length).toBeLessThan(230);
  });

  it('marks the original text even when it has accents', () => {
    const [hit] = searchWritings('bronte', [note('b', 'Charlotte Brontë')], []);
    expect(hit!.parts.find((p) => p.match)!.text).toBe('Brontë');
  });
});
