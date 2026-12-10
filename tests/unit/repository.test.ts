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
});
