// Copies the OCR engine and English model into public/ocr, so reading a cover
// never fetches anything from a CDN. Runs before dev and build.
import { copyFile, mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';

const root = join(import.meta.dirname, '..');
const out = join(root, 'public', 'ocr');
const nm = (...p) => join(root, 'node_modules', ...p);
await mkdir(out, { recursive: true });

const exists = (p) => stat(p).then(() => true, () => false);
const files = [
  [nm('tesseract.js', 'dist', 'worker.min.js'), 'worker.min.js'],
  ...['tesseract-core-lstm.wasm.js', 'tesseract-core-simd-lstm.wasm.js', 'tesseract-core-relaxedsimd-lstm.wasm.js'].map(
    (f) => [nm('tesseract.js-core', f), f],
  ),
];
for (const [from, name] of files) await copyFile(from, join(out, name));

// "best_int": accurate and small. Stored uncompressed (gzip: false in the app),
// because dev servers may serve .gz with Content-Encoding and double-decode it.
const model = join(out, 'eng.traineddata');
if (!(await exists(model))) {
  const gz = await readFile(nm('@tesseract.js-data', 'eng', '4.0.0_best_int', 'eng.traineddata.gz'));
  await writeFile(model, gunzipSync(gz));
}
console.log('OCR assets ready in public/ocr');
