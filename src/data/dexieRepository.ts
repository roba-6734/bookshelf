import Dexie, { type EntityTable } from 'dexie';
import type { LibraryRepository } from './repository';
import type { Book, BookBundle, Cover, LibrarySnapshot, Note, Quote, Shelf } from './types';

/**
 * How a cover is kept in IndexedDB: its bytes and type rather than a Blob.
 * Safari's engine refuses to store Blobs in private windows ("Error preparing
 * Blob/File data"), which left the whole app blank there. Covers saved as
 * Blobs before this change still load (the `blob` field).
 */
interface StoredCover {
  id: string;
  width: number;
  height: number;
  bytes?: ArrayBuffer;
  type?: string;
  blob?: Blob;
}

async function toStored({ id, width, height, blob }: Cover): Promise<StoredCover> {
  return { id, width, height, bytes: await blob.arrayBuffer(), type: blob.type };
}

function fromStored(s: StoredCover | undefined): Cover | undefined {
  if (!s) return undefined;
  const blob = s.blob ?? new Blob([s.bytes ?? new ArrayBuffer(0)], { type: s.type });
  return { id: s.id, width: s.width, height: s.height, blob };
}

export class LibraryDB extends Dexie {
  books!: EntityTable<Book, 'id'>;
  notes!: EntityTable<Note, 'bookId'>;
  quotes!: EntityTable<Quote, 'id'>;
  shelves!: EntityTable<Shelf, 'id'>;
  covers!: EntityTable<StoredCover, 'id'>;

  constructor(name = 'my-library') {
    super(name);
    this.version(1).stores({
      books: 'id, title, author, dateFinished, createdAt, *shelfIds, *tags',
      notes: 'bookId',
      quotes: 'id, bookId',
      shelves: 'id, order',
      covers: 'id',
    });
  }
}

const now = () => new Date().toISOString();

export class DexieLibraryRepository implements LibraryRepository {
  constructor(readonly db: LibraryDB) {}

  listBooks() {
    return this.db.books.toArray();
  }

  getBook(id: string) {
    return this.db.books.get(id);
  }

  async putBook(book: Book) {
    await this.db.books.put(book);
  }

  async updateBook(id: string, changes: Partial<Omit<Book, 'id'>>) {
    await this.db.books.update(id, { ...changes, updatedAt: now() });
  }

  async arrangeBooks(ids: readonly string[]) {
    const { db } = this;
    await db.transaction('rw', db.books, async () => {
      const books = await db.books.bulkGet([...ids]);
      const changed = books.flatMap((b, i) => (b && b.shelfOrder !== i ? [{ ...b, shelfOrder: i }] : []));
      await db.books.bulkPut(changed);
    });
  }

  async deleteBook(id: string): Promise<BookBundle | undefined> {
    const { db } = this;
    return db.transaction('rw', [db.books, db.notes, db.quotes, db.covers], async () => {
      const book = await db.books.get(id);
      if (!book) return undefined;
      const [note, quotes, cover, spine] = await Promise.all([
        db.notes.get(id),
        db.quotes.where('bookId').equals(id).toArray(),
        db.covers.get(book.coverBlobId),
        book.spinePhotoId ? db.covers.get(book.spinePhotoId) : undefined,
      ]);
      await Promise.all([
        db.books.delete(id),
        db.notes.delete(id),
        db.quotes.where('bookId').equals(id).delete(),
        db.covers.delete(book.coverBlobId),
        book.spinePhotoId ? db.covers.delete(book.spinePhotoId) : undefined,
      ]);
      return { book, note, quotes, cover: fromStored(cover), spine: fromStored(spine) };
    });
  }

  async restoreBook({ book, note, quotes, cover: original, spine: originalSpine }: BookBundle) {
    const { db } = this;
    // read the bytes first: awaiting anything but IndexedDB inside a transaction ends it
    const cover = original && (await toStored(original));
    const spine = originalSpine && (await toStored(originalSpine));
    await db.transaction('rw', [db.books, db.notes, db.quotes, db.covers], async () => {
      if (cover) await db.covers.put(cover);
      if (spine) await db.covers.put(spine);
      if (note) await db.notes.put(note);
      if (quotes.length) await db.quotes.bulkPut(quotes);
      await db.books.put(book);
    });
  }

  async listWritings() {
    const [notes, quotes] = await Promise.all([this.db.notes.toArray(), this.db.quotes.toArray()]);
    return { notes, quotes };
  }

  getNote(bookId: string) {
    return this.db.notes.get(bookId);
  }

  async saveNote(bookId: string, markdown: string) {
    await this.db.notes.put({ bookId, markdown, updatedAt: now() });
  }

  listQuotes(bookId: string) {
    return this.db.quotes.where('bookId').equals(bookId).sortBy('createdAt');
  }

  async putQuote(quote: Quote) {
    await this.db.quotes.put(quote);
  }

  async deleteQuote(id: string) {
    await this.db.quotes.delete(id);
  }

  listShelves() {
    return this.db.shelves.orderBy('order').toArray();
  }

  async putShelf(shelf: Shelf) {
    await this.db.shelves.put(shelf);
  }

  async getCover(id: string) {
    return fromStored(await this.db.covers.get(id));
  }

  async putCover(cover: Cover) {
    await this.db.covers.put(await toStored(cover));
  }
  async deleteCover(id: string) {
    await this.db.covers.delete(id);
  }


  /** Removes the shelf and takes it off every book that was on it. */
  async deleteShelf(id: string) {
    const { db } = this;
    await db.transaction('rw', [db.books, db.shelves], async () => {
      await db.books
        .where('shelfIds')
        .equals(id)
        .modify((b) => {
          b.shelfIds = b.shelfIds.filter((s) => s !== id);
        });
      await db.shelves.delete(id);
    });
  }

  async exportAll(): Promise<LibrarySnapshot> {
    const { db } = this;
    return db.transaction('r', [db.books, db.notes, db.quotes, db.shelves, db.covers], async () => {
      const [books, notes, quotes, shelves, covers] = await Promise.all([
        db.books.toArray(),
        db.notes.toArray(),
        db.quotes.toArray(),
        db.shelves.toArray(),
        db.covers.toArray(),
      ]);
      return { books, notes, quotes, shelves, covers: covers.map((c) => fromStored(c)!) };
    });
  }

  async importAll({ books, notes, quotes, shelves, covers: originals }: LibrarySnapshot) {
    const { db } = this;
    const covers = await Promise.all(originals.map(toStored));
    await db.transaction('rw', [db.books, db.notes, db.quotes, db.shelves, db.covers], async () => {
      await db.covers.bulkPut(covers);
      await db.shelves.bulkPut(shelves);
      await db.notes.bulkPut(notes);
      await db.quotes.bulkPut(quotes);
      await db.books.bulkPut(books);
    });
  }

  countBooks() {
    return this.db.books.count();
  }

  async clearAll() {
    const { db } = this;
    await db.transaction('rw', [db.books, db.notes, db.quotes, db.shelves, db.covers], () =>
      Promise.all(db.tables.map((t) => t.clear())),
    );
  }
}
