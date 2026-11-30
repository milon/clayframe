import { describe, expect, it } from 'vitest';
import { watermarkRect } from './watermark';

describe('watermarkRect', () => {
  it('sits top-right at about 9% of the width', () => {
    const r = watermarkRect(1000, 600, 192, 192);
    expect(r.width).toBeCloseTo(90);
    expect(r.height).toBeCloseTo(90);
    expect(r.y).toBeCloseTo(35);
    expect(r.x + r.width).toBeCloseTo(1000 - 35);
  });

  it('stays inside the frame for any shape', () => {
    for (const [w, h] of [[1920, 1080], [1080, 1920], [1080, 1080], [2400, 400], [64, 64]]) {
      const r = watermarkRect(w, h, 192, 192);
      expect(r.x).toBeGreaterThanOrEqual(0);
      expect(r.y).toBeGreaterThanOrEqual(0);
      expect(r.x + r.width).toBeLessThanOrEqual(w);
      expect(r.y + r.height).toBeLessThanOrEqual(h);
    }
  });

  it('keeps the icon aspect', () => {
    const r = watermarkRect(1000, 600, 200, 100);
    expect(r.width / r.height).toBeCloseTo(2);
  });
});
