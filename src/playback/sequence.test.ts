import { describe, expect, it } from 'vitest';
import { lookahead, sequence } from './sequence';

const frames = [{ id: 'a', hold: 2 }, { id: 'b', hold: 1 }, { id: 'c', hold: 3 }];

describe('sequence', () => {
  it('expands holds and keeps timeline indexes', () => {
    expect(sequence(frames).map((f) => `${f.id}${f.index}`)).toEqual(['a0', 'a0', 'b1', 'c2', 'c2', 'c2']);
  });

  it('can start partway', () => {
    expect(sequence(frames, 1, 2).map((f) => f.id)).toEqual(['b']);
  });
});

describe('lookahead', () => {
  const seq = sequence(frames);
  it('takes the next frames as cache keys', () => {
    expect([...lookahead(seq, 0, 3, false)]).toEqual(['a', 'b']);
  });
  it('wraps when looping', () => {
    expect([...lookahead(seq, 5, 3, true)].sort()).toEqual(['a', 'c']);
    expect([...lookahead(seq, 5, 3, false)]).toEqual(['c']);
  });
  it('keeps filtered shots distinct from the same id', () => {
    const mixed = sequence([
      { id: 'a', hold: 1, filter: 'mono' },
      { id: 'a', hold: 1 },
    ]);
    expect([...lookahead(mixed, 0, 2, false)].sort()).toEqual(['a', 'a:mono']);
  });
});
