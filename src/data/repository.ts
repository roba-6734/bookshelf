import type { Book, BookBundle, Cover, LibrarySnapshot, Note, Quote, Shelf } from './types';

/**
 * The storage seam. Components never talk to IndexedDB directly; they use the
 * hooks in ./hooks.ts, which call this interface. A sync-backed implementation
 * can replace the Dexie one later without touching the UI.
 */
export interface LibraryRepository {
  listBooks(): Promise<Book[]>;
  getBook(id: string): Promise<Book | undefined>;
  putBook(book: Book): Promise<void>;
  updateBook(id: string, changes: Partial<Omit<Book, 'id'>>): Promise<void>;
  /** Removes the book and everything it owns; returns it so it can be restored. */
  deleteBook(id: string): Promise<BookBundle | undefined>;
  restoreBook(bundle: BookBundle): Promise<void>;
  /** Your own order: each listed book's shelfOrder becomes its index. Not an edit, so updatedAt stays. */
  arrangeBooks(ids: readonly string[]): Promise<void>;

  getNote(bookId: string): Promise<Note | undefined>;
  saveNote(bookId: string, markdown: string): Promise<void>;

  listQuotes(bookId: string): Promise<Quote[]>;
  /** Every note and quote, for searching what you wrote. */
  listWritings(): Promise<{ notes: Note[]; quotes: Quote[] }>;
  putQuote(quote: Quote): Promise<void>;
  deleteQuote(id: string): Promise<void>;

  listShelves(): Promise<Shelf[]>;
  putShelf(shelf: Shelf): Promise<void>;

  getCover(id: string): Promise<Cover | undefined>;
  putCover(cover: Cover): Promise<void>;
  deleteCover(id: string): Promise<void>;

  deleteShelf(id: string): Promise<void>;

  /** Everything, for export. */
  exportAll(): Promise<LibrarySnapshot>;
  /** Adds or replaces by id; nothing is deleted. */
  importAll(snapshot: LibrarySnapshot): Promise<void>;

  countBooks(): Promise<number>;
  clearAll(): Promise<void>;
}
