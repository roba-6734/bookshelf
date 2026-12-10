import { library } from '../../data/library';
import { DEFAULT_SHELF } from '../../data/shelves';
import type { Book, ReadingStatus } from '../../data/types';
import { processCover } from '../../lib/coverPipeline';
import { clothFor } from '../../lib/spine/clothColor';

export interface NewBookDetails {
  title: string;
  author: string;
  year?: number;
  pageCount?: number;
  openLibraryKey?: string;
  isbn?: string;
  status?: ReadingStatus;
  dateStarted?: string;
  dateFinished?: string;
}


/** Stores the cover (if any) and the book under the given id. */
export async function saveNewBook(id: string, details: NewBookDetails, cover: Blob | null): Promise<void> {
  const now = new Date().toISOString();
  let coverFields: Pick<Book, 'coverBlobId' | 'coverAspect' | 'spineColor' | 'spineTextColor'>;
  if (cover) {
    const processed = await processCover(cover);
    const coverBlobId = crypto.randomUUID();
    await library.putCover({ id: coverBlobId, blob: processed.blob, width: processed.width, height: processed.height });
    coverFields = {
      coverBlobId,
      coverAspect: processed.width / processed.height,
      spineColor: processed.spineColor,
      spineTextColor: processed.spineTextColor,
    };
  } else {
    coverFields = { coverBlobId: '', ...clothFor(details.title) };
  }
  if (!(await library.listShelves()).some((s) => s.id === DEFAULT_SHELF.id)) await library.putShelf(DEFAULT_SHELF);
  await library.putBook({
    id,
    ...details,
    ...coverFields,
    shelfIds: [DEFAULT_SHELF.id],
    tags: [],
    createdAt: now,
    updatedAt: now,
  });
}
