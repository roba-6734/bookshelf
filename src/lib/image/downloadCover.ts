/**
 * Fetches a cover from Open Library into a canvas, so a book found by search
 * or barcode gets its real cover and spine colour without a photo. Tries each
 * address in turn; anything that isn't a real cover image is skipped.
 */
export async function downloadCover(urls: readonly string[], signal?: AbortSignal): Promise<HTMLCanvasElement | null> {
  for (const url of urls) {
    try {
      const res = await fetch(url, { signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(15_000)]) : AbortSignal.timeout(15_000) });
      if (!res.ok) continue;
      const blob = await res.blob();
      if (!blob.type.startsWith('image/') || blob.size < 1500) continue; // a 1x1 "no cover" stand-in
      const bitmap = await createImageBitmap(blob);
      try {
        if (bitmap.width < 40 || bitmap.height < 40) continue;
        const canvas = document.createElement('canvas');
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        canvas.getContext('2d')!.drawImage(bitmap, 0, 0);
        return canvas;
      } finally {
        bitmap.close();
      }
    } catch {
      if (signal?.aborted) return null;
    }
  }
  return null;
}
