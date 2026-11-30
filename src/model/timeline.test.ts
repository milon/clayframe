import { describe, expect, it } from 'vitest';
import {
  copyFrames, duplicateAt, durationSeconds, expand, expandSlots, frameCount, insertAt, insertHeldAt, insertManyAt, move, normalizeIndices,
  pasteFrames, rangeIndices, removeAt, removeIndices, reverseRange, setFilterMany, setHold, setHoldMany, toggleIndex,
} from './timeline';
import type { FrameRef } from './types';

const refs = (...ids: string[]): FrameRef[] => ids.map((id) => ({ id, hold: 1 }));
const ids = (frames: FrameRef[]) => frames.map((f) => f.id);

describe('timeline', () => {
  it('inserts at an index', () => {
    expect(ids(insertAt(refs('a', 'c'), 1, 'b'))).toEqual(['a', 'b', 'c']);
  });

  it('splits a long card hold across entries of one image', () => {
    const out = insertHeldAt(refs('a'), 0, 'card', 20);
    expect(out.map((f) => [f.id, f.hold])).toEqual([['card', 8], ['card', 8], ['card', 4], ['a', 1]]);
    expect(insertHeldAt(refs('a'), 1, 'card', 3).map((f) => f.hold)).toEqual([1, 3]);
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

  it('expands holds with their looks', () => {
    expect(expandSlots([{ id: 'a', hold: 2, filter: 'mono' }, { id: 'b', hold: 1 }])).toEqual([
      { id: 'a', filter: 'mono' }, { id: 'a', filter: 'mono' }, { id: 'b', filter: 'none' },
    ]);
  });

  it('sets a look on several frames and drops none', () => {
    const frames = [{ id: 'a', hold: 1 }, { id: 'b', hold: 1, filter: 'warm' as const }, { id: 'c', hold: 1 }];
    expect(setFilterMany(frames, [0, 2], 'sepia')).toEqual([
      { id: 'a', hold: 1, filter: 'sepia' }, { id: 'b', hold: 1, filter: 'warm' }, { id: 'c', hold: 1, filter: 'sepia' },
    ]);
    expect(setFilterMany(frames, [1], 'none')).toEqual([{ id: 'a', hold: 1 }, { id: 'b', hold: 1 }, { id: 'c', hold: 1 }]);
  });

  it('measures length and duration', () => {
    const frames = [{ id: 'a', hold: 2 }, { id: 'b', hold: 4 }];
    expect(frameCount(frames)).toBe(6);
    expect(durationSeconds(frames, 12)).toBe(0.5);
    expect(durationSeconds(frames, 0)).toBe(0);
  });

  it('normalizes indices', () => {
    expect(normalizeIndices([3, 1, 1, -1, 9, 0], 4)).toEqual([0, 1, 3]);
  });

  it('builds ranges either way round', () => {
    expect(rangeIndices(1, 3)).toEqual([1, 2, 3]);
    expect(rangeIndices(3, 1)).toEqual([1, 2, 3]);
    expect(rangeIndices(2, 2)).toEqual([2]);
  });

  it('toggles an index in a selection', () => {
    expect(toggleIndex([1, 3], 2)).toEqual([1, 2, 3]);
    expect(toggleIndex([1, 2, 3], 2)).toEqual([1, 3]);
  });

  it('copies frames in timeline order, ignoring bad indices', () => {
    const frames = [{ id: 'a', hold: 2 }, { id: 'b', hold: 1 }, { id: 'c', hold: 3 }];
    const clip = copyFrames(frames, [2, 0, 7]);
    expect(clip).toEqual([{ id: 'a', hold: 2 }, { id: 'c', hold: 3 }]);
    expect(clip[0]).not.toBe(frames[0]);
  });

  it('pastes copies after an index', () => {
    const clip = [{ id: 'x', hold: 2 }, { id: 'y', hold: 1 }];
    const out = pasteFrames(refs('a', 'b'), 0, clip);
    expect(ids(out)).toEqual(['a', 'x', 'y', 'b']);
    expect(out[1]).not.toBe(clip[0]);
    expect(ids(pasteFrames(refs('a'), -1, clip))).toEqual(['x', 'y', 'a']);
    expect(ids(pasteFrames(refs('a'), 99, clip))).toEqual(['a', 'x', 'y']);
  });

  it('pasting the same clip twice stacks the copies', () => {
    const frames = refs('a', 'b', 'c');
    const clip = copyFrames(frames, [0, 1, 2]);
    const once = pasteFrames(frames, 2, clip);
    expect(ids(pasteFrames(once, 5, clip))).toEqual(['a', 'b', 'c', 'a', 'b', 'c', 'a', 'b', 'c']);
  });

  it('returns the same frames when pasting nothing or removing nothing', () => {
    const frames = refs('a');
    expect(pasteFrames(frames, 0, [])).toBe(frames);
    expect(removeIndices(frames, [])).toBe(frames);
  });

  it('removes several indices at once', () => {
    expect(ids(removeIndices(refs('a', 'b', 'c', 'd'), [3, 1, 1, 9]))).toEqual(['a', 'c']);
  });

  it('reverses a range and sets holds on many frames', () => {
    expect(ids(reverseRange(refs('a', 'b', 'c', 'd'), 1, 3))).toEqual(['a', 'd', 'c', 'b']);
    expect(setHoldMany(refs('a', 'b', 'c'), [0, 2], 4).map((f) => f.hold)).toEqual([4, 1, 4]);
  });
});
