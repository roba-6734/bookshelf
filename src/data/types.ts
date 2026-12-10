export type Rating = 1 | 2 | 3 | 4 | 5;

/** Where a book stands with you. Books saved before statuses existed count as read. */
export type ReadingStatus = 'to-read' | 'reading' | 'read';

export interface Book {
  id: string;
  title: string;
  author: string;
  year?: number;
  pageCount?: number;
  openLibraryKey?: string;
  /** ISBN-13, when the book was found by its barcode or ISBN */
  isbn?: string;
  coverBlobId: string;
  /**
   * Cover width / height, copied from the cover so the shelf can size spines
   * without loading any images. Added to the brief's model (see DESIGN_NOTES).
   */
  coverAspect?: number;
  spineColor: string;
  spineTextColor: string;
  shelfIds: string[];
  /** Absent means read (see statusOf). Added to the brief's model. */
  status?: ReadingStatus;
  dateStarted?: string;
  dateFinished?: string;
  rating?: Rating;
  tags: string[];
  /** A photo of the real spine (in the covers table), shown on the shelf instead of cloth. */
  spinePhotoId?: string;
  /** The spine photo's width / height, standing upright: how thick the book stands. */
  spinePhotoAspect?: number;
  /** Place in your own arrangement (sort: Your order); unplaced books stand first. */
  shelfOrder?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Note {
  bookId: string;
  markdown: string;
  updatedAt: string;
}

export interface Quote {
  id: string;
  bookId: string;
  text: string;
  page?: number;
  createdAt: string;
}

export interface Shelf {
  id: string;
  name: string;
  order: number;
}

export interface Cover {
  id: string;
  blob: Blob;
  width: number;
  height: number;
}

/** The whole library, as exported and imported. */
export interface LibrarySnapshot {
  books: Book[];
  notes: Note[];
  quotes: Quote[];
  shelves: Shelf[];
  covers: Cover[];
}

/** Everything a book owns, used for delete-with-undo and export. */
export interface BookBundle {
  book: Book;
  note?: Note;
  quotes: Quote[];
  cover?: Cover;
  spine?: Cover;
}
