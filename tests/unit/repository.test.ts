import { beforeEach, describe, expect, it } from 'vitest';
import { DexieLibraryRepository, LibraryDB } from '../../src/data/dexieRepository';
import type { Book } from '../../src/data/types';

const book = (id: string): Book => ({
  id,
  title: `Book ${id}`,
  author: 'A. Author',
  coverBlobId: `cover-${id}`,
  spineColor: '#123456',
  spineTextColor: '#F5F5F1',
  shelfIds: [],
  tags: [],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});

describe('DexieLibraryRepository', () => {
  let repo: DexieLibraryRepository;
  beforeEach(async () => {
    repo = new DexieLibraryRepository(new LibraryDB(`test-${crypto.randomUUID()}`));
  });

  it('deletes and restores a spine photo with its book', async () => {
    await repo.putCover({ id: 'cover-s', blob: new Blob(['c']), width: 10, height: 15 });
    await repo.putCover({ id: 'spine-s', blob: new Blob(['s']), width: 4, height: 60 });
    await repo.putBook({ ...book('s'), spinePhotoId: 'spine-s', spinePhotoAspect: 4 / 60 });
    const bundle = await repo.deleteBook('s');
    expect(await repo.getCover('spine-s')).toBeUndefined();
    expect(bundle!.spine?.id).toBe('spine-s');
    await repo.restoreBook(bundle!);
    expect((await repo.getCover('spine-s'))?.height).toBe(60);
  });

  it('arranges books in your order without counting it as an edit', async () => {
    for (const id of ['a', 'b', 'c']) await repo.putBook(book(id));
    await repo.arrangeBooks(['c', 'a', 'b']);
    const books = await repo.listBooks();
    const by = Object.fromEntries(books.map((b) => [b.id, b]));
    expect([by.c!.shelfOrder, by.a!.shelfOrder, by.b!.shelfOrder]).toEqual([0, 1, 2]);
    expect(books.every((b) => b.updatedAt === '2026-01-01T00:00:00.000Z')).toBe(true);
  });

  it('deletes a book with everything it owns, and restores it exactly', async () => {
    await repo.putCover({ id: 'cover-1', blob: new Blob(['x']), width: 10, height: 15 });
    await repo.putBook(book('1'));
    await repo.saveNote('1', '# Notes');
    await repo.putQuote({ id: 'q1', bookId: '1', text: 'Hello', page: 4, createdAt: 'x' });

    const bundle = await repo.deleteBook('1');
    expect(bundle?.quotes).toHaveLength(1);
    expect(await repo.countBooks()).toBe(0);
    expect(await repo.getNote('1')).toBeUndefined();
    expect(await repo.getCover('cover-1')).toBeUndefined();

    await repo.restoreBook(bundle!);
    expect(await repo.getBook('1')).toEqual(book('1'));
    expect((await repo.getNote('1'))?.markdown).toBe('# Notes');
    expect(await repo.listQuotes('1')).toHaveLength(1);
    expect(await repo.getCover('cover-1')).toBeDefined();
  });

  it('keeps a cover as bytes, never as a Blob, and gives the image back intact', async () => {
    await repo.putCover({ id: 'c', blob: new Blob(['cover bytes'], { type: 'image/webp' }), width: 8, height: 12 });
    const stored = await repo.db.covers.get('c');
    expect(stored?.blob).toBeUndefined();
    // (the test environment's ArrayBuffer comes from another realm, so no instanceof)
    expect(Object.prototype.toString.call(stored?.bytes)).toBe('[object ArrayBuffer]');
    const cover = await repo.getCover('c');
    expect(cover?.blob.type).toBe('image/webp');
    expect(await cover?.blob.text()).toBe('cover bytes');
  });

  it('still reads covers saved as Blobs before the change', async () => {
    await repo.db.covers.put({ id: 'old', blob: new Blob(['old cover']), width: 8, height: 12 });
    expect(await (await repo.getCover('old'))?.blob.text()).toBe('old cover');
  });
});
