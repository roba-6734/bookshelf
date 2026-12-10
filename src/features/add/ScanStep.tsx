import { useEffect, useRef, useState } from 'react';
import { toIsbn13 } from '../../lib/isbn';
import controls from '../../ui/controls.module.css';
import styles from './ScanStep.module.css';

interface Props {
  onFound: (isbn: string) => void;
  onBack: () => void;
}

type State =
  | { kind: 'starting' }
  | { kind: 'looking'; wrongCode?: boolean }
  | { kind: 'found'; isbn: string }
  | { kind: 'failed'; message: string };

const INTERVAL = 180; // ms between reads: quick enough, gentle on a phone

/**
 * The camera, live, looking for the barcode on the back of a book. Reading
 * happens on the device. If the camera can't be used, a photo of the barcode
 * works too.
 */
export function ScanStep({ onFound, onBack }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  const [state, setState] = useState<State>({ kind: 'starting' });
  const done = useRef(false);

  const found = (isbn: string) => {
    if (done.current) return;
    done.current = true;
    navigator.vibrate?.(30);
    setState({ kind: 'found', isbn });
    setTimeout(() => onFound(isbn), 350); // a moment to see it was read
  };

  /** The first barcode that is an ISBN; notes a barcode that isn't one. */
  const pickIsbn = (codes: { rawValue: string }[]) => {
    for (const c of codes) {
      const isbn = toIsbn13(c.rawValue);
      if (isbn) return isbn;
    }
    if (codes.length) setState((s) => (s.kind === 'looking' && !s.wrongCode ? { kind: 'looking', wrongCode: true } : s));
    return undefined;
  };

  useEffect(() => {
    backRef.current?.focus({ preventScroll: true });
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setInterval> | undefined;
    let live = true;
    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setState({ kind: 'failed', message: 'This browser can’t use the camera here. Photograph the barcode instead.' });
        return;
      }
      try {
        const [detector, media] = await Promise.all([
          import('../../lib/scan/detector').then((m) => m.loadDetector()),
          navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
            audio: false,
          }),
        ]);
        stream = media;
        if (!live) return;
        const video = videoRef.current!;
        video.srcObject = media;
        await video.play();
        setState({ kind: 'looking' });
        let busy = false;
        timer = setInterval(async () => {
          if (busy || done.current || video.readyState < 2) return;
          busy = true;
          try {
            const isbn = pickIsbn(await detector.detect(video));
            if (isbn && live) found(isbn);
          } catch {
            // a frame that couldn't be read; try the next
          } finally {
            busy = false;
          }
        }, INTERVAL);
      } catch (e) {
        if (!live) return;
        const name = (e as { name?: string }).name;
        setState({
          kind: 'failed',
          message:
            name === 'NotAllowedError'
              ? 'Camera access is off for this site. Allow it in your browser’s settings, or photograph the barcode instead.'
              : name === 'NotFoundError' || name === 'OverconstrainedError'
                ? 'No camera found. Photograph the barcode instead, or search by ISBN.'
                : 'Couldn’t start the camera or the barcode reader. Photograph the barcode instead, or search by ISBN.',
        });
      }
    })();
    return () => {
      live = false;
      clearInterval(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const readPhoto = async (file: File | undefined) => {
    if (!file) return;
    try {
      const { loadDetector } = await import('../../lib/scan/detector');
      const bitmap = await createImageBitmap(file);
      const isbn = pickIsbn(await (await loadDetector()).detect(bitmap));
      bitmap.close();
      if (isbn) found(isbn);
      else setState({ kind: 'failed', message: 'Couldn’t find an ISBN barcode in that photo. Try closer, with the barcode flat and sharp.' });
    } catch {
      setState({ kind: 'failed', message: 'Couldn’t read that photo. Try another, or search by ISBN.' });
    }
  };

  const message =
    state.kind === 'starting'
      ? 'Starting the camera…'
      : state.kind === 'looking'
        ? state.wrongCode
          ? 'That barcode isn’t an ISBN. Look for the one starting 978 or 979.'
          : 'Point the camera at the barcode on the back of the book.'
        : state.kind === 'found'
          ? `Found ISBN ${state.isbn}.`
          : '';

  return (
    <div className={styles.wrap}>
      <div className={styles.viewfinder} data-state={state.kind} hidden={state.kind === 'failed'}>
        <video ref={videoRef} className={styles.video} playsInline muted aria-hidden="true" />
        <div className={styles.frame} aria-hidden="true">
          <span className={styles.line} />
        </div>
      </div>
      <p className={styles.status} role="status">
        {message}
      </p>
      {state.kind === 'failed' && (
        <p className={controls.error} role="alert">
          {state.message}
        </p>
      )}
      <div className={styles.actions}>
        <button ref={backRef} type="button" className={controls.secondary} onClick={onBack}>
          Back
        </button>
        <button
          type="button"
          className={state.kind === 'failed' ? controls.primary : controls.text}
          onClick={() => fileRef.current?.click()}
        >
          Photograph the barcode instead
        </button>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => {
          void readPhoto(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
    </div>
  );
}
