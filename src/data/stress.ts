import { pickTextColor, rgbToHex } from '../lib/spine/contrast';
import { labToRgb } from '../lib/spine/color';
import { library } from './library';
import type { Book } from './types';

/** Dev only: fills the shelf with `total` generated books for performance checks. */
export async function stressLibrary(total: number): Promise<number> {
  const existing = await library.listBooks();
  const coverIds = existing.map((b) => b.coverBlobId);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rnd() * xs.length)]!;
  const A = ['The', 'A', '', '', 'Our', 'Some'];
  const N = ['Lantern', 'Harbour', 'Orchard', 'Winter', 'Archive', 'River', 'Garden', 'Signal', 'Atlas', 'Weather', 'House', 'Mirror', 'Ledger', 'Comet'];
  const S = ['', '', 'of Small Things', 'at Dusk', 'and the Sea', 'in Pieces', 'Keeper', 'Years'];
  const F = ['Ada', 'Tomas', 'Ines', 'Kofi', 'Mei', 'Ruth', 'Olu', 'Sanne', 'Ravi', 'Lena'];
  const L = ['Okafor', 'Lindqvist', 'Moreau', 'Tanaka', 'Haddad', 'Novak', 'Ferreira', 'Abebe', 'Kowalski'];

  const books: Book[] = [];
  for (let i = existing.length; i < total; i++) {
    const lab: [number, number, number] = [20 + rnd() * 70, (rnd() - 0.5) * 100, (rnd() - 0.5) * 100];
    const spineColor = rgbToHex(labToRgb(lab));
    const d = new Date(2019, 0, 1 + Math.floor(rnd() * 2900)).toISOString().slice(0, 10);
    const stamp = new Date().toISOString();
    books.push({
      id: crypto.randomUUID(),
      title: [pick(A), pick(N), pick(S)].filter(Boolean).join(' '),
      author: `${pick(F)} ${pick(L)}`,
      pageCount: Math.round(80 + rnd() * 1000),
      coverAspect: 0.6 + rnd() * 0.15,
      coverBlobId: coverIds.length ? pick(coverIds) : 'none',
      spineColor,
      spineTextColor: pickTextColor(spineColor),
      shelfIds: [],
      tags: ['generated'],
      dateFinished: d,
      createdAt: stamp,
      updatedAt: stamp,
    });
  }
  for (const b of books) await library.putBook(b);
  return books.length;
}
