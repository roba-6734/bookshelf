import 'fake-indexeddb/auto';
import { strFromU8, unzipSync, zipSync, strToU8 } from 'fflate';
import { describe, expect, it } from 'vitest';
import { DexieLibraryRepository, LibraryDB } from '../../src/data/dexieRepository';
import type { Book } from '../../src/data/types';
import { ArchiveError, buildArchive, noteMarkdown, readArchive } from '../../src/lib/backup/archive';

const book = (id: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  author: 'Émile Zola',
  year: 1885,
  coverBlobId: `cover-${id}`,
  coverAspect: 0.66,
  spineColor: '#123456',
  spineTextColor: '#F5F5F1',
  shelfIds: ['s1'],
  rating: 4,
  tags: ['french', 'mining'],
  dateFinished: '2026-03-01',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
  ...extra,
});

async function seeded() {
  const repo = new DexieLibraryRepository(new LibraryDB(`t-${crypto.randomUUID()}`));
  await repo.putShelf({ id: 's1', name: 'Read', order: 0 });
  await repo.putShelf({ id: 's2', name: 'Favourites', order: 1 });
  for (const id of ['1', '2']) {
    await repo.putCover({ id: `cover-${id}`, blob: new Blob([new Uint8Array([1, 2, 3, Number(id)])], { type: 'image/webp' }), width: 400, height: 600 });
    await repo.putBook(book(id));
  }
  await repo.putBook(book('3', { coverBlobId: '', title: 'No cover' }));
  await repo.saveNote('1', '# Germinal\n\n- coal\n- **strike**');
  await repo.putQuote({ id: 'q1', bookId: '1', text: 'Men were springing up.', page: 523, createdAt: '2026-01-03' });
  return repo;
}

const normalise = async (repo: DexieLibraryRepository) => {
  const s = await repo.exportAll();
  const by = <T,>(k: keyof T) => (a: T, b: T) => String(a[k]).localeCompare(String(b[k]));
  return {
    books: [...s.books].sort(by('id')),
    notes: s.notes.map((n) => ({ ...n })).sort(by('bookId')),
    quotes: [...s.quotes].sort(by('id')),
    shelves: [...s.shelves].sort(by('id')),
    covers: await Promise.all(
      [...s.covers].sort(by('id')).map(async (c) => ({ id: c.id, w: c.width, h: c.height, type: c.blob.type, bytes: [...new Uint8Array(await c.blob.arrayBuffer())] })),
    ),
  };
};

describe('backup archive', () => {
  it('export → clear → import gives back an identical library', async () => {
    const repo = await seeded();
    const before = await normalise(repo);
    const zip = await buildArchive(await repo.exportAll());
    await repo.clearAll();
    expect(await repo.countBooks()).toBe(0);
    await repo.importAll(readArchive(zip).snapshot);
    expect(await normalise(repo)).toEqual(before);
  });

  it('writes library.json, covers and one readable .md per book', async () => {
    const repo = await seeded();
    const files = unzipSync(await buildArchive(await repo.exportAll()));
    const names = Object.keys(files).sort();
    expect(names).toContain('library.json');
    expect(names.filter((n) => n.startsWith('covers/'))).toEqual(['covers/cover-1.webp', 'covers/cover-2.webp']);
    expect(names.filter((n) => n.startsWith('notes/'))).toHaveLength(3);
    const md = strFromU8(files[names.find((n) => n.startsWith('notes/book-1'))!]!);
    expect(md).toContain('# Germinal');
    expect(md).toContain('> Men were springing up.');
    expect(md).toContain('— p. 523');
    expect(md).toContain('author: "Émile Zola"');
  });

  it('importing twice does not duplicate anything', async () => {
    const repo = await seeded();
    const zip = await buildArchive(await repo.exportAll());
    await repo.importAll(readArchive(zip).snapshot);
    expect(await repo.countBooks()).toBe(3);
    expect((await repo.exportAll()).quotes).toHaveLength(1);
  });

  it('rejects files that are not exports, saying what to do', () => {
    expect(() => readArchive(new Uint8Array([1, 2, 3]))).toThrow(ArchiveError);
    expect(() => readArchive(zipSync({ 'a.txt': strToU8('hi') }))).toThrow(/no library.json/);
    expect(() => readArchive(zipSync({ 'library.json': strToU8('{"format":"other"}') }))).toThrow(/isn’t a My Library export/);
  });

  it('formats a book with no notes', () => {
    const md = noteMarkdown(book('9', { tags: [] }), undefined, []);
    expect(md).toMatch(/^---\ntitle: "Book 9"/);
    expect(md).not.toContain('tags');
  });
});

describe('deleteShelf', () => {
  it('removes the shelf from every book', async () => {
    const repo = await seeded();
    await repo.deleteShelf('s1');
    expect((await repo.listShelves()).map((s) => s.id)).toEqual(['s2']);
    expect((await repo.getBook('1'))!.shelfIds).toEqual([]);
  });
});
