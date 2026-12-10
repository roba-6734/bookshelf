import { describe, expect, it } from 'vitest';
import {
  HEIGHT_DEFAULT,
  HEIGHT_MAX,
  HEIGHT_MIN,
  THICKNESS_DEFAULT,
  THICKNESS_MAX,
  THICKNESS_MIN,
  spineHeight,
  spineThickness,
} from '../../src/lib/spine/dimensions';

describe('spineThickness', () => {
  it('uses a medium default when the page count is unknown', () => {
    expect(spineThickness()).toBe(THICKNESS_DEFAULT);
    expect(spineThickness(null)).toBe(THICKNESS_DEFAULT);
    expect(spineThickness(0)).toBe(THICKNESS_DEFAULT);
    expect(spineThickness(Number.NaN)).toBe(THICKNESS_DEFAULT);
  });

  it('clamps to 18–56px', () => {
    expect(spineThickness(12)).toBe(THICKNESS_MIN);
    expect(spineThickness(100)).toBe(THICKNESS_MIN);
    expect(spineThickness(1000)).toBe(THICKNESS_MAX);
    expect(spineThickness(4000)).toBe(THICKNESS_MAX);
  });

  it('grows with page count', () => {
    expect(spineThickness(550)).toBe(37);
    const sizes = [150, 300, 450, 600, 900].map((p) => spineThickness(p));
    expect([...sizes].sort((a, b) => a - b)).toEqual(sizes);
    expect(new Set(sizes).size).toBe(sizes.length);
  });
});

describe('spineHeight', () => {
  it('defaults and clamps', () => {
    expect(spineHeight()).toBe(HEIGHT_DEFAULT);
    expect(spineHeight(0.4)).toBe(HEIGHT_MAX);
    expect(spineHeight(1.2)).toBe(HEIGHT_MIN);
  });

  it('makes taller covers taller books', () => {
    expect(spineHeight(0.62)).toBeGreaterThan(spineHeight(0.7));
  });
});
