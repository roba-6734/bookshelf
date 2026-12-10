/**
 * Turning the lines read from a photographed page into a quote: drop the
 * noise, find the page number in the margin, and re-join words that were
 * split across lines.
 */

export interface PageLine {
  text: string;
  /** top and bottom of the line, in image pixels */
  y0: number;
  y1: number;
}

const MARGIN = 0.15;

/** A number standing alone in the top or bottom margin is the page number. */
export function findPageNumber(lines: readonly PageLine[], height: number): number | undefined {
  for (const l of lines) {
    const t = l.text.replace(/[^0-9a-z]/gi, '');
    if (!/^\d{1,4}$/.test(t)) continue;
    if (l.y1 < height * MARGIN || l.y0 > height * (1 - MARGIN)) {
      const n = Number(t);
      if (n > 0) return n;
    }
  }
  return undefined;
}

/** The lines worth offering: not the page number, not stray marks. */
export function quoteLines(lines: readonly PageLine[], height: number): string[] {
  const page = findPageNumber(lines, height);
  return lines
    .map((l) => ({ ...l, text: l.text.replace(/\s+/g, ' ').trim() }))
    .filter((l) => (l.text.match(/\p{L}/gu)?.length ?? 0) >= 2)
    .filter((l) => page === undefined || l.text.replace(/[^0-9]/g, '') !== String(page) || /\p{L}{3}/u.test(l.text))
    .map((l) => l.text);
}

/** Joins lines into running text, mending words hyphenated at a line break. */
export function joinLines(lines: readonly string[]): string {
  let out = '';
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (!out) out = line;
    else if (/\p{L}-$/u.test(out) && /^\p{Ll}/u.test(line)) out = out.slice(0, -1) + line;
    else out += ' ' + line;
  }
  return out;
}
