import { describe, expect, it } from 'vitest';
import { coverFrameId } from './cover';

const frames = [{ id: 'a', hold: 1 }, { id: 'b', hold: 1 }];

describe('coverFrameId', () => {
  it('uses the chosen frame', () => {
    expect(coverFrameId({ frames, coverFrameId: 'b' })).toBe('b');
  });

  it('falls back to the first frame when unset or no longer on the timeline', () => {
    expect(coverFrameId({ frames, coverFrameId: null })).toBe('a');
    expect(coverFrameId({ frames, coverFrameId: 'gone' })).toBe('a');
  });

  it('is null for an empty film', () => {
    expect(coverFrameId({ frames: [], coverFrameId: 'a' })).toBeNull();
  });
});
