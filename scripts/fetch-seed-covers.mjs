// Downloads the sample library's covers and metadata from Open Library, once.
// Output: public/seed/*.jpg and public/seed/books.json (committed, so the app
// never fetches them at runtime). Run with: npm run seed:covers
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const OUT = join(import.meta.dirname, '..', 'public', 'seed');

// Public-domain classics, with a plausible reading history for the demo shelf.
const BOOKS = [
  { q: 'The Moonstone Wilkie Collins', started: '2026-10-03', finished: '2026-10-21', rating: 4, tags: ['mystery', 'victorian'] },
  { q: 'Middlemarch George Eliot', started: '2026-07-02', finished: '2026-09-14', rating: 5, tags: ['victorian'] },
  { q: 'Moby Dick Herman Melville', started: '2026-04-11', finished: '2026-06-20', rating: 4, tags: ['sea'] },
  { q: 'Pride and Prejudice Jane Austen', started: '2026-03-01', finished: '2026-03-19', rating: 5, tags: ['re-read'] },
  { q: 'Frankenstein Mary Shelley', title: 'Frankenstein', started: '2026-02-08', finished: '2026-02-20', rating: 4, tags: ['gothic'] },
  { q: 'Dracula Bram Stoker', started: '2026-01-10', finished: '2026-02-01', rating: 3, tags: ['gothic', 'victorian'] },
  { q: 'Wuthering Heights Emily Bronte', started: '2025-11-20', finished: '2025-12-12', rating: 4, tags: ['gothic'] },
  { q: 'Jane Eyre Charlotte Bronte', started: '2025-10-02', finished: '2025-11-01', rating: 5, tags: ['victorian'] },
  { q: 'The Odyssey Homer', title: 'The Odyssey', author: 'Homer', started: '2025-08-14', finished: '2025-09-22', rating: 4, tags: ['epic', 'sea'] },
  { q: 'The Picture of Dorian Gray Oscar Wilde', started: '2025-07-01', finished: '2025-07-09', rating: 4, tags: ['gothic'] },
  { q: 'Heart of Darkness Joseph Conrad', started: '2025-06-03', finished: '2025-06-07', rating: 3, tags: ['sea'] },
  { q: 'Little Women Louisa May Alcott', started: '2025-04-12', finished: '2025-05-18', rating: 4, tags: ['re-read'] },
  { q: 'The Count of Monte Cristo Alexandre Dumas', title: 'The Count of Monte Cristo', started: '2025-01-05', finished: '2025-03-30', rating: 5, tags: ['adventure'] },
];

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const UA = { 'User-Agent': 'my-library-seed-script/0.1 (local development)' };

await mkdir(OUT, { recursive: true });
const out = [];
for (const b of BOOKS) {
  const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(b.q)}&limit=5&fields=key,title,author_name,first_publish_year,number_of_pages_median,cover_i`;
  const res = await fetch(url, { headers: UA });
  if (!res.ok) throw new Error(`Search failed for ${b.q}: ${res.status}`);
  const doc = (await res.json()).docs.find((d) => d.cover_i);
  if (!doc) {
    console.warn(`No cover for ${b.q}, skipping`);
    continue;
  }
  const title = b.title ?? doc.title;
  const author = b.author ?? doc.author_name?.[0] ?? 'Unknown';
  const file = `${slug(title)}.jpg`;
  const img = await fetch(`https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg`, { headers: UA });
  if (!img.ok) throw new Error(`Cover failed for ${b.q}: ${img.status}`);
  await writeFile(join(OUT, file), Buffer.from(await img.arrayBuffer()));
  out.push({
    title,
    author,
    year: doc.first_publish_year,
    pageCount: doc.number_of_pages_median,
    openLibraryKey: doc.key,
    cover: `/seed/${file}`,
    dateStarted: b.started,
    dateFinished: b.finished,
    rating: b.rating,
    tags: b.tags,
  });
  console.log(`✓ ${title} (${author}, ${doc.number_of_pages_median ?? '?'} pp)`);
}
await writeFile(join(OUT, 'books.json'), JSON.stringify(out, null, 2) + '\n');
console.log(`Wrote ${out.length} books to public/seed/`);
