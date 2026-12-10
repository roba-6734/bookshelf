/**
 * The backup format: one .zip with
 *   library.json        everything (the source of truth for import)
 *   covers/<id>.<ext>   cover images as stored
 *   notes/<book>.md     each book's notes and quotes, readable anywhere
 */
import { strFromU8, strToU8, unzipSync, zipSync, type Zippable } from 'fflate';
import type { Book, Cover, LibrarySnapshot, Note, Quote } from '../../data/types';

export const FORMAT = 'my-library';
export const VERSION = 1;

interface CoverEntry {
  id: string;
  width: number;
  height: number;
  type: string;
  file: string;
}

interface LibraryJson {
  format: typeof FORMAT;
  version: number;
  exportedAt: string;
  books: Book[];
  notes: Note[];
  quotes: Quote[];
  shelves: LibrarySnapshot['shelves'];
  covers: CoverEntry[];
}

export class ArchiveError extends Error {}

const EXT: Record<string, string> = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' };

export function slug(s: string): string {
  return (
    s
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60) || 'book'
  );
}

/** A book's notes as a standalone Markdown file. */
export function noteMarkdown(book: Book, note: Note | undefined, quotes: Quote[]): string {
  const meta = [
    ['title', book.title],
    ['author', book.author],
    ['year', book.year],
    ['pages', book.pageCount],
    ['status', book.status],
    ['started', book.dateStarted],
    ['finished', book.dateFinished],
    ['rating', book.rating],
    ['tags', book.tags.length ? `[${book.tags.join(', ')}]` : undefined],
  ].filter(([, v]) => v !== undefined && v !== '');
  const front = `---\n${meta.map(([k, v]) => `${k}: ${typeof v === 'string' && k !== 'tags' ? JSON.stringify(v) : v}`).join('\n')}\n---\n`;
  const parts = [front, `# ${book.title}\n`];
  if (note?.markdown.trim()) parts.push(note.markdown.trim() + '\n');
  if (quotes.length) {
    parts.push('## Quotes\n');
    for (const q of quotes) parts.push(`> ${q.text.trim().replace(/\n/g, '\n> ')}${q.page ? `\n>\n> — p. ${q.page}` : ''}\n`);
  }
  return parts.join('\n');
}

export async function buildArchive(snap: LibrarySnapshot, exportedAt = new Date().toISOString()): Promise<Uint8Array> {
  const files: Zippable = {};
  const covers: CoverEntry[] = [];
  for (const c of snap.covers) {
    const type = c.blob.type || 'image/jpeg';
    const file = `covers/${c.id}.${EXT[type] ?? 'bin'}`;
    // already compressed images: store, don't deflate
    files[file] = [new Uint8Array(await c.blob.arrayBuffer()), { level: 0 }];
    covers.push({ id: c.id, width: c.width, height: c.height, type, file });
  }
  const notesById = new Map(snap.notes.map((n) => [n.bookId, n]));
  const used = new Set<string>();
  for (const b of snap.books) {
    let name = slug(`${b.title} ${b.author}`);
    if (used.has(name)) name = `${name}-${b.id.slice(0, 8)}`;
    used.add(name);
    const quotes = snap.quotes.filter((q) => q.bookId === b.id).sort((a, z) => a.createdAt.localeCompare(z.createdAt));
    files[`notes/${name}.md`] = strToU8(noteMarkdown(b, notesById.get(b.id), quotes));
  }
  const json: LibraryJson = {
    format: FORMAT,
    version: VERSION,
    exportedAt,
    books: snap.books,
    notes: snap.notes,
    quotes: snap.quotes,
    shelves: snap.shelves,
    covers,
  };
  files['library.json'] = strToU8(JSON.stringify(json, null, 2));
  return zipSync(files, { level: 6 });
}

export interface ReadResult {
  snapshot: LibrarySnapshot;
  exportedAt: string;
}

export function readArchive(bytes: Uint8Array): ReadResult {
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(bytes);
  } catch {
    throw new ArchiveError('That file isn’t a zip. Choose a library export (.zip).');
  }
  const raw = files['library.json'];
  if (!raw) throw new ArchiveError('That zip isn’t a My Library export. It has no library.json.');
  let json: LibraryJson;
  try {
    json = JSON.parse(strFromU8(raw));
  } catch {
    throw new ArchiveError('The export’s library.json is damaged.');
  }
  if (json.format !== FORMAT || !Array.isArray(json.books)) throw new ArchiveError('That zip isn’t a My Library export.');
  if (json.version > VERSION) throw new ArchiveError('That export comes from a newer version of My Library.');
  const covers: Cover[] = [];
  for (const c of json.covers ?? []) {
    const data = files[c.file];
    if (data) covers.push({ id: c.id, width: c.width, height: c.height, blob: new Blob([data as BlobPart], { type: c.type }) });
  }
  return {
    exportedAt: json.exportedAt,
    snapshot: { books: json.books, notes: json.notes ?? [], quotes: json.quotes ?? [], shelves: json.shelves ?? [], covers },
  };
}
