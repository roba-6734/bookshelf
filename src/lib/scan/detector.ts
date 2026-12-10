/**
 * The barcode reader, loaded only when you tap Scan. The browser's own reader
 * where there is one (Chrome on Android); otherwise ZXing compiled to
 * WebAssembly, served from this site (public/scan), never from a CDN.
 */
type Detector = { detect(source: ImageBitmapSource): Promise<{ rawValue: string }[]> };

const FORMATS = ['ean_13'] as const; // ISBNs are printed as EAN-13 (978/979…)

let ready: Promise<Detector> | null = null;

export function loadDetector(): Promise<Detector> {
  ready ??= (async () => {
    const Native = (globalThis as { BarcodeDetector?: { new (o: object): Detector; getSupportedFormats(): Promise<string[]> } })
      .BarcodeDetector;
    if (Native && (await Native.getSupportedFormats().catch((): string[] => [])).includes('ean_13')) {
      return new Native({ formats: FORMATS });
    }
    const { BarcodeDetector, prepareZXingModule } = await import('barcode-detector/ponyfill');
    const wasm = new URL(`${import.meta.env.BASE_URL}scan/zxing_reader.wasm`, location.origin).href;
    prepareZXingModule({
      overrides: { locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasm : prefix + path) },
      fireImmediately: true,
    });
    return new BarcodeDetector({ formats: [...FORMATS] });
  })();
  ready.catch(() => (ready = null)); // let a failed load be retried
  return ready;
}
