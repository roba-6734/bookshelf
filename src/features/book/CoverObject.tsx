import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import type { Book } from "../../data/types";
import { layoutSpine } from "../shelf/spineLayout";
import { useSpinePhoto } from "../shelf/Spine";
import styles from "./CoverObject.module.css";

interface Props {
  book: Book;
  coverUrl: string | undefined;
  /** False while the book flies in or out: it faces you flat, as the flight does. */
  turned: boolean;
}

/** At rest the book stands a little turned, so its spine and thickness show. */
const TURNED_RY = 18;

/** Heavy enough to feel like a hardback, with one small overshoot when it comes to rest. */
const SPRING = { stiffness: 170, damping: 19, mass: 1 };
const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

/**
 * The book on its title page, as an object you can pick up: it leans towards
 * the pointer, and dragging (or the arrow keys) turns it to show the spine,
 * the page edges and the back board. Let go and it springs back to rest.
 * With reduced motion it doesn't lean, and it returns without the spring.
 */
export function CoverObject({ book, coverUrl, turned }: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const hintId = useId();
  const reduce = useReducedMotion();
  const [height, setHeight] = useState(0);

  // The spine and depth are the shelf's, scaled up to this cover's size.
  const spine = useMemo(() => layoutSpine(book, 1), [book]);
  const spinePhoto = useSpinePhoto(book.spinePhotoId);
  const scale = height / spine.height;
  const depth = spine.width * scale;

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setHeight(el.clientHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const rxTarget = useMotionValue(0);
  const REST_RY = turned ? TURNED_RY : 0;
  const ryTarget = useMotionValue(REST_RY);
  const rxSpring = useSpring(rxTarget, SPRING);
  const rySpring = useSpring(ryTarget, SPRING);
  const rx = reduce ? rxTarget : rxSpring;
  const ry = reduce ? ryTarget : rySpring;

  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    rx: number;
    ry: number;
  } | null>(null);
  const normalise = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Once the book has opened it turns to rest; before it closes it faces you again.
  useEffect(() => {
    if (!drag.current) settle();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turned]);

  /** Back to rest, the short way round; then quietly forget the whole turns. */
  function settle() {
    const rest = Math.round((ryTarget.get() - REST_RY) / 360) * 360 + REST_RY;
    ryTarget.set(rest);
    rxTarget.set(0);
    clearTimeout(normalise.current);
    if (rest !== REST_RY)
      normalise.current = setTimeout(
        () => {
          if (drag.current) return;
          ryTarget.jump(REST_RY);
          rySpring.jump(REST_RY);
        },
        reduce ? 0 : 1200,
      );
  }

  function lean(e: React.PointerEvent) {
    const r = stageRef.current!.getBoundingClientRect();
    const px = clamp((e.clientX - r.left) / r.width, 0, 1) - 0.5;
    const py = clamp((e.clientY - r.top) / r.height, 0, 1);
    ryTarget.set(REST_RY + px * 24);
    rxTarget.set(-(1 - py) * 12);
  }

  const style = {
    aspectRatio: book.coverAspect ?? 0.66,
    "--d": `${depth}px`,
    "--board": book.spineColor,
    "--board-fg": book.spineTextColor,
  } as CSSProperties;

  return (
    <div
      ref={stageRef}
      className={styles.stage}
      style={style}
      role="img"
      aria-label={`Cover of ${book.title}`}
      aria-describedby={hintId}
      tabIndex={0}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        clearTimeout(normalise.current);
        drag.current = {
          id: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          rx: rxTarget.get(),
          ry: ryTarget.get(),
        };
        e.currentTarget.dataset.dragging = "";
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (d && d.id === e.pointerId) {
          ryTarget.set(d.ry + (e.clientX - d.x) * 0.6);
          rxTarget.set(clamp(d.rx - (e.clientY - d.y) * 0.4, -40, 0));
        } else if (!d && e.pointerType === "mouse" && !reduce) {
          lean(e);
        }
      }}
      onPointerUp={(e) => {
        if (drag.current?.id !== e.pointerId) return;
        drag.current = null;
        delete e.currentTarget.dataset.dragging;
        settle();
      }}
      onPointerCancel={(e) => {
        drag.current = null;
        delete e.currentTarget.dataset.dragging;
        settle();
      }}
      onPointerLeave={(e) => {
        if (!drag.current && e.pointerType === "mouse") settle();
      }}
      onKeyDown={(e) => {
        const step = { ArrowLeft: -45, ArrowRight: 45 }[e.key];
        if (step !== undefined) ryTarget.set(ryTarget.get() + step);
        else if (e.key === "ArrowUp") rxTarget.set(-25);
        else if (e.key === "ArrowDown") rxTarget.set(0);
        else if (e.key === "Home") settle();
        else return;
        e.preventDefault();
      }}
      onBlur={settle}
    >
      <span id={hintId} className="visually-hidden">
        Turn the book by dragging it, or with the arrow keys.
      </span>
      <span className={styles.shadow} aria-hidden="true" />
      <motion.div
        className={styles.box}
        style={{ rotateX: rx, rotateY: ry }}
        aria-hidden="true"
      >
        <div className={styles.back} />
        <div className={styles.top} />
        <div className={styles.fore} />
        <div
          className={styles.spine}
          data-photo={book.spinePhotoId ? "" : undefined}
          style={spinePhoto}
        >
          {!book.spinePhotoId && (
            <>
              <span
                className={styles.spineTitle}
                style={{
                  fontSize: spine.title.size * scale,
                  fontStretch: `${spine.title.stretch}%`,
                  maxHeight: spine.titleLength * scale,
                }}
              >
                {spine.title.lines.map((l, i) => (
                  <span key={i}>{l}</span>
                ))}
              </span>
              <span
                className={styles.spineAuthor}
                style={{
                  fontSize: spine.author.size * scale,
                  fontStretch: `${spine.author.stretch}%`,
                }}
              >
                {spine.author.text}
              </span>
            </>
          )}
        </div>
        <div className={styles.front}>
          {coverUrl ? (
            <img src={coverUrl} alt="" draggable={false} />
          ) : !book.coverBlobId ? (
            <span className={styles.cloth}>{book.title}</span>
          ) : null}
        </div>
      </motion.div>
    </div>
  );
}
