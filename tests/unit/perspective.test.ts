import { describe, expect, it } from 'vitest';
import { flattenedSize, homography, isConvex, project, warpQuad, type Quad } from '../../src/lib/image/perspective';

const square: Quad = [
  { x: 0, y: 0 },
  { x: 100, y: 0 },
  { x: 100, y: 100 },
  { x: 0, y: 100 },
];
const skewed: Quad = [
  { x: 12, y: 8 },
  { x: 90, y: 20 },
  { x: 96, y: 110 },
  { x: 4, y: 95 },
];

describe('homography', () => {
  it('maps each corner onto its target', () => {
    const H = homography(square, skewed);
    square.forEach((p, i) => {
      const q = project(H, p);
      expect(q.x).toBeCloseTo(skewed[i]!.x, 6);
      expect(q.y).toBeCloseTo(skewed[i]!.y, 6);
    });
  });

  it('keeps straight lines straight (midpoint of an edge stays on that edge)', () => {
    const H = homography(square, skewed);
    const m = project(H, { x: 50, y: 0 });
    const [a, b] = [skewed[0], skewed[1]];
    const cross = (b.x - a.x) * (m.y - a.y) - (b.y - a.y) * (m.x - a.x);
    expect(Math.abs(cross)).toBeLessThan(1e-6);
  });

  it('rejects degenerate corners', () => {
    expect(() => homography(square, [square[0], square[0], square[0], square[0]])).toThrow();
  });
});

describe('isConvex', () => {
  it('accepts a normal quad and rejects crossed handles', () => {
    expect(isConvex(skewed)).toBe(true);
    expect(isConvex([skewed[0], skewed[2], skewed[1], skewed[3]])).toBe(false);
  });
});

describe('flattenedSize', () => {
  it('uses the longer opposite edges and caps the long side', () => {
    expect(flattenedSize(square)).toEqual({ width: 100, height: 100 });
    const tall: Quad = [{ x: 0, y: 0 }, { x: 1000, y: 0 }, { x: 1000, y: 3000 }, { x: 0, y: 3000 }];
    expect(flattenedSize(tall, 1200)).toEqual({ width: 400, height: 1200 });
  });
});

describe('warpQuad', () => {
  it('recovers a flat rectangle from a skewed quad', () => {
    // Source: 200×200, red inside the quad region we will pick, blue outside.
    const W = 200;
    const src = new Uint8ClampedArray(W * W * 4);
    for (let y = 0; y < W; y++)
      for (let x = 0; x < W; x++) {
        const o = (y * W + x) * 4;
        const left = x < 100;
        src[o] = left ? 220 : 20;
        src[o + 2] = left ? 20 : 220;
        src[o + 3] = 255;
      }
    // A quad whose left half lies over red and right half over blue.
    const quad: Quad = [
      { x: 40, y: 30 },
      { x: 160, y: 50 },
      { x: 150, y: 170 },
      { x: 50, y: 160 },
    ];
    const out = warpQuad({ data: src, width: W, height: W }, quad, 60, 80);
    const px = (x: number, y: number) => [out[(y * 60 + x) * 4], out[(y * 60 + x) * 4 + 2]];
    expect(px(5, 40)[0]).toBeGreaterThan(200); // left side is red
    expect(px(55, 40)[1]).toBeGreaterThan(200); // right side is blue
    expect(out[3]).toBe(255);
  });
});
