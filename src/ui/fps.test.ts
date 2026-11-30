import { describe, expect, it } from 'vitest';
import { clampFps } from './fps';

describe('clampFps', () => {
  it('keeps a rate inside the range', () => {
    expect(clampFps(12)).toBe(12);
    expect(clampFps(5)).toBe(5);
    expect(clampFps(30)).toBe(30);
  });

  it('rounds and pulls out-of-range rates in', () => {
    expect(clampFps(10.4)).toBe(10);
    expect(clampFps(1)).toBe(5);
    expect(clampFps(60)).toBe(30);
    expect(clampFps(Number.NaN)).toBe(12);
  });
});
