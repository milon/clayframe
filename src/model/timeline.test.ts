import { describe, expect, it } from 'vitest';
import {
  duplicateAt, durationSeconds, expand, frameCount, insertAt, insertManyAt, move, removeAt, setHold,
} from './timeline';
import type { FrameRef } from './types';

const refs = (...ids: string[]): FrameRef[] => ids.map((id) => ({ id, hold: 1 }));
const ids = (frames: FrameRef[]) => frames.map((f) => f.id);

describe('timeline', () => {
  it('inserts at an index', () => {
    expect(ids(insertAt(refs('a', 'c'), 1, 'b'))).toEqual(['a', 'b', 'c']);
  });

  it('clamps insertion past the end', () => {
    expect(ids(insertAt(refs('a'), 99, 'b'))).toEqual(['a', 'b']);
    expect(ids(insertAt(refs('a'), -3, 'b'))).toEqual(['b', 'a']);
  });

  it('inserts several frames in order', () => {
    expect(ids(insertManyAt(refs('a', 'd'), 1, ['b', 'c']))).toEqual(['a', 'b', 'c', 'd']);
  });

  it('removes a frame', () => {
    expect(ids(removeAt(refs('a', 'b', 'c'), 1))).toEqual(['a', 'c']);
  });

  it('duplicates a frame with its hold', () => {
    const out = duplicateAt([{ id: 'a', hold: 3 }, { id: 'b', hold: 1 }], 0);
    expect(out).toEqual([{ id: 'a', hold: 3 }, { id: 'a', hold: 3 }, { id: 'b', hold: 1 }]);
  });

  it('moves a frame', () => {
    expect(ids(move(refs('a', 'b', 'c'), 0, 2))).toEqual(['b', 'c', 'a']);
    expect(ids(move(refs('a', 'b', 'c'), 2, 0))).toEqual(['c', 'a', 'b']);
  });

  it('leaves the input untouched', () => {
    const frames = refs('a', 'b');
    move(frames, 0, 1);
    removeAt(frames, 0);
    expect(ids(frames)).toEqual(['a', 'b']);
  });

  it('clamps holds between 1 and 8', () => {
    expect(setHold(refs('a'), 0, 99)[0].hold).toBe(8);
    expect(setHold(refs('a'), 0, 0)[0].hold).toBe(1);
  });

  it('expands holds', () => {
    expect(expand([{ id: 'a', hold: 2 }, { id: 'b', hold: 1 }])).toEqual(['a', 'a', 'b']);
  });

  it('measures length and duration', () => {
    const frames = [{ id: 'a', hold: 2 }, { id: 'b', hold: 4 }];
    expect(frameCount(frames)).toBe(6);
    expect(durationSeconds(frames, 12)).toBe(0.5);
    expect(durationSeconds(frames, 0)).toBe(0);
  });
});
