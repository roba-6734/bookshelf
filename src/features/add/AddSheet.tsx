import { motion } from 'motion/react';
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { useLocation, useNavigate } from 'react-router';
import type { Quad } from '../../lib/image/perspective';
import { flatten, loadPhoto, PhotoError, type Photo } from '../../lib/image/photo';
import { trapTab } from '../../ui/trapTab';
import { arrivalStore } from './arrivalStore';
import { CaptureStep } from './CaptureStep';
import { CropStep } from './CropStep';
import { DetailsStep } from './DetailsStep';
import { saveNewBook, type NewBookDetails } from './saveBook';
import styles from './AddSheet.module.css';

type Step =
  | { kind: 'capture'; error?: string; busy?: boolean }
  | { kind: 'crop'; photo: Photo; quad?: Quad }
  | { kind: 'details'; photo: Photo | null; quad?: Quad; cover: HTMLCanvasElement | null };

const STEPS = [
  ['capture', 'Photo'],
  ['crop', 'Straighten'],
  ['details', 'Details'],
] as const;

/**
 * The add-book flow: photo → straighten → details → onto the shelf.
 * Every step can be skipped; OCR failing is a normal path, not an error.
 */
export function AddSheet() {
  const navigate = useNavigate();
  const location = useLocation();
  const titleId = useId();
  const sheetRef = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState<Step>({ kind: 'capture' });
  const fromShelf = !!(location.state as { fromShelf?: boolean } | null)?.fromShelf;

  const close = useCallback(() => {
    if (fromShelf) navigate(-1);
    else navigate({ pathname: '/', search: location.search }, { replace: true });
  }, [fromShelf, navigate, location.search]);

  // The page behind doesn't scroll while the sheet is open.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const sheet = sheetRef.current;
    // The step focuses its main action first; the sheet only catches focus if it didn't.
    if (sheet && !sheet.contains(document.activeElement)) sheet.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Free the working photo's object URL when it is replaced or the sheet closes.
  const photo = step.kind === 'capture' ? null : step.photo;
  useEffect(() => () => void (photo && URL.revokeObjectURL(photo.url)), [photo]);

  const onPhoto = async (file: Blob) => {
    setStep({ kind: 'capture', busy: true });
    try {
      setStep({ kind: 'crop', photo: await loadPhoto(file) });
    } catch (e) {
      setStep({ kind: 'capture', error: e instanceof PhotoError ? e.message : 'Couldn’t open that image. Try another photo.' });
    }
  };

  const onSave = async (details: NewBookDetails) => {
    const cover = step.kind === 'details' && step.cover ? await canvasToBlob(step.cover) : null;
    const id = crypto.randomUUID();
    arrivalStore.expect(id); // keep it off the shelf until the sheet has gone
    await saveNewBook(id, details, cover);
    close();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape' && !e.defaultPrevented) {
      e.preventDefault();
      close();
      return;
    }
    trapTab(e, sheetRef.current);
  };

  const current = STEPS.findIndex(([k]) => k === step.kind);

  return (
    <motion.div
      ref={sheetRef}
      className={styles.sheet}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 16 }}
      transition={{ duration: 0.2, ease: [0.2, 0.7, 0.2, 1] }}
    >
      <header className={styles.bar}>
        <h2 id={titleId} className={styles.title}>
          Add a book
        </h2>
        <ol className={styles.steps} aria-label="Steps">
          {STEPS.map(([key, label], i) => (
            <li
              key={key}
              aria-current={i === current ? 'step' : undefined}
              data-done={i < current || undefined}
            >
              <span className={styles.num} aria-hidden="true">
                {i + 1}
              </span>
              {label}
            </li>
          ))}
        </ol>
        <button type="button" className={styles.cancel} onClick={close}>
          Cancel
        </button>
      </header>

      <div className={styles.body} data-step={step.kind}>
        {step.kind === 'capture' && (
          <CaptureStep
            busy={!!step.busy}
            error={step.error}
            onPhoto={onPhoto}
            onSkip={() => setStep({ kind: 'details', photo: null, cover: null })}
          />
        )}
        {step.kind === 'crop' && (
          <CropStep
            photo={step.photo}
            initialQuad={step.quad}
            onBack={() => setStep({ kind: 'capture' })}
            onDone={(quad) => setStep({ kind: 'details', photo: step.photo, quad, cover: flatten(step.photo, quad) })}
          />
        )}
        {step.kind === 'details' && (
          <DetailsStep
            cover={step.cover}
            onBack={() =>
              step.photo ? setStep({ kind: 'crop', photo: step.photo, quad: step.quad }) : setStep({ kind: 'capture' })
            }
            onSave={onSave}
          />
        )}
      </div>
    </motion.div>
  );
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode the cover'))), 'image/jpeg', 0.92),
  );
}
