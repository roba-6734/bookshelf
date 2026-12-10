import { describe, expect, it } from 'vitest';
import { clusterColors, hueOf, labToRgb, pickSpineColors, rgbToLab } from '../../src/lib/spine/color';
import { AA_NORMAL, contrastRatio, hexToRgb } from '../../src/lib/spine/contrast';

/** Builds RGBA pixels from [hex, count] runs. */
function pixels(...runs: [string, number][]): Uint8ClampedArray {
  const out: number[] = [];
  for (const [hex, n] of runs) {
    const [r, g, b] = hexToRgb(hex);
    for (let i = 0; i < n; i++) out.push(r, g, b, 255);
  }
  return new Uint8ClampedArray(out);
}

const near = (a: string, b: string, tol = 6) =>
  hexToRgb(a).every((v, i) => Math.abs(v - hexToRgb(b)[i]!) <= tol);

describe('Lab conversion', () => {
  it('round-trips', () => {
    for (const hex of ['#4F3A94', '#E3E5E1', '#C0392B', '#000000', '#FFFFFF']) {
      const back = labToRgb(rgbToLab(hexToRgb(hex)));
      hexToRgb(hex).forEach((v, i) => expect(Math.abs(v - back[i]!)).toBeLessThanOrEqual(1));
    }
  });
});

describe('clusterColors', () => {
  it('finds the colours of a simple cover, largest first', () => {
    const c = clusterColors(pixels(['#1C2A4A', 600], ['#D9B45A', 250], ['#F5F5F1', 150]));
    expect(c).toHaveLength(3);
    expect(near(c[0]!.hex, '#1C2A4A')).toBe(true);
    expect(c[0]!.share).toBeCloseTo(0.6, 2);
  });

  it('ignores transparent pixels and handles empty input', () => {
    expect(clusterColors(new Uint8ClampedArray([255, 0, 0, 0]))).toEqual([]);
  });

  it('is deterministic', () => {
    const p = pixels(['#8E3B2F', 300], ['#2E4A3B', 300], ['#E9DFC6', 200], ['#111111', 50]);
    expect(clusterColors(p)).toEqual(clusterColors(p));
  });
});

describe('pickSpineColors', () => {
  it('uses the dominant colour and keeps the cover lettering when it passes AA', () => {
    const { spineColor, spineTextColor } = pickSpineColors(
      pixels(['#1C2A4A', 600], ['#D9B45A', 250], ['#F5F5F1', 150]),
    );
    expect(near(spineColor, '#1C2A4A')).toBe(true);
    expect(near(spineTextColor, '#D9B45A')).toBe(true);
  });

  it('prefers a strong colour over a slightly larger grey', () => {
    const { spineColor } = pickSpineColors(pixels(['#8A8A8A', 450], ['#B3261E', 400], ['#F5F5F1', 150]));
    expect(near(spineColor, '#B3261E')).toBe(true);
  });

  it('does not let a white margin win over a real colour', () => {
    const { spineColor } = pickSpineColors(pixels(['#FAFAF8', 500], ['#2F5D50', 450]));
    expect(near(spineColor, '#2F5D50')).toBe(true);
  });

  it('keeps a black cover black', () => {
    const { spineColor } = pickSpineColors(pixels(['#121212', 800], ['#C0392B', 120], ['#EEEEEE', 80]));
    expect(near(spineColor, '#121212')).toBe(true);
  });

  it('always returns AA text', () => {
    const covers = [
      pixels(['#7F7F7F', 900], ['#888888', 100]),
      pixels(['#E8C547', 700], ['#F2D86A', 300]),
      pixels(['#3B6EA5', 500], ['#4A7DB4', 500]),
    ];
    for (const p of covers) {
      const { spineColor, spineTextColor } = pickSpineColors(p);
      expect(contrastRatio(spineColor, spineTextColor)).toBeGreaterThanOrEqual(AA_NORMAL);
    }
  });

  it('falls back to the shelf colour with no usable pixels', () => {
    expect(pickSpineColors(new Uint8ClampedArray()).spineColor).toBe('#66736B');
  });
});

describe('hueOf', () => {
  it('orders red < yellow < green < blue', () => {
    const h = ['#C0392B', '#E8C547', '#2F8F4E', '#2E5EAA'].map((c) => hueOf(c).hue);
    expect([...h].sort((a, b) => a - b)).toEqual(h);
    expect(hueOf('#808080').chroma).toBeLessThan(1);
  });
});
