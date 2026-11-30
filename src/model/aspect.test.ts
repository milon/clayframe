import { describe, expect, it } from 'vitest';
import { aspectValue, cropRect, normalizeAspect } from './aspect';

describe('aspectValue', () => {
  it('returns fixed ratios for named presets', () => {
    expect(aspectValue('youtube')).toBeCloseTo(16 / 9);
    expect(aspectValue('facebook')).toBeCloseTo(16 / 9);
    expect(aspectValue('instagram')).toBe(1);
    expect(aspectValue('reels')).toBeCloseTo(9 / 16);
    expect(aspectValue('tiktok')).toBeCloseTo(9 / 16);
    expect(aspectValue('cinema')).toBeCloseTo(2.39);
  });

  it('uses frame size for match', () => {
    expect(aspectValue('match', 800, 600)).toBeCloseTo(4 / 3);
    expect(aspectValue('match')).toBeCloseTo(16 / 9);
  });
});

describe('normalizeAspect', () => {
  it('keeps known presets, remaps legacy ratios, defaults unknown to match', () => {
    expect(normalizeAspect('tiktok')).toBe('tiktok');
    expect(normalizeAspect('9:16')).toBe('reels');
    expect(normalizeAspect('16:9')).toBe('youtube');
    expect(normalizeAspect(undefined)).toBe('match');
    expect(normalizeAspect('nope')).toBe('match');
  });
});

describe('cropRect', () => {
  it('returns the full frame for match', () => {
    expect(cropRect(1920, 1080, 'match')).toEqual({ x: 0, y: 0, width: 1920, height: 1080 });
  });

  it('pillarbox-crops a wide frame to Instagram square', () => {
    const r = cropRect(1920, 1080, 'instagram');
    expect(r).toEqual({ x: 420, y: 0, width: 1080, height: 1080 });
  });

  it('letterbox-crops a tall frame to YouTube 16:9', () => {
    const r = cropRect(1080, 1920, 'youtube');
    expect(r.width / r.height).toBeCloseTo(16 / 9, 2);
    expect(r.width).toBe(1080);
    expect(r.x).toBe(0);
    expect(r.y).toBeGreaterThan(0);
  });

  it('uses even dimensions', () => {
    const r = cropRect(1001, 501, 'youtube');
    expect(r.width % 2).toBe(0);
    expect(r.height % 2).toBe(0);
  });
});

