/** Spine size from real book data. All values in px at desktop scale. */

export const THICKNESS_MIN = 18;
export const THICKNESS_MAX = 56;
export const THICKNESS_DEFAULT = 32;
const PAGES_THIN = 100;
const PAGES_THICK = 1000;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Linear from 100 pages (18px) to 1000 pages (56px), clamped. */
export function spineThickness(pageCount?: number | null): number {
  if (pageCount == null || !Number.isFinite(pageCount) || pageCount <= 0) return THICKNESS_DEFAULT;
  const t = (pageCount - PAGES_THIN) / (PAGES_THICK - PAGES_THIN);
  return Math.round(clamp(THICKNESS_MIN + t * (THICKNESS_MAX - THICKNESS_MIN), THICKNESS_MIN, THICKNESS_MAX));
}

export const HEIGHT_MIN = 180;
export const HEIGHT_MAX = 240;
export const HEIGHT_DEFAULT = 210;
const ASPECT_TALL = 0.6; // narrow, tall covers (mass-market, many hardbacks)
const ASPECT_SHORT = 0.75; // squat covers

/** Taller covers (smaller width/height) make taller books. */
export function spineHeight(coverAspect?: number | null): number {
  if (coverAspect == null || !Number.isFinite(coverAspect) || coverAspect <= 0) return HEIGHT_DEFAULT;
  const t = (coverAspect - ASPECT_TALL) / (ASPECT_SHORT - ASPECT_TALL);
  return Math.round(clamp(HEIGHT_MAX - t * (HEIGHT_MAX - HEIGHT_MIN), HEIGHT_MIN, HEIGHT_MAX));
}
