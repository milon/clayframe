import { describe, expect, it } from 'vitest';
import { GIF_WARN_FRAMES, gifSteps, gifTooLong, gifWarning } from './gifplan';

describe('gifSteps', () => {
  it('merges holds into one step with the combined delay', () => {
    expect(gifSteps(['a', 'a', 'b'], 10)).toEqual([
      { id: 'a', filter: 'none', frames: 2, delayCs: 20 },
      { id: 'b', filter: 'none', frames: 1, delayCs: 10 },
    ]);
  });

  it('does not merge a shot that returns later', () => {
    expect(gifSteps(['a', 'b', 'a'], 10).map((s) => s.id)).toEqual(['a', 'b', 'a']);
  });

  it('does not merge the same id under different filters', () => {
    expect(gifSteps([{ id: 'a', filter: 'mono' }, { id: 'a', filter: 'none' }], 10).map((s) => s.filter))
      .toEqual(['mono', 'none']);
  });

  it('keeps total time from drifting at fps that do not divide 100', () => {
    const steps = gifSteps(Array.from({ length: 12 }, (_, i) => `f${i}`), 12);
    expect(steps.reduce((n, s) => n + s.delayCs, 0)).toBe(100);
  });

  it('never goes below 2cs', () => {
    expect(gifSteps(['a', 'b', 'c'], 60).every((s) => s.delayCs >= 2)).toBe(true);
  });

  it('handles an empty film', () => {
    expect(gifSteps([], 12)).toEqual([]);
  });
});

describe('gif warning', () => {
  it('warns only past the limit', () => {
    expect(gifTooLong(GIF_WARN_FRAMES)).toBe(false);
    expect(gifTooLong(GIF_WARN_FRAMES + 1)).toBe(true);
    expect(gifWarning(10)).toBeNull();
    expect(gifWarning(301)).toContain('301 frames');
  });
});
