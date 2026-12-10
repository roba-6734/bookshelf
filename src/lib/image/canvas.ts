/** Browser-only image helpers (canvas). Pure colour maths lives in lib/spine. */

export async function decode(blob: Blob): Promise<ImageBitmap> {
  return createImageBitmap(blob);
}

function canvasFor(w: number, h: number): OffscreenCanvas | HTMLCanvasElement {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function ctx2d(c: OffscreenCanvas | HTMLCanvasElement) {
  const ctx = c.getContext('2d', { willReadFrequently: true }) as
    | OffscreenCanvasRenderingContext2D
    | CanvasRenderingContext2D
    | null;
  if (!ctx) throw new Error('Canvas 2D is not available');
  return ctx;
}

/** Downscaled RGBA pixels for colour analysis (64px on the long edge). */
export function samplePixels(image: ImageBitmap | HTMLCanvasElement, longEdge = 64): Uint8ClampedArray {
  const scale = Math.min(1, longEdge / Math.max(image.width, image.height));
  const w = Math.max(1, Math.round(image.width * scale));
  const h = Math.max(1, Math.round(image.height * scale));
  const c = canvasFor(w, h);
  const ctx = ctx2d(c);
  ctx.drawImage(image, 0, 0, w, h);
  return ctx.getImageData(0, 0, w, h).data;
}

async function toBlob(c: OffscreenCanvas | HTMLCanvasElement, type: string, quality: number) {
  if ('convertToBlob' in c) return c.convertToBlob({ type, quality });
  return new Promise<Blob | null>((resolve) => c.toBlob(resolve, type, quality));
}

/**
 * Resizes to at most `longEdge` px and re-encodes as WebP (JPEG where the
 * browser can't encode WebP, e.g. older Safari).
 */
export async function compressCover(
  image: ImageBitmap,
  longEdge = 800,
): Promise<{ blob: Blob; width: number; height: number }> {
  const scale = Math.min(1, longEdge / Math.max(image.width, image.height));
  const width = Math.round(image.width * scale);
  const height = Math.round(image.height * scale);
  const c = canvasFor(width, height);
  const ctx = ctx2d(c);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, 0, 0, width, height);
  let blob = await toBlob(c, 'image/webp', 0.82);
  if (!blob || blob.type !== 'image/webp') blob = await toBlob(c, 'image/jpeg', 0.85);
  if (!blob) throw new Error('Could not encode the cover image');
  return { blob, width, height };
}
