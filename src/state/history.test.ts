import { describe, expect, it } from 'vitest';
import { createHistory, type Snapshot } from './history';

const snap = (...ids: string[]): Snapshot => ({ frames: ids.map((id) => ({ id, hold: 1 })), selected: ids.length - 1 });
const ids = (s: Snapshot | null) => s?.frames.map((f) => f.id);

describe('history', () => {
  it('undoes and redoes in order', () => {
    const h = createHistory();
    h.push(snap());
    h.push(snap('a'));
    const current = snap('a', 'b');
    const back1 = h.undo(current);
    expect(ids(back1)).toEqual(['a']);
    const back2 = h.undo(back1!);
    expect(ids(back2)).toEqual([]);
    expect(h.undo(back2!)).toBeNull();
    expect(ids(h.redo(back2!))).toEqual(['a']);
  });

  it('drops the redo branch on a new edit', () => {
    const h = createHistory();
    h.push(snap('a'));
    h.undo(snap('a', 'b'));
    expect(h.canRedo()).toBe(true);
    h.push(snap('a'));
    expect(h.canRedo()).toBe(false);
  });

  it('keeps at most `limit` steps', () => {
    const h = createHistory(2);
    h.push(snap('1'));
    h.push(snap('2'));
    h.push(snap('3'));
    expect(ids(h.undo(snap('4')))).toEqual(['3']);
    expect(ids(h.undo(snap('3')))).toEqual(['2']);
    expect(h.undo(snap('2'))).toBeNull();
  });
});
