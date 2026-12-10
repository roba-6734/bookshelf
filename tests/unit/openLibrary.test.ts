import { describe, expect, it } from 'vitest';
import { coverUrl, parseResults, searchUrl } from '../../src/lib/openLibrary';

describe('openLibrary', () => {
  it('builds a search URL that asks only for the fields we use', () => {
    const u = new URL(searchUrl('wuthering heights'));
    expect(u.origin + u.pathname).toBe('https://openlibrary.org/search.json');
    expect(u.searchParams.get('q')).toBe('wuthering heights');
    expect(u.searchParams.get('fields')).toContain('number_of_pages_median');
    expect(coverUrl(123, 'S')).toBe('https://covers.openlibrary.org/b/id/123-S.jpg');
  });

  it('parses, dedupes and keeps the top three, preferring results with covers', () => {
    const json = {
      docs: [
        { key: '/works/1', title: 'Wuthering Heights', author_name: ['Emily Brontë'], first_publish_year: 1847 },
        { key: '/works/2', title: 'Wuthering Heights', author_name: ['Emily Brontë'], cover_i: 99, number_of_pages_median: 318 },
        { key: '/works/3', title: 'Wuthering Heights (Study Guide)', author_name: ['SparkNotes'] },
        { key: '/works/4', title: 'The Brontës', author_name: ['Juliet Barker'], cover_i: 5 },
        { key: '/works/5', title: 'Emily', author_name: ['Someone'] },
        { title: 'No key' },
      ],
    };
    const r = parseResults(json);
    expect(r.map((m) => m.key)).toEqual(['/works/2', '/works/3', '/works/4']);
    expect(r[0]).toMatchObject({ title: 'Wuthering Heights', author: 'Emily Brontë', pageCount: 318, coverId: 99 });
  });

  it('handles empty or malformed responses', () => {
    expect(parseResults({})).toEqual([]);
    expect(parseResults(null)).toEqual([]);
  });
});

import { relevantMatches } from '../../src/lib/openLibrary';

describe('relevantMatches', () => {
  const m = (title: string, author?: string) => ({ key: title, title, author });
  it('drops books that share no word with the query', () => {
    const r = relevantMatches([m('Frankenstein', 'Mary Shelley'), m('Dracula', 'Bram Stoker')], 'FRANKENSTEIN Ii');
    expect(r.map((x) => x.title)).toEqual(['Frankenstein']);
  });
  it('matches author words and ignores accents', () => {
    expect(relevantMatches([m('Wuthering Heights', 'Emily Brontë')], 'EMILY BRONTE')).toHaveLength(1);
  });
  it('keeps everything rather than nothing', () => {
    expect(relevantMatches([m('Dracula')], 'zzz qqq')).toHaveLength(1);
  });
});

import { afterEach, vi } from 'vitest';
import { coverCandidates, searchOpenLibrary, SearchError } from '../../src/lib/openLibrary';

describe('searching by ISBN', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('asks for the edition, and marks the matches with the ISBN', async () => {
    const fetch = vi.fn(async () => new Response(JSON.stringify({ docs: [{ key: '/works/1', title: 'Pride and Prejudice', author_name: ['Jane Austen'], cover_i: 7 }] })));
    vi.stubGlobal('fetch', fetch);
    const [m] = await searchOpenLibrary('0-14-143951-3');
    expect(new URL(String((fetch.mock.calls[0] as unknown[])[0])).searchParams.get('q')).toBe('isbn:9780141439518');
    expect(m!.isbn).toBe('9780141439518');
    expect(coverCandidates(m!)).toEqual([
      'https://covers.openlibrary.org/b/isbn/9780141439518-L.jpg?default=false',
      'https://covers.openlibrary.org/b/id/7-L.jpg',
    ]);
  });

  it('refuses a mistyped ISBN without searching', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    await expect(searchOpenLibrary('978-0-14-143951-9')).rejects.toBeInstanceOf(SearchError);
    expect(fetch).not.toHaveBeenCalled();
  });
});
