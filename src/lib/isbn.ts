/**
 * ISBNs as people type them and as barcodes carry them. Everything becomes a
 * checked ISBN-13 (978/979), or undefined: a typo shouldn't send a search
 * for the wrong book.
 */
export function toIsbn13(input: string): string | undefined {
  const s = input.replace(/^isbn(-1[03])?:?/i, '').replace(/[\s-]/g, '').toUpperCase();
  if (/^\d{13}$/.test(s)) return /^97[89]/.test(s) && check13(s.slice(0, 12)) === s[12] ? s : undefined;
  if (/^\d{9}[\dX]$/.test(s)) {
    if (check10(s.slice(0, 9)) !== s[9]) return undefined;
    const core = `978${s.slice(0, 9)}`;
    return core + check13(core);
  }
  return undefined;
}

function check13(twelve: string): string {
  const sum = [...twelve].reduce((n, d, i) => n + Number(d) * (i % 2 ? 3 : 1), 0);
  return String((10 - (sum % 10)) % 10);
}

function check10(nine: string): string {
  const sum = [...nine].reduce((n, d, i) => n + Number(d) * (10 - i), 0);
  const c = (11 - (sum % 11)) % 11;
  return c === 10 ? 'X' : String(c);
}

/** Looks like an ISBN attempt (mostly digits), even if it doesn't check out. */
export const looksLikeIsbn = (input: string) => /^[\s\d-]{10,17}[\dxX]?$/.test(input.trim().replace(/^isbn:?\s*/i, ''));
