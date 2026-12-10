/**
 * A straightened spine photo, stood upright and made small enough for a
 * shelf of hundreds. A spine photographed lying down (wider than tall) is
 * turned a quarter clockwise: with the book on its back, its top is on the
 * left, so that stands it up the way English spines read. `flip` turns it
 * the other way up, for when that guess is wrong.
 */
export const SPINE_HEIGHT = 600; // px, about twice the tallest spine on screen

export function uprightSpine(source: HTMLCanvasElement, flip = false): HTMLCanvasElement {
  const lying = source.width > source.height;
  const w0 = lying ? source.height : source.width;
  const h0 = lying ? source.width : source.height;
  const scale = Math.min(1, SPINE_HEIGHT / h0);
  const w = Math.max(1, Math.round(w0 * scale));
  const h = Math.max(1, Math.round(h0 * scale));
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(w / 2, h / 2);
  ctx.rotate((lying ? Math.PI / 2 : 0) + (flip ? Math.PI : 0));
  const dw = lying ? h : w;
  const dh = lying ? w : h;
  ctx.drawImage(source, -dw / 2, -dh / 2, dw, dh);
  return out;
}
