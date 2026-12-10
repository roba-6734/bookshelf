import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { library } from '../../data/library';
import type { Book } from '../../data/types';
import { compressCover } from '../../lib/image/canvas';
import type { Quad } from '../../lib/image/perspective';
import { flatten, loadPhoto, PhotoError, type Photo } from '../../lib/image/photo';
import { uprightSpine } from '../../lib/image/spinePhoto';
import { toast } from '../../ui/toast';
import { trapTab } from '../../ui/trapTab';
import controls from '../../ui/controls.module.css';
import { CropStep } from '../add/CropStep';
import { SpinePreview } from '../shelf/SpinePreview';
import sheet from '../add/AddSheet.module.css';
import styles from './SpinePhotoSheet.module.css';

type Step =
  | { kind: 'pick'; error?: string; busy?: boolean }
  | { kind: 'crop'; photo: Photo; quad?: Quad }
  | { kind: 'check'; photo: Photo; quad: Quad; flat: HTMLCanvasElement; flip: boolean };

/**
 * Photograph a book's real spine: take the photo, drag the corners onto the
 * spine, check it standing on the shelf (turn it if it's upside down), and
 * keep it. It then stands on the shelf in place of the cloth spine.
 * Rendered over the open book, in its own layer.
 */
export function SpinePhotoSheet({ book, onClose }: { book: Book; onClose: () => void }) {
  const titleId = useId();
  const ref = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const firstRef = useRef<HTMLButtonElement>(null);
  const [step, setStep] = useState<Step>({ kind: 'pick' });
  const [saving, setSaving] = useState(false);
  const phone = useMemo(() => matchMedia('(pointer: coarse)').matches, []);

  useEffect(() => {
    firstRef.current?.focus({ preventScroll: true });
  }, []);

  const photo = step.kind === 'pick' ? null : step.photo;
  useEffect(() => () => void (photo && URL.revokeObjectURL(photo.url)), [photo]);

  const take = async (input: HTMLInputElement | null) => {
    const file = input?.files?.[0];
    if (input) input.value = '';
    if (!file) return;
    setStep({ kind: 'pick', busy: true });
    try {
      setStep({ kind: 'crop', photo: await loadPhoto(file) });
    } catch (e) {
      setStep({ kind: 'pick', error: e instanceof PhotoError ? e.message : 'Couldn’t open that image. Try another photo.' });
    }
  };

  const upright = useMemo(() => (step.kind === 'check' ? uprightSpine(step.flat, step.flip) : null), [step]);
  const uprightUrl = useCanvasUrl(upright);

  const save = async () => {
    if (!upright) return;
    setSaving(true);
    try {
      const bitmap = await createImageBitmap(upright);
      const { blob, width, height } = await compressCover(bitmap, upright.height);
      bitmap.close();
      const id = crypto.randomUUID();
      await library.putCover({ id, blob, width, height });
      const old = book.spinePhotoId;
      await library.updateBook(book.id, { spinePhotoId: id, spinePhotoAspect: width / height });
      if (old) await library.deleteCover(old);
      toast.show('The spine photo is on your shelf.');
      onClose();
    } catch {
      setSaving(false);
      toast.show('Couldn’t save the spine photo. Try again.');
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    // this sheet sits over the open book: keep Esc and Tab from reaching it
    if (e.key === 'Escape' && !e.defaultPrevented) {
      e.preventDefault();
      e.stopPropagation();
      onClose();
    } else if (e.key === 'Tab') {
      e.stopPropagation();
      trapTab(e, ref.current);
    }
  };

  const preview = upright && {
    ...book,
    spinePhotoAspect: upright.width / upright.height,
  };

  return createPortal(
    <div ref={ref} className={sheet.sheet} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} onKeyDown={onKeyDown}>
      <header className={sheet.bar}>
        <h2 id={titleId} className={sheet.title}>
          Spine of {book.title}
        </h2>
        <button type="button" className={sheet.cancel} onClick={onClose}>
          Cancel
        </button>
      </header>
      <div className={sheet.body} data-step={step.kind}>
        {step.kind === 'pick' && (
          <div className={styles.pick}>
            <p className={styles.lead}>Photograph the spine, straight on, in good light.</p>
            <p className={styles.sub}>
              Lay the book on its back or hold it upright. You’ll frame the spine next, and the shelf shows it in place
              of the cloth.
            </p>
            <div className={styles.actions}>
              {phone && (
                <button ref={firstRef} type="button" className={controls.primary} disabled={step.busy} onClick={() => cameraRef.current?.click()}>
                  Take photo
                </button>
              )}
              <button
                ref={phone ? undefined : firstRef}
                type="button"
                className={phone ? controls.secondary : controls.primary}
                disabled={step.busy}
                onClick={() => fileRef.current?.click()}
              >
                Choose a photo
              </button>
            </div>
            <p className={styles.status} role="status">
              {step.busy ? 'Opening photo…' : ''}
            </p>
            {step.error && (
              <p className={controls.error} role="alert">
                {step.error}
              </p>
            )}
            <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => void take(e.currentTarget)} />
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => void take(e.currentTarget)} />
          </div>
        )}
        {step.kind === 'crop' && (
          <CropStep
            subject="spine"
            photo={step.photo}
            initialQuad={step.quad}
            onBack={() => setStep({ kind: 'pick' })}
            onDone={(quad) => setStep({ kind: 'check', photo: step.photo, quad, flat: flatten(step.photo, quad), flip: false })}
          />
        )}
        {step.kind === 'check' && preview && (
          <div className={styles.check}>
            <p className={styles.lead}>This is how it will stand on your shelf.</p>
            <div className={styles.stand} aria-hidden="true">
              <SpinePreview book={{ ...book, spinePhotoId: undefined, spinePhotoAspect: undefined }} />
              <SpinePreview book={preview} photoUrl={uprightUrl} />
            </div>
            <p className={styles.sub}>Cloth spine, then your photo. If the lettering is upside down, turn it.</p>
            <div className={styles.actions}>
              <button type="button" className={controls.secondary} onClick={() => setStep({ kind: 'crop', photo: step.photo, quad: step.quad })}>
                Back
              </button>
              <button type="button" className={controls.secondary} onClick={() => setStep({ ...step, flip: !step.flip })}>
                Turn it upside down
              </button>
              <button type="button" className={controls.primary} disabled={saving || !uprightUrl} onClick={() => void save()}>
                {saving ? 'Saving…' : 'Use this spine'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

function useCanvasUrl(canvas: HTMLCanvasElement | null): string | undefined {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!canvas) return;
    let made: string | undefined;
    let live = true;
    canvas.toBlob((b) => {
      if (!b || !live) return;
      made = URL.createObjectURL(b);
      setUrl(made);
    }, 'image/jpeg', 0.9);
    return () => {
      live = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [canvas]);
  return url;
}
