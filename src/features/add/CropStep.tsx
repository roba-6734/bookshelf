import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { isConvex, type Point, type Quad } from '../../lib/image/perspective';
import { spineQuad, startingQuad, wholeQuad, type Photo } from '../../lib/image/photo';
import { warmUpOcr } from '../../lib/ocr/readCover';
import controls from '../../ui/controls.module.css';
import styles from './CropStep.module.css';

interface Props {
  photo: Photo;
  initialQuad?: Quad;
  onBack: () => void;
  onDone: (quad: Quad) => void;
  /** what is being framed: a front cover (the default) or a spine */
  subject?: 'cover' | 'spine';
}

const CORNERS = ['Top-left', 'Top-right', 'Bottom-right', 'Bottom-left'] as const;
const LOUPE = 112;
const ZOOM = 3;

/** Drag four corners onto the cover; the next step flattens it. */
export function CropStep({ photo, initialQuad, onBack, onDone, subject = 'cover' }: Props) {
  const { width: W, height: H } = photo;
  const [quad, setQuad] = useState<Quad>(() => initialQuad ?? (subject === 'spine' ? spineQuad : startingQuad)(W, H));
  const [active, setActive] = useState<number | null>(null);
  const [frame, setFrame] = useState({ w: 0, h: 0 });
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const grab = useRef({ dx: 0, dy: 0 });
  const doneRef = useRef<HTMLButtonElement>(null);

  // Load the OCR engine while the person adjusts corners (a cover is read next).
  useEffect(() => {
    if (subject === 'cover') warmUpOcr();
    doneRef.current?.focus({ preventScroll: true });
  }, []);

  // Fit the photo inside the stage.
  useLayoutEffect(() => {
    const stage = stageRef.current!;
    const fit = () => {
      const pad = 28; // room for the handles at the photo's edges
      const sw = stage.clientWidth - pad * 2;
      const sh = stage.clientHeight - pad * 2;
      const s = Math.min(sw / W, sh / H);
      setFrame({ w: Math.max(1, Math.floor(W * s)), h: Math.max(1, Math.floor(H * s)) });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(stage);
    return () => ro.disconnect();
  }, [W, H]);

  const sx = frame.w / W; // screen px per photo px
  const toScreen = (p: Point) => ({ x: p.x * sx, y: p.y * sx });
  const clamp = (p: Point): Point => ({ x: Math.min(W, Math.max(0, p.x)), y: Math.min(H, Math.max(0, p.y)) });
  const move = (i: number, p: Point) => setQuad((q) => q.map((c, j) => (j === i ? clamp(p) : c)) as Quad);

  const onPointerDown = (i: number) => (e: PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.focus({ preventScroll: true });
    const rect = frameRef.current!.getBoundingClientRect();
    const s = toScreen(quad[i]!);
    grab.current = { dx: e.clientX - rect.left - s.x, dy: e.clientY - rect.top - s.y };
    setActive(i);
  };
  const onPointerMove = (i: number) => (e: PointerEvent<HTMLButtonElement>) => {
    if (active !== i) return;
    const rect = frameRef.current!.getBoundingClientRect();
    move(i, { x: (e.clientX - rect.left - grab.current.dx) / sx, y: (e.clientY - rect.top - grab.current.dy) / sx });
  };
  const onKeyDown = (i: number) => (e: KeyboardEvent<HTMLButtonElement>) => {
    const step = (e.shiftKey ? 10 : 1) / sx;
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (!d) return;
    e.preventDefault();
    move(i, { x: quad[i]!.x + d[0]!, y: quad[i]!.y + d[1]! });
  };

  const valid = isConvex(quad);
  const pts = quad.map((p) => `${p.x},${p.y}`).join(' ');
  const activePoint = active !== null ? toScreen(quad[active]!) : null;

  return (
    <div className={styles.crop}>
      <p className={styles.hint} aria-live="polite">
        {valid ? `Drag the four corners onto the corners of the ${subject}.` : 'The corners cross. Drag them back into place.'}
      </p>

      <div ref={stageRef} className={styles.stage}>
        <div ref={frameRef} className={styles.frame} style={{ width: frame.w, height: frame.h }}>
          <img src={photo.url} alt={`Your photo of the ${subject}`} draggable={false} />
          <svg className={styles.overlay} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
            <path
              className={styles.shade}
              fillRule="evenodd"
              d={`M0 0H${W}V${H}H0Z M${quad.map((p) => `${p.x} ${p.y}`).join(' L')}Z`}
            />
            <polygon className={styles.edgeUnder} points={pts} />
            <polygon className={styles.edge} points={pts} data-invalid={!valid || undefined} />
          </svg>
          {quad.map((p, i) => {
            const s = toScreen(p);
            return (
              <button
                key={i}
                type="button"
                className={styles.handle}
                style={{ left: s.x, top: s.y }}
                aria-label={`${CORNERS[i]} corner. Arrow keys move it.`}
                data-active={active === i || undefined}
                onPointerDown={onPointerDown(i)}
                onPointerMove={onPointerMove(i)}
                onPointerUp={() => setActive(null)}
                onPointerCancel={() => setActive(null)}
                onKeyDown={onKeyDown(i)}
              />
            );
          })}
          {activePoint && (
            <div
              className={styles.loupe}
              aria-hidden="true"
              data-side={activePoint.x > frame.w / 2 ? 'left' : 'right'}
              style={{
                backgroundImage: `url(${photo.url})`,
                backgroundSize: `${frame.w * ZOOM}px ${frame.h * ZOOM}px`,
                backgroundPosition: `${LOUPE / 2 - activePoint.x * ZOOM}px ${LOUPE / 2 - activePoint.y * ZOOM}px`,
              }}
            />
          )}
        </div>
      </div>

      <div className={styles.actions}>
        <button type="button" className={controls.secondary} onClick={onBack}>
          Choose another photo
        </button>
        <span className={styles.spacer} />
        <button type="button" className={controls.text} onClick={() => onDone(wholeQuad(W, H))}>
          Use whole photo
        </button>
        <button ref={doneRef} type="button" className={controls.primary} disabled={!valid} onClick={() => onDone(quad)}>
          {subject === 'spine' ? 'Straighten spine' : 'Straighten cover'}
        </button>
      </div>
    </div>
  );
}
