/**
 * In-browser OCR with tesseract.js, loaded only when a cover is being read.
 * The engine and English model are served from /ocr (see
 * scripts/copy-ocr-assets.mjs), so nothing is fetched from a CDN and the
 * image never leaves the device.
 */
import { mergePasses, type OcrWord } from './query';
import type { PageLine } from './pageText';

type TesseractWorker = import('tesseract.js').Worker;
let workerPromise: Promise<TesseractWorker> | null = null;

// The app may be served under a sub-path (BASE_URL), e.g. /bookshelf/ on GitHub Pages.
const abs = (path: string) => new URL(import.meta.env.BASE_URL + path, window.location.origin).href;

function getWorker(): Promise<TesseractWorker> {
  workerPromise ??= (async () => {
    const { createWorker, OEM } = await import('tesseract.js');
    const worker = await createWorker('eng', OEM.LSTM_ONLY, {
      workerPath: abs('ocr/worker.min.js'),
      corePath: abs('ocr/'),
      langPath: abs('ocr'),
      gzip: false,
      logger: (m: { status: string; progress: number }) => {
        if (m.status === 'recognizing text') progressListener?.(m.progress);
      },
    });
    return worker;
  })().catch((e) => {
    workerPromise = null;
    throw e;
  });
  return workerPromise;
}
let progressListener: ((p: number) => void) | undefined;

/** Starts loading the engine early (e.g. while the person straightens the cover). */
export function warmUpOcr(): void {
  void getWorker().catch(() => {});
}

/**
 * Tesseract reads best when letters are roughly 20–60px tall, and covers mix
 * huge titles with small print, so the cover is read at three sizes and the
 * words merged. Each pass takes a fraction of a second.
 */
const PASSES = [450, 650, 900];

export async function readCover(image: HTMLCanvasElement, onProgress?: (p: number) => void): Promise<OcrWord[]> {
  const worker = await getWorker();
  // Covers have scattered text in many sizes: find it wherever it is.
  const { PSM } = await import('tesseract.js');
  await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
  const passes: OcrWord[][] = [];
  for (const [i, edge] of PASSES.entries()) {
    progressListener = (p) => onProgress?.((i + p) / PASSES.length);
    const { canvas, scale } = prepare(image, edge);
    const { data } = await worker.recognize(canvas, {}, { blocks: true });
    const words: OcrWord[] = [];
    for (const block of data.blocks ?? [])
      for (const para of block.paragraphs)
        for (const line of para.lines)
          for (const w of line.words)
            words.push({
              text: w.text,
              confidence: w.confidence,
              x0: w.bbox.x0 / scale,
              y0: w.bbox.y0 / scale,
              x1: w.bbox.x1 / scale,
              y1: w.bbox.y1 / scale,
            });
    passes.push(words);
  }
  progressListener = undefined;
  const merged = mergePasses(passes);
  if (import.meta.env.DEV) (window as unknown as { lastOcr: unknown }).lastOcr = merged; // for debugging
  return merged;
}

/**
 * A photographed page: dense lines of small print, read once at a size where
 * body text is comfortably legible to the engine, in reading order.
 */
const PAGE_EDGE = 1500; // ~1s on a laptop; body text reads cleanly from 1300 up

export async function readPage(image: HTMLCanvasElement, onProgress?: (p: number) => void): Promise<PageLine[]> {
  const worker = await getWorker();
  const { PSM } = await import('tesseract.js');
  await worker.setParameters({ tessedit_pageseg_mode: PSM.AUTO });
  progressListener = onProgress;
  try {
    const { canvas, scale } = prepare(image, Math.min(PAGE_EDGE, Math.max(image.width, image.height)));
    const { data } = await worker.recognize(canvas, {}, { blocks: true });
    const lines: PageLine[] = [];
    for (const block of data.blocks ?? [])
      for (const para of block.paragraphs)
        for (const line of para.lines)
          lines.push({ text: line.text, y0: line.bbox.y0 / scale, y1: line.bbox.y1 / scale });
    return lines;
  } finally {
    progressListener = undefined;
  }
}

/** Grey, contrast stretched, scaled so the long edge is `edge` px. */
function prepare(image: HTMLCanvasElement, edge: number): { canvas: HTMLCanvasElement; scale: number } {
  const scale = edge / Math.max(image.width, image.height);
  const w = Math.round(image.width * scale);
  const h = Math.round(image.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, 0, 0, w, h);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const hist = new Uint32Array(256);
  for (let i = 0; i < d.length; i += 4) {
    const g = Math.round(0.299 * d[i]! + 0.587 * d[i + 1]! + 0.114 * d[i + 2]!);
    d[i] = g;
    hist[g]!++;
  }
  // stretch between the 1st and 99th percentiles
  const n = w * h;
  let lo = 0;
  let hi = 255;
  for (let acc = 0; lo < 255 && (acc += hist[lo]!) < n * 0.01; ) lo++;
  for (let acc = 0; hi > 0 && (acc += hist[hi]!) < n * 0.01; ) hi--;
  const span = Math.max(1, hi - lo);
  for (let i = 0; i < d.length; i += 4) {
    const v = Math.min(255, Math.max(0, ((d[i]! - lo) * 255) / span));
    d[i] = d[i + 1] = d[i + 2] = v;
  }
  ctx.putImageData(img, 0, 0);
  return { canvas, scale };
}
