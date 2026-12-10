import { flattenedSize, warpQuad, type Quad } from './perspective';

/** A photo decoded and scaled down to a working size for cropping. */
export interface Photo {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  /** Object URL of the working copy, for <img> display. */
  url: string;
}

const WORKING_EDGE = 2000;

export class PhotoError extends Error {}

export async function loadPhoto(file: Blob): Promise<Photo> {
  let bitmap: ImageBitmap;
  try {
    // Respects EXIF orientation, so phone photos come in upright.
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new PhotoError('Couldn’t open that image. Try a JPEG or PNG.');
  }
  const scale = Math.min(1, WORKING_EDGE / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const blob = await canvasBlob(canvas, 'image/jpeg', 0.9);
  return { canvas, width, height, url: URL.createObjectURL(blob) };
}

/** Straightens the quad into a flat cover image. */
export function flatten(photo: Photo, quad: Quad): HTMLCanvasElement {
  const { width, height } = flattenedSize(quad, 1200);
  const src = photo.canvas.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, photo.width, photo.height);
  const pixels = warpQuad(src, quad, width, height);
  const out = document.createElement('canvas');
  out.width = width;
  out.height = height;
  out.getContext('2d')!.putImageData(new ImageData(pixels, width, height), 0, 0);
  return out;
}

export function canvasBlob(canvas: HTMLCanvasElement, type = 'image/jpeg', quality = 0.9): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode image'))), type, quality),
  );
}

/** The whole photo, or a frame inset from its edges, as starting corners. */
export function startingQuad(w: number, h: number): Quad {
  const aspect = w / h;
  // A clean scan or downloaded cover usually fills the image; a phone photo doesn't.
  const looksLikeScan = aspect > 0.55 && aspect < 0.8 && Math.max(w, h) <= 1600;
  const ix = looksLikeScan ? 0 : w * 0.12;
  const iy = looksLikeScan ? 0 : h * 0.1;
  return [
    { x: ix, y: iy },
    { x: w - ix, y: iy },
    { x: w - ix, y: h - iy },
    { x: ix, y: h - iy },
  ];
}

/** A narrow frame down the middle, the way a spine usually sits in a photo (either way up). */
export function spineQuad(w: number, h: number): Quad {
  const across = w > h; // photographed lying down
  const ix = across ? w * 0.1 : w * 0.42;
  const iy = across ? h * 0.42 : h * 0.1;
  return [
    { x: ix, y: iy },
    { x: w - ix, y: iy },
    { x: w - ix, y: h - iy },
    { x: ix, y: h - iy },
  ];
}

export function wholeQuad(w: number, h: number): Quad {
  return [
    { x: 0, y: 0 },
    { x: w, y: 0 },
    { x: w, y: h },
    { x: 0, y: h },
  ];
}
