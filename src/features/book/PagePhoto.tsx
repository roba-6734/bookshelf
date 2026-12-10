import { useEffect, useRef, useState } from 'react';
import { loadPhoto } from '../../lib/image/photo';
import { findPageNumber, joinLines, quoteLines } from '../../lib/ocr/pageText';
import styles from './PagePhoto.module.css';

type State =
  | { step: 'idle' }
  | { step: 'reading'; progress: number }
  | { step: 'picking'; lines: string[]; chosen: Set<number>; page?: number }
  | { step: 'failed'; message: string };

const NOTHING = 'Couldn’t find any text in that photo. Try closer, in good light, or type the quote.';

/**
 * Photograph a page and tap the lines you want: they become the quote, with
 * the page number if one is printed in the margin. Read on this device; the
 * text-reading engine loads only when a photo is chosen.
 */
export function PagePhoto({ onUse }: { onUse: (text: string, page?: number) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const firstLine = useRef<HTMLButtonElement>(null);
  const [state, setState] = useState<State>({ step: 'idle' });
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const read = async (file: File | undefined) => {
    if (!file) return;
    setState({ step: 'reading', progress: 0 });
    try {
      const photo = await loadPhoto(file);
      URL.revokeObjectURL(photo.url);
      const { readPage } = await import('../../lib/ocr/readCover');
      const raw = await readPage(photo.canvas, (p) => alive.current && setState({ step: 'reading', progress: p }));
      if (!alive.current) return;
      const lines = quoteLines(raw, photo.height);
      if (!lines.length) return setState({ step: 'failed', message: NOTHING });
      setState({ step: 'picking', lines, chosen: new Set(), page: findPageNumber(raw, photo.height) });
      requestAnimationFrame(() => firstLine.current?.focus());
    } catch {
      if (alive.current) setState({ step: 'failed', message: NOTHING });
    }
  };

  const toggle = (i: number) =>
    setState((s) => {
      if (s.step !== 'picking') return s;
      const chosen = new Set(s.chosen);
      if (chosen.has(i)) chosen.delete(i);
      else chosen.add(i);
      return { ...s, chosen };
    });

  return (
    <div className={styles.pagePhoto}>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => {
          void read(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      {state.step !== 'picking' && (
        <button
          type="button"
          className={styles.photoButton}
          onClick={() => fileRef.current?.click()}
          disabled={state.step === 'reading'}
        >
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path
              d="M3 6.5h3l1.5-2h5L14 6.5h3v9H3z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <circle cx="10" cy="10.8" r="2.8" fill="none" stroke="currentColor" strokeWidth="1.4" />
          </svg>
          {state.step === 'reading' ? 'Reading the page…' : 'Read from a photo'}
        </button>
      )}
      {state.step === 'reading' && (
        <progress className={styles.progress} value={state.progress} max={1} aria-label="Reading the page" />
      )}
      {state.step === 'failed' && (
        <p className={styles.message} role="alert">
          {state.message}
        </p>
      )}
      {state.step === 'picking' && (
        <div className={styles.picker} role="group" aria-label="Lines on the page">
          <p className={styles.message}>
            Tap the lines you want{state.page ? `. Found page ${state.page}.` : '.'}
          </p>
          <ul className={styles.lines}>
            {state.lines.map((l, i) => (
              <li key={i}>
                <button
                  ref={i === 0 ? firstLine : undefined}
                  type="button"
                  className={styles.line}
                  aria-pressed={state.chosen.has(i)}
                  onClick={() => toggle(i)}
                >
                  {l}
                </button>
              </li>
            ))}
          </ul>
          <div className={styles.pickActions}>
            <button
              type="button"
              className={styles.use}
              disabled={state.chosen.size === 0}
              onClick={() => {
                const text = joinLines(state.lines.filter((_, i) => state.chosen.has(i)));
                onUse(text, state.page);
                setState({ step: 'idle' });
              }}
            >
              {state.chosen.size === 0
                ? 'Use lines'
                : state.chosen.size === 1
                  ? 'Use 1 line'
                  : `Use ${state.chosen.size} lines`}
            </button>
            <button type="button" className={styles.again} onClick={() => fileRef.current?.click()}>
              Take another
            </button>
            <button type="button" className={styles.again} onClick={() => setState({ step: 'idle' })}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
