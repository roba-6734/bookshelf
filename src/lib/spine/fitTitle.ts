/**
 * Fits a spine title the way a book designer would: first narrow the type
 * (Archivo's width axis), then break onto two lines if the spine is thick
 * enough, then shrink, and only as a last resort truncate.
 *
 * `measure` returns the advance width of a string; injected so this stays
 * pure and testable (the app uses canvas measureText).
 */

export type Measure = (text: string, sizePx: number, stretchPct: number) => number;

/** Canvas can only select these widths (CSS font-stretch keywords). */
export const STRETCHES = [87.5, 75, 62.5] as const;
export type Stretch = (typeof STRETCHES)[number];

export interface FitOptions {
  /** Room along the spine (the text's line length), px. */
  length: number;
  /** Room across the spine, px. */
  thickness: number;
  baseSize: number;
  minSize: number;
  lineHeight?: number;
}

export interface FitResult {
  lines: string[];
  size: number;
  stretch: Stretch;
  truncated: boolean;
}

/** Best two-line split: the word break that makes the longer line shortest. */
export function splitTwoLines(text: string, measureAt: (s: string) => number): [string, string] | null {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length < 2) return null;
  let best: [string, string] | null = null;
  let bestWidth = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ');
    const b = words.slice(i).join(' ');
    const w = Math.max(measureAt(a), measureAt(b));
    if (w < bestWidth) {
      bestWidth = w;
      best = [a, b];
    }
  }
  return best;
}

export function fitTitle(text: string, measure: Measure, opts: FitOptions): FitResult {
  const { length, thickness, baseSize, minSize, lineHeight = 1.08 } = opts;
  const maxLinesAt = (size: number) => (thickness >= 2 * size * lineHeight + 8 ? 2 : 1);

  const tryFit = (size: number, stretch: Stretch, lines: 1 | 2): string[] | null => {
    if (lines === 1) return measure(text, size, stretch) <= length ? [text] : null;
    const split = splitTwoLines(text, (s) => measure(s, size, stretch));
    if (!split) return null;
    return split.every((l) => measure(l, size, stretch) <= length) ? split : null;
  };

  // 1. One line at full size, narrowing as needed.
  for (const stretch of STRETCHES) {
    const lines = tryFit(baseSize, stretch, 1);
    if (lines) return { lines, size: baseSize, stretch, truncated: false };
  }
  // 2. Two lines at full size, if the spine is thick enough.
  if (maxLinesAt(baseSize) === 2) {
    for (const stretch of STRETCHES) {
      const lines = tryFit(baseSize, stretch, 2);
      if (lines) return { lines, size: baseSize, stretch, truncated: false };
    }
  }
  // 3. Narrowest width, shrinking the size.
  for (let size = baseSize - 1; size >= minSize; size--) {
    const lines = tryFit(size, 62.5, 1) ?? (maxLinesAt(size) === 2 ? tryFit(size, 62.5, 2) : null);
    if (lines) return { lines, size, stretch: 62.5, truncated: false };
  }
  // 4. Truncate (CSS ellipsis does the cutting).
  const lines =
    maxLinesAt(minSize) === 2
      ? (splitTwoLines(text, (s) => measure(s, minSize, 62.5)) ?? [text])
      : [text];
  return { lines, size: minSize, stretch: 62.5, truncated: true };
}
