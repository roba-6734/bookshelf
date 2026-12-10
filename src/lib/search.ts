import type { Book, Note, Quote } from '../data/types';

/** Lower-case, accents stripped: "Brontë" matches "bronte". */
export function normalize(s: string): string {
  return s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
}

/** Every word of the query must appear in the title or author. */
export function matchesQuery(book: Book, query: string): boolean {
  const q = normalize(query);
  if (!q) return true;
  const hay = normalize(`${book.title} ${book.author}`);
  return q.split(/\s+/).every((w) => hay.includes(w));
}


/** Where a search word turned up in what you wrote about a book. */
export interface WritingHit {
  bookId: string;
  kind: 'note' | 'quote';
  /** a short stretch around the match, with the matched words marked */
  parts: { text: string; match: boolean }[];
  page?: number;
}

/** Markdown down to its words: headings, emphasis, quotes and links lose their marks. */
export function plainText(markdown: string): string {
  return markdown
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, '')
    .replace(/[*_`~]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const CONTEXT = 70; // characters either side of the first match

/**
 * Finds the query in notes and quotes: every word must appear in the same
 * note or quote. One hit per book, quotes before notes (a quote is usually
 * what you're looking for).
 */
export function searchWritings(query: string, notes: readonly Note[], quotes: readonly Quote[]): WritingHit[] {
  const words = normalize(query).split(/\s+/).filter((w) => w.length >= 2);
  if (!words.length) return [];
  const hits = new Map<string, WritingHit>();
  const consider = (bookId: string, kind: WritingHit['kind'], text: string, page?: number) => {
    if (hits.has(bookId) || !text) return;
    const folded = foldWithMap(text);
    if (!words.every((w) => folded.text.includes(w))) return;
    hits.set(bookId, { bookId, kind, parts: excerpt(text, folded, words), page });
  };
  for (const q of quotes) consider(q.bookId, 'quote', q.text, q.page);
  for (const n of notes) consider(n.bookId, 'note', plainText(n.markdown));
  return [...hits.values()];
}

/** Folded text plus, for each folded character, where it came from in the original. */
function foldWithMap(text: string): { text: string; at: number[] } {
  let out = '';
  const at: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const f = normalize(text[i]!) || (/\s/.test(text[i]!) ? ' ' : '');
    for (const ch of f) {
      out += ch;
      at.push(i);
    }
  }
  return { text: out, at };
}

function excerpt(text: string, folded: { text: string; at: number[] }, words: string[]): WritingHit['parts'] {
  // every occurrence of every word, in original positions
  const ranges: [number, number][] = [];
  for (const w of words) {
    let i = folded.text.indexOf(w);
    while (i >= 0) {
      ranges.push([folded.at[i]!, folded.at[i + w.length - 1]! + 1]);
      i = folded.text.indexOf(w, i + w.length);
    }
  }
  ranges.sort((a, b) => a[0] - b[0]);
  const first = ranges[0]![0];
  let start = Math.max(0, first - CONTEXT);
  let end = Math.min(text.length, first + CONTEXT * 2);
  // whole words at the edges
  if (start > 0) start = text.indexOf(' ', start) + 1 || start;
  if (end < text.length) end = text.lastIndexOf(' ', end) > first ? text.lastIndexOf(' ', end) : end;
  const parts: WritingHit['parts'] = [];
  let pos = start;
  for (const [a, b] of ranges) {
    if (b <= pos || a >= end) continue;
    if (a > pos) parts.push({ text: text.slice(pos, a), match: false });
    parts.push({ text: text.slice(Math.max(a, pos), Math.min(b, end)), match: true });
    pos = Math.min(b, end);
  }
  if (pos < end) parts.push({ text: text.slice(pos, end), match: false });
  if (start > 0) parts.unshift({ text: '…', match: false });
  if (end < text.length) parts.push({ text: '…', match: false });
  return parts;
}
