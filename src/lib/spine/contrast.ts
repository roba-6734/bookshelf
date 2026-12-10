/** WCAG 2.x contrast maths. */

export type RGB = readonly [number, number, number];

export const AA_NORMAL = 4.5;

export function hexToRgb(hex: string): RGB {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m?.[1]) throw new Error(`Not a hex colour: ${hex}`);
  let h = m[1];
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex([r, g, b]: RGB): string {
  const to = (v: number) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`.toUpperCase();
}

function channel(v: number): number {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(color: string | RGB): number {
  const [r, g, b] = typeof color === 'string' ? hexToRgb(color) : color;
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(a: string | RGB, b: string | RGB): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Palette paper and ink, tried after the cover's own colours. */
export const WOVE = '#F5F5F1';
export const GRAPHITE = '#272926';

/**
 * Picks spine text that meets AA against `background`.
 * Order: the cover's own colours (so a navy cover can keep its gold lettering),
 * then the palette's paper/ink, then pure white/black. The last pair always
 * reaches at least 4.58:1, so the result is guaranteed to pass.
 */
export function pickTextColor(background: string, coverCandidates: readonly string[] = []): string {
  for (const c of coverCandidates) {
    if (contrastRatio(background, c) >= AA_NORMAL) return c.toUpperCase();
  }
  const bestOf = (light: string, dark: string) =>
    contrastRatio(background, light) >= contrastRatio(background, dark) ? light : dark;
  const palette = bestOf(WOVE, GRAPHITE);
  if (contrastRatio(background, palette) >= AA_NORMAL) return palette;
  return bestOf('#FFFFFF', '#000000');
}
