import { describe, expect, it } from 'vitest';
import {
  AA_NORMAL,
  contrastRatio,
  hexToRgb,
  pickTextColor,
  relativeLuminance,
  rgbToHex,
} from '../../src/lib/spine/contrast';

describe('contrast maths', () => {
  it('parses and formats hex', () => {
    expect(hexToRgb('#4F3A94')).toEqual([79, 58, 148]);
    expect(hexToRgb('fff')).toEqual([255, 255, 255]);
    expect(rgbToHex([79, 58, 148])).toBe('#4F3A94');
    expect(() => hexToRgb('nope')).toThrow();
  });

  it('matches WCAG reference values', () => {
    expect(relativeLuminance('#000000')).toBe(0);
    expect(relativeLuminance('#FFFFFF')).toBeCloseTo(1, 5);
    expect(contrastRatio('#000', '#fff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2);
    expect(contrastRatio('#fff', '#000')).toBe(contrastRatio('#000', '#fff'));
  });
});

describe('pickTextColor', () => {
  it('keeps a cover colour when it passes AA (gold on navy)', () => {
    const navy = '#1C2A4A';
    const gold = '#D9B45A';
    expect(contrastRatio(navy, gold)).toBeGreaterThan(AA_NORMAL);
    expect(pickTextColor(navy, [gold])).toBe(gold);
  });

  it('skips cover colours that fail and falls back to paper or ink', () => {
    expect(pickTextColor('#1C2A4A', ['#2A3A5A'])).toBe('#F5F5F1');
    expect(pickTextColor('#F0E6C8', ['#E0D0A0'])).toBe('#272926');
  });

  it('always meets AA, including the hardest mid-tones', () => {
    for (let r = 0; r < 256; r += 17)
      for (let g = 0; g < 256; g += 17)
        for (let b = 0; b < 256; b += 17) {
          const bg = rgbToHex([r, g, b]);
          expect(contrastRatio(bg, pickTextColor(bg))).toBeGreaterThanOrEqual(AA_NORMAL);
        }
  });
});
