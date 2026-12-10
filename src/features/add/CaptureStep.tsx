import { useEffect, useId, useRef, useState, type DragEvent, type FormEvent } from 'react';
import controls from '../../ui/controls.module.css';
import styles from './CaptureStep.module.css';

interface Props {
  busy: boolean;
  error?: string;
  onSearch: (query: string) => void;
  onScan: () => void;
  onPhoto: (file: Blob) => void;
  onSkip: () => void;
}

const coarse = () => window.matchMedia('(pointer: coarse)').matches;

/**
 * Three ways to find a book: search Open Library by title, author or ISBN;
 * scan the barcode on the back; or photograph the cover (and read it).
 * On a computer a cover photo can also be dropped or pasted anywhere here.
 */
export function CaptureStep({ busy, error, onSearch, onScan, onPhoto, onSkip }: Props) {
  const id = useId();
  const cameraRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const scanRef = useRef<HTMLButtonElement>(null);
  const [query, setQuery] = useState('');
  const [over, setOver] = useState(false);
  const [phone] = useState(coarse);

  // On a computer, start typing; on a phone, don't throw up the keyboard.
  useEffect(() => {
    (phone ? scanRef : searchRef).current?.focus({ preventScroll: true });
  }, [phone]);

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

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (query.trim()) onSearch(query.trim());
    else searchRef.current?.focus();
  };

  return (
    <div
      className={styles.wrap}
      data-over={over || undefined}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false);
      }}
      onDrop={onDrop}
    >
      <form className={styles.search} onSubmit={submit} role="search" aria-labelledby={`${id}-label`}>
        <label id={`${id}-label`} htmlFor={`${id}-q`} className={styles.lead}>
          Find your book
        </label>
        <div className={styles.searchRow}>
          <input
            ref={searchRef}
            id={`${id}-q`}
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            placeholder="Title, author or ISBN"
            aria-describedby={`${id}-sub`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="submit" className={phone ? controls.secondary : controls.primary} disabled={busy}>
            Search
          </button>
        </div>
        <p id={`${id}-sub`} className={styles.sub}>
          Searches Open Library, and brings the cover with it.
        </p>
      </form>

      <p className={styles.or}>or</p>

      <div className={styles.actions}>
        <button ref={scanRef} type="button" className={phone ? controls.primary : controls.secondary} disabled={busy} onClick={onScan}>
          Scan the barcode
        </button>
        <button
          type="button"
          className={controls.secondary}
          disabled={busy}
          onClick={() => (phone ? cameraRef : fileRef).current?.click()}
        >
          {phone ? 'Photograph the cover' : 'Use a photo of the cover'}
        </button>
      </div>
      {!phone && <p className={styles.hint}>You can also drop or paste a photo of the cover here.</p>}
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

      <p className={styles.skip}>
        Not on Open Library?{' '}
        <button type="button" className={controls.text} onClick={onSkip}>
          Type the details yourself
        </button>
      </p>
    </div>
  );
}
