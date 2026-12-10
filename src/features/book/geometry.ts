/**
 * Where the open book sits. Computed in JS because the flight animation and
 * the dialog's CSS must agree to the pixel; the dialog reads these as CSS vars.
 */
export interface BookGeometry {
  /** 'spread': two pages side by side. 'sheet': one full-screen page (phones). */
  mode: 'spread' | 'sheet';
  pageW: number;
  pageH: number;
  top: number;
  /** x of the binding (spread) */
  gutterX: number;
  /** The closed book, cover facing you, just before it opens. */
  closed: { left: number; top: number; width: number; height: number };
}

/** Page proportion of a large hardcover; wide enough for a ~60-character measure. */
const PAGE_ASPECT = 0.76;

export function bookGeometry(vw: number, vh: number): BookGeometry {
  if (vw >= 900 && vh >= 560) {
    const pageH = Math.min(vh - 112, 860);
    const pageW = Math.min(Math.round(pageH * PAGE_ASPECT), Math.floor((vw - 96) / 2));
    const top = Math.round((vh - pageH) / 2);
    const gutterX = Math.round(vw / 2);
    return {
      mode: 'spread',
      pageW,
      pageH,
      top,
      gutterX,
      closed: { left: gutterX, top, width: pageW, height: pageH },
    };
  }
  const height = Math.min(Math.round(vh * 0.62), 560);
  const width = Math.round(height * 0.68);
  return {
    mode: 'sheet',
    pageW: vw,
    pageH: vh,
    top: 0,
    gutterX: 0,
    closed: { left: Math.round((vw - width) / 2), top: Math.round((vh - height) / 2), width, height },
  };
}
