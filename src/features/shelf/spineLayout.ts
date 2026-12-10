import { useEffect, useState } from 'react';
import type { Book } from '../../data/types';
import { surname } from '../../lib/sort';
import { spineHeight, spineThickness } from '../../lib/spine/dimensions';
import { fitTitle, type FitResult, type Measure, type Stretch } from '../../lib/spine/fitTitle';

const FAMILY = '"Archivo Variable", Archivo, sans-serif';
const TITLE_WEIGHT = 620;
const AUTHOR_WEIGHT = 480;
const STRETCH_KEYWORD: Record<number, string> = {
  100: 'normal',
  87.5: 'semi-condensed',
  75: 'condensed',
  62.5: 'extra-condensed',
};

let ctx: CanvasRenderingContext2D | null = null;
const cache = new Map<string, number>();

function measurer(weight: number): Measure {
  return (text, size, stretch) => {
    const key = `${weight}|${size}|${stretch}|${text}`;
    const hit = cache.get(key);
    if (hit !== undefined) return hit;
    ctx ??= document.createElement('canvas').getContext('2d');
    if (!ctx) return text.length * size * 0.5;
    ctx.font = `${weight} ${size}px ${FAMILY}`;
    ctx.fontStretch = (STRETCH_KEYWORD[stretch] ?? 'normal') as CanvasFontStretch;
    const w = ctx.measureText(text).width;
    cache.set(key, w);
    return w;
  };
}

const measureTitle = measurer(TITLE_WEIGHT);
const measureAuthor = measurer(AUTHOR_WEIGHT);

/** Re-renders once Archivo is loaded, so measurements use the real font. */
export function useFontsReady(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    const fams = [62.5, 75, 87.5].flatMap((s) =>
      [TITLE_WEIGHT, AUTHOR_WEIGHT].map((w) => `${STRETCH_KEYWORD[s]} ${w} 14px ${FAMILY}`),
    );
    void Promise.all(fams.map((f) => document.fonts.load(f))).then(() => {
      cache.clear();
      if (live) setReady(true);
    });
    return () => {
      live = false;
    };
  }, []);
  return ready;
}

/** Spine scale: 1 on desktop, 0.8 on narrow screens (mirrors tokens.css). */
export function useSpineScale(): number {
  const query = '(max-width: 640px)';
  const [scale, setScale] = useState(() => (matchMedia(query).matches ? 0.8 : 1));
  useEffect(() => {
    const mq = matchMedia(query);
    const on = () => setScale(mq.matches ? 0.8 : 1);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return scale;
}

export interface SpineLayout {
  width: number;
  height: number;
  title: FitResult;
  /** Room for the title along the spine, px (CSS uses it as max length). */
  titleLength: number;
  author: { text: string; size: number; stretch: Stretch; truncated: boolean; length?: number };
}

const PAD_HEAD = 18; // below the head band
const PAD_TAIL = 12;
const GAP = 10;

/** Thickness limits for a photographed spine (a little wider than the page-count range). */
const SPINE_PHOTO_MIN = 14;
const SPINE_PHOTO_MAX = 64;

export function layoutSpine(book: Book, scale: number): SpineLayout {
  const height = Math.round(spineHeight(book.coverAspect) * scale);
  // A photographed spine stands as thick as it really is, within reason.
  const width = book.spinePhotoAspect
    ? Math.round(Math.min(SPINE_PHOTO_MAX, Math.max(SPINE_PHOTO_MIN, spineHeight(book.coverAspect) * book.spinePhotoAspect)) * scale)
    : Math.round(spineThickness(book.pageCount) * scale);
  const inner = height - (PAD_HEAD + PAD_TAIL) * scale;

  // Surname first: it gets at most 30% of the spine.
  const text = surname(book.author);
  // never below 9.5px, even on the phone shelf
  const aSize = Math.max(9.5, Math.round(11 * scale * 10) / 10);
  const aMax = inner * 0.3;
  let author: SpineLayout['author'] = { text, size: aSize, stretch: 62.5, truncated: true };
  for (const stretch of [87.5, 75, 62.5] as const) {
    if (measureAuthor(text, aSize, stretch) <= aMax) {
      author = { text, size: aSize, stretch, truncated: false };
      break;
    }
  }
  const authorLen = Math.min(aMax, measureAuthor(text, aSize, author.stretch));

  const titleLength = Math.floor(inner - authorLen - GAP * scale);
  const title = fitTitle(book.title, measureTitle, {
    length: titleLength,
    thickness: width - 4,
    baseSize: Math.round(14 * scale),
    minSize: Math.round(10 * scale),
  });
  return { width, height, title, titleLength, author: { ...author, length: Math.ceil(authorLen) } };
}
