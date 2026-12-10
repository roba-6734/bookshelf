/**
 * Open Library search: the only network call the app makes with your data
 * (the text of the query). Free, no key. https://openlibrary.org/dev/docs/api/search
 */

export interface BookMatch {
  key: string;
  title: string;
  author?: string;
  year?: number;
  pageCount?: number;
  coverId?: number;
}

const FIELDS = 'key,title,author_name,first_publish_year,number_of_pages_median,cover_i,edition_count';

export function searchUrl(query: string, limit = 8): string {
  const p = new URLSearchParams({ q: query, limit: String(limit), fields: FIELDS });
  return `https://openlibrary.org/search.json?${p}`;
}

export function coverUrl(coverId: number, size: 'S' | 'M' | 'L' = 'M'): string {
  return `https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg`;
}

interface RawDoc {
  key?: string;
  title?: string;
  author_name?: string[];
  first_publish_year?: number;
  number_of_pages_median?: number;
  cover_i?: number;
  edition_count?: number;
}

/** Top matches, best first; one per title and author, preferring ones with a cover. */
export function parseResults(json: unknown, max = 3): BookMatch[] {
  const docs = ((json as { docs?: RawDoc[] })?.docs ?? []).filter((d) => d.key && d.title);
  const seen = new Set<string>();
  const out: BookMatch[] = [];
  // Keep Open Library's relevance order, but let a covered result win over an identical bare one.
  const ordered = [...docs].sort((a, b) => Number(!!b.cover_i) - Number(!!a.cover_i));
  const rank = new Map(docs.map((d, i) => [d, i]));
  ordered.sort((a, b) => {
    const same = sameBook(a, b);
    return same ? Number(!!b.cover_i) - Number(!!a.cover_i) : rank.get(a)! - rank.get(b)!;
  });
  for (const d of ordered) {
    const id = `${d.title!.toLowerCase()}|${(d.author_name?.[0] ?? '').toLowerCase()}`;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({
      key: d.key!,
      title: d.title!,
      author: d.author_name?.[0],
      year: d.first_publish_year,
      pageCount: d.number_of_pages_median,
      coverId: d.cover_i,
    });
    if (out.length >= max) break;
  }
  return out;
}

function sameBook(a: RawDoc, b: RawDoc) {
  return a.title?.toLowerCase() === b.title?.toLowerCase() && a.author_name?.[0] === b.author_name?.[0];
}

const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/**
 * Drops matches that share no word (3+ letters) with the query in their title
 * or author: Open Library sometimes pads results with unrelated books.
 * If that would leave nothing, keeps them all.
 */
export function relevantMatches(matches: BookMatch[], query: string): BookMatch[] {
  const words = fold(query).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 3);
  if (words.length === 0) return matches;
  const kept = matches.filter((m) => {
    const hay = fold(`${m.title} ${m.author ?? ''}`);
    return words.some((w) => hay.includes(w));
  });
  return kept.length ? kept : matches;
}

export class SearchError extends Error {}

export async function searchOpenLibrary(query: string, signal?: AbortSignal): Promise<BookMatch[]> {
  const timeout = AbortSignal.timeout(10_000);
  const merged = signal ? AbortSignal.any([signal, timeout]) : timeout;
  let res: Response;
  try {
    res = await fetch(searchUrl(query), { signal: merged });
  } catch (e) {
    if (signal?.aborted) throw e;
    throw new SearchError(navigator.onLine ? 'Open Library didn’t answer.' : 'You’re offline.');
  }
  if (!res.ok) throw new SearchError('Open Library didn’t answer.');
  return relevantMatches(parseResults(await res.json(), 6), query).slice(0, 3);
}
