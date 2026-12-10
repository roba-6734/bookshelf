import { useEffect, useRef, useState, type DragEvent } from 'react';
import controls from '../../ui/controls.module.css';
import styles from './CaptureStep.module.css';

interface Props {
  busy: boolean;
  error?: string;
  onPhoto: (file: Blob) => void;
  onSkip: () => void;
}

const coarse = () => window.matchMedia('(pointer: coarse)').matches;

/** Camera on a phone; a file picker, drag-and-drop or paste on a computer. */
export function CaptureStep({ busy, error, onPhoto, onSkip }: Props) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const firstRef = useRef<HTMLButtonElement>(null);
  const [over, setOver] = useState(false);
  const [phone] = useState(coarse);

  useEffect(() => {
    firstRef.current?.focus({ preventScroll: true });
  }, []);

  // Paste an image (e.g. a screenshot of a cover).
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const file = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith('image/'));
      if (file) {
        e.preventDefault();
        onPhoto(file);
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [onPhoto]);

  const take = (input: HTMLInputElement | null) => {
    const file = input?.files?.[0];
    if (input) input.value = ''; // the same file can be picked again
    if (file) onPhoto(file);
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    const file = [...e.dataTransfer.files].find((f) => f.type.startsWith('image/'));
    if (file) onPhoto(file);
  };

  return (
    <div className={styles.wrap}>
      <div
        className={styles.drop}
        data-over={over || undefined}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
      >
        <svg className={styles.mark} viewBox="0 0 64 80" aria-hidden="true">
          <rect x="6" y="4" width="52" height="72" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M2 14V2h12M62 14V2H50M2 66v12h12M62 66v12H50" fill="none" stroke="currentColor" strokeWidth="2.5" />
        </svg>
        <p className={styles.lead}>Photograph the front cover, flat, in good light.</p>
        <p className={styles.sub}>You’ll straighten it next, so it doesn’t have to be perfect.</p>

        <div className={styles.actions}>
          {phone && (
            <button
              ref={firstRef}
              type="button"
              className={controls.primary}
              disabled={busy}
              onClick={() => cameraRef.current?.click()}
            >
              Take photo
            </button>
          )}
          <button
            ref={phone ? undefined : firstRef}
            type="button"
            className={phone ? controls.secondary : controls.primary}
            disabled={busy}
            onClick={() => fileRef.current?.click()}
          >
            Choose a photo
          </button>
        </div>
        {!phone && <p className={styles.hint}>Or drop it here, or paste it.</p>}
        <p className={styles.status} role="status">
          {busy ? 'Opening photo…' : ''}
        </p>
        {error && (
          <p className={controls.error} role="alert">
            {error}
          </p>
        )}

        <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => take(e.currentTarget)} />
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => take(e.currentTarget)} />
      </div>

      <p className={styles.skip}>
        No photo to hand?{' '}
        <button type="button" className={controls.text} onClick={onSkip}>
          Type the details instead
        </button>
      </p>
    </div>
  );
}
