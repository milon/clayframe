import { describe, expect, it } from 'vitest';
import { cardIndex, clampCardFrames, fitContain, isHexColor, layoutCard, wrapText } from './card';

const mono = (t: string, size = 10) => t.length * size * 0.5;

describe('title card helpers', () => {
  it('clamps the duration to whole frames', () => {
    expect(clampCardFrames(0)).toBe(1);
    expect(clampCardFrames(12.6)).toBe(13);
    expect(clampCardFrames(9999)).toBe(240);
    expect(clampCardFrames(NaN)).toBe(24);
  });

  it('resolves the insertion index', () => {
    expect(cardIndex('start', 3, 5)).toBe(0);
    expect(cardIndex('end', 1, 5)).toBe(5);
    expect(cardIndex('after', 2, 5)).toBe(3);
    expect(cardIndex('after', -1, 5)).toBe(0);
    expect(cardIndex('after', 9, 5)).toBe(5);
  });

  it('validates hex colors', () => {
    expect(isHexColor('#a1B2c3')).toBe(true);
    expect(isHexColor('red')).toBe(false);
    expect(isHexColor('#fff')).toBe(false);
  });

  it('wraps words and keeps paragraphs', () => {
    expect(wrapText((t) => t.length, 'one two three', 7)).toEqual(['one two', 'three']);
    expect(wrapText((t) => t.length, 'a\n\nb', 10)).toEqual(['a', '', 'b']);
    expect(wrapText((t) => t.length, 'extraordinarily long', 5)).toEqual(['extraordinarily', 'long']);
  });

  it('shrinks the font until the text fits', () => {
    const short = layoutCard(mono, 'Hi', 400, 200);
    const long = layoutCard(mono, 'A much longer title that has to wrap over several lines', 400, 200);
    expect(long.fontSize).toBeLessThan(short.fontSize);
    expect(long.lines.length * long.lineHeight).toBeLessThanOrEqual(200);
    expect(long.lines.every((l) => mono(l, long.fontSize) <= 400)).toBe(true);
  });

  it('letterboxes a photo into the frame', () => {
    expect(fitContain(200, 100, 400, 400)).toEqual({ x: 0, y: 100, width: 400, height: 200 });
    expect(fitContain(100, 200, 400, 400)).toEqual({ x: 100, y: 0, width: 200, height: 400 });
  });
});
