import { processCover } from '../lib/coverPipeline';
import { library } from './library';
import { DEFAULT_SHELF } from './shelves';
import type { Book, Rating, ReadingStatus, Shelf } from './types';

interface SeedBook {
  title: string;
  author: string;
  year?: number;
  pageCount?: number;
  openLibraryKey?: string;
  cover: string;
  dateStarted?: string;
  dateFinished?: string;
  rating?: Rating;
  tags: string[];
}

// Two sample shelves, so the shelf filter has something to show.
const FAVOURITES: Shelf = { id: 'shelf-favourites', name: 'Favourites', order: 1 };
const REREAD: Shelf = { id: 'shelf-reread', name: 'To re-read', order: 2 };
const REREAD_TITLES = new Set(['Middlemarch', 'The Odyssey', 'Moby Dick']);
// One book on the go and one waiting, so the reading statuses have something to show.
const STATUS_BY_TITLE: Record<string, ReadingStatus> = {
  'The Count of Monte Cristo': 'reading',
  'Little Women': 'to-read',
};

/**
 * Loads the sample classics from /public/seed. Covers go through the same
 * pipeline as a real photo, so the seed exercises spine colour extraction.
 */
export async function seedLibrary(): Promise<number> {
  const res = await fetch('/seed/books.json');
  if (!res.ok) throw new Error('Sample books are missing. Run npm run seed:covers.');
  const seeds = (await res.json()) as SeedBook[];
  await Promise.all([DEFAULT_SHELF, FAVOURITES, REREAD].map((sh) => library.putShelf(sh)));

  await Promise.all(
    seeds.map(async (s) => {
      const imageRes = await fetch(s.cover);
      const cover = await processCover(await imageRes.blob());
      const id = crypto.randomUUID();
      const coverBlobId = crypto.randomUUID();
      const stamp = new Date(`${s.dateFinished ?? '2026-01-01'}T18:00:00Z`).toISOString();
      await library.putCover({ id: coverBlobId, blob: cover.blob, width: cover.width, height: cover.height });
      const book: Book = {
        id,
        title: s.title,
        author: s.author,
        year: s.year,
        pageCount: s.pageCount,
        openLibraryKey: s.openLibraryKey,
        coverBlobId,
        coverAspect: cover.width / cover.height,
        spineColor: cover.spineColor,
        spineTextColor: cover.spineTextColor,
        shelfIds: [
          DEFAULT_SHELF.id,
          ...(s.rating === 5 ? [FAVOURITES.id] : []),
          ...(REREAD_TITLES.has(s.title) ? [REREAD.id] : []),
        ],
        status: STATUS_BY_TITLE[s.title],
        dateStarted: STATUS_BY_TITLE[s.title] === 'to-read' ? undefined : s.dateStarted,
        dateFinished: STATUS_BY_TITLE[s.title] ? undefined : s.dateFinished,
        rating: STATUS_BY_TITLE[s.title] ? undefined : s.rating,
        tags: s.tags,
        createdAt: stamp,
        updatedAt: stamp,
      };
      await library.putBook(book);
    }),
  );
  return seeds.length;
}
