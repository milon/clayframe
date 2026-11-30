import { describe, expect, it } from 'vitest';
import { WATERMARK_MARGIN_PX, watermarkRect } from './watermark';

describe('watermarkRect', () => {
  it('sits 20px from the top-right at about 5.5% of the width', () => {
    const r = watermarkRect(1000, 600, 192, 192);
    expect(r.width).toBeCloseTo(55);
    expect(r.height).toBeCloseTo(55);
    expect(r.y).toBe(WATERMARK_MARGIN_PX);
    expect(r.x + r.width).toBe(1000 - WATERMARK_MARGIN_PX);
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
