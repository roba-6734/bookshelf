import { pickTextColor, rgbToHex, type RGB } from './contrast';

/*
 * Spine colour from cover pixels: a small, deterministic k-means in CIELAB.
 * Lab distances match perceived colour difference, so clusters line up with
 * what a person would call "the colours on this cover".
 */

type Lab = [number, number, number];

export interface ColorCluster {
  hex: string;
  lab: Lab;
  /** Share of sampled pixels, 0–1. */
  share: number;
  /** LCh chroma; ~0 for greys. */
  chroma: number;
}

export interface SpineColors {
  spineColor: string;
  spineTextColor: string;
  clusters: ColorCluster[];
}

// sRGB (D65) -> Lab
function srgbToLinear(v: number) {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}
function linearToSrgb(v: number) {
  const s = v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;
  return s * 255;
}
const Xn = 0.95047;
const Zn = 1.08883;
const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
const fInv = (t: number) => (t ** 3 > 216 / 24389 ? t ** 3 : (116 * t - 16) / (24389 / 27));

export function rgbToLab([r, g, b]: RGB): Lab {
  const R = srgbToLinear(r);
  const G = srgbToLinear(g);
  const B = srgbToLinear(b);
  const x = (0.4124 * R + 0.3576 * G + 0.1805 * B) / Xn;
  const y = 0.2126 * R + 0.7152 * G + 0.0722 * B;
  const z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / Zn;
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

export function labToRgb([L, a, b]: Lab): RGB {
  const fy = (L + 16) / 116;
  const x = fInv(fy + a / 500) * Xn;
  const y = fInv(fy);
  const z = fInv(fy - b / 200) * Zn;
  const R = 3.2406 * x - 1.5372 * y - 0.4986 * z;
  const G = -0.9689 * x + 1.8758 * y + 0.0415 * z;
  const B = 0.0557 * x - 0.204 * y + 1.057 * z;
  return [linearToSrgb(R), linearToSrgb(G), linearToSrgb(B)].map((v) =>
    Math.min(255, Math.max(0, v)),
  ) as unknown as RGB;
}

const dist2 = (p: Lab, q: Lab) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;

/**
 * Clusters RGBA pixel data. Transparent pixels are ignored.
 * Initialisation is farthest-point (deterministic), so the same cover always
 * gives the same spine.
 */
export function clusterColors(rgba: ArrayLike<number>, k = 5, iterations = 12): ColorCluster[] {
  const points: Lab[] = [];
  for (let i = 0; i + 3 < rgba.length; i += 4) {
    if ((rgba[i + 3] ?? 0) < 125) continue;
    points.push(rgbToLab([rgba[i] ?? 0, rgba[i + 1] ?? 0, rgba[i + 2] ?? 0]));
  }
  if (points.length === 0) return [];

  // Start from the pixel closest to the mean, then repeatedly take the farthest.
  const mean: Lab = [0, 0, 0];
  for (const p of points) for (let d = 0; d < 3; d++) mean[d]! += p[d]! / points.length;
  let first = points[0]!;
  for (const p of points) if (dist2(p, mean) < dist2(first, mean)) first = p;
  const centroids: Lab[] = [[...first]];
  while (centroids.length < Math.min(k, points.length)) {
    let best = points[0]!;
    let bestD = -1;
    for (const p of points) {
      let d = Infinity;
      for (const c of centroids) d = Math.min(d, dist2(p, c));
      if (d > bestD) {
        bestD = d;
        best = p;
      }
    }
    if (bestD < 1) break; // all remaining pixels are already covered
    centroids.push([...best]);
  }

  const assign = new Int32Array(points.length);
  for (let it = 0; it < iterations; it++) {
    points.forEach((p, i) => {
      let bi = 0;
      let bd = Infinity;
      centroids.forEach((c, ci) => {
        const d = dist2(p, c);
        if (d < bd) {
          bd = d;
          bi = ci;
        }
      });
      assign[i] = bi;
    });
    const sums = centroids.map(() => [0, 0, 0, 0]);
    points.forEach((p, i) => {
      const s = sums[assign[i]!]!;
      s[0]! += p[0];
      s[1]! += p[1];
      s[2]! += p[2];
      s[3]! += 1;
    });
    sums.forEach((s, ci) => {
      if (s[3]) centroids[ci] = [s[0]! / s[3], s[1]! / s[3], s[2]! / s[3]];
    });
  }

  const counts = new Array<number>(centroids.length).fill(0);
  for (const a of assign) counts[a]!++;
  return centroids
    .map((lab, i) => ({
      lab,
      hex: rgbToHex(labToRgb(lab)),
      share: counts[i]! / points.length,
      chroma: Math.hypot(lab[1], lab[2]),
    }))
    .filter((c) => c.share > 0)
    .sort((a, b) => b.share - a.share);
}

/**
 * How much a cluster deserves to be the spine. Coverage matters most (a black
 * cover has a black spine), but a strong colour beats a slightly larger grey,
 * and paper-white is down-weighted because it is often margin or glare.
 */
function spineScore(c: ColorCluster): number {
  const [L] = c.lab;
  let score = c.share * (1 + Math.min(c.chroma, 60) / 50);
  if (L > 90 && c.chroma < 10) score *= 0.5;
  return score;
}

export function pickSpineColors(rgba: ArrayLike<number>): SpineColors {
  const clusters = clusterColors(rgba);
  if (clusters.length === 0) {
    return { spineColor: '#66736B', spineTextColor: pickTextColor('#66736B'), clusters };
  }
  const spine = clusters.reduce((best, c) => (spineScore(c) > spineScore(best) ? c : best));
  const others = clusters
    .filter((c) => c !== spine && c.share >= 0.03)
    .map((c) => c.hex);
  return {
    spineColor: spine.hex,
    spineTextColor: pickTextColor(spine.hex, others),
    clusters,
  };
}

/** Hue in degrees (0–360) and chroma, for the rainbow sort. */
export function hueOf(hex: string): { hue: number; chroma: number; lightness: number } {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  const n = parseInt(m?.[1] ?? '000000', 16);
  const [L, a, b] = rgbToLab([(n >> 16) & 255, (n >> 8) & 255, n & 255]);
  const hue = (Math.atan2(b, a) * 180) / Math.PI;
  return { hue: (hue + 360) % 360, chroma: Math.hypot(a, b), lightness: L };
}
