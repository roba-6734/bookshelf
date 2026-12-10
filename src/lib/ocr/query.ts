/**
 * Turns words read off a cover into an Open Library query. The title is
 * usually the biggest type on a cover, so words are ranked by their height.
 */

export interface OcrWord {
  text: string;
  confidence: number;
  /** Bounding box in image pixels. */
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Cover furniture that is rarely part of the title or author. */
const NOISE = new Set([
  'a', 'an', 'the', 'of', 'and', 'by', 'novel', 'edition', 'classics', 'classic', 'penguin', 'vintage',
  'translated', 'translation', 'introduction', 'with', 'new', 'york', 'times', 'bestseller', 'bestselling',
  'author', 'winner', 'prize', 'award', 'books', 'press', 'unabridged', 'complete', 'illustrated', 'from',
]);

export function cleanWord(text: string): string {
  return text
    .normalize('NFC')
    .replace(/[^\p{L}\p{N}'’-]/gu, '')
    .replace(/^['’-]+|['’-]+$/g, '');
}

export function buildQuery(words: readonly OcrWord[], maxWords = 7): string {
  const usable = words
    .map((w) => ({ ...w, text: cleanWord(w.text), h: w.y1 - w.y0 }))
    .filter((w) => w.confidence >= 55 && w.text.length >= 2 && /\p{L}/u.test(w.text))
    // OCR noise often looks like "lll" or "iiI"
    .filter((w) => !/^(.)\1{2,}$/i.test(w.text));
  if (usable.length === 0) return '';
  const tallest = Math.max(...usable.map((w) => w.h));
  const big = usable.filter((w) => w.h >= tallest * 0.4);
  const ranked = [...big].sort((a, b) => b.h - a.h);
  const picked = new Set<(typeof usable)[number]>();
  for (const w of ranked) {
    if (picked.size >= maxWords) break;
    if (NOISE.has(w.text.toLowerCase()) && ranked.length > 3) continue;
    picked.add(w);
  }
  // Back into reading order: top to bottom, then left to right.
  return [...picked]
    .sort((a, b) => (Math.abs(a.y0 - b.y0) > Math.min(a.h, b.h) / 2 ? a.y0 - b.y0 : a.x0 - b.x0))
    .map((w) => w.text)
    .join(' ');
}

const area = (w: OcrWord) => Math.max(0, w.x1 - w.x0) * Math.max(0, w.y1 - w.y0);
function overlap(a: OcrWord, b: OcrWord): number {
  const x = Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0));
  const y = Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
  const inter = x * y;
  return inter / (area(a) + area(b) - inter || 1);
}

/**
 * Merges words from several OCR passes (already in the same coordinates).
 * Where two readings cover the same spot, the more confident one wins.
 */
export function mergePasses(passes: readonly OcrWord[][]): OcrWord[] {
  const kept: OcrWord[] = [];
  for (const w of passes.flat().sort((a, b) => b.confidence - a.confidence)) {
    if (!w.text.trim()) continue;
    if (kept.some((k) => overlap(k, w) > 0.5)) continue;
    kept.push(w);
  }
  return kept;
}

/**
 * Queries to try in order. Open Library needs every word to match, so one
 * misread word can sink a long query: fall back to the biggest few words.
 */
export function buildQueries(words: readonly OcrWord[]): string[] {
  return [...new Set([buildQuery(words, 7), buildQuery(words, 4), buildQuery(words, 2)])].filter(Boolean);
}
