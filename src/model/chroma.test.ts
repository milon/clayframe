import { describe, expect, it } from 'vitest';
import { keyPixels, parseColor } from './chroma';

const px = (...rgba: number[]) => new Uint8ClampedArray(rgba);

describe('chroma key', () => {
  it('parses hex colors and falls back to green', () => {
    expect(parseColor('#ff8000')).toEqual([255, 128, 0]);
    expect(parseColor('nope')).toEqual([0, 255, 0]);
  });

  it('clears pixels near the key color and keeps the rest', () => {
    const data = px(0, 255, 0, 255, 10, 240, 20, 255, 200, 40, 40, 255);
    keyPixels(data, { color: '#00ff00', tolerance: 0.3 });
    expect(data[3]).toBe(0);
    expect(data[7]).toBe(0);
    expect(data[11]).toBe(255);
  });

  it('feathers pixels just outside the tolerance', () => {
    const data = px(0, 255 - 70, 0, 255);
    keyPixels(data, { color: '#00ff00', tolerance: 0.3 });
    expect(data[3]).toBeGreaterThan(0);
    expect(data[3]).toBeLessThan(255);
  });

  it('keys more with a higher tolerance', () => {
    const near = () => px(40, 220, 40, 255);
    const a = near();
    const b = near();
    keyPixels(a, { color: '#00ff00', tolerance: 0.05 });
    keyPixels(b, { color: '#00ff00', tolerance: 0.7 });
    expect(a[3]).toBe(255);
    expect(b[3]).toBe(0);
  });

  it('flattens onto black for video', () => {
    const data = px(0, 255, 0, 255, 200, 40, 40, 255);
    keyPixels(data, { color: '#00ff00', tolerance: 0.3 }, true);
    expect([...data]).toEqual([0, 0, 0, 255, 200, 40, 40, 255]);
  });

  it('does nothing at zero tolerance for non-matching pixels', () => {
    const data = px(1, 2, 3, 255);
    keyPixels(data, { color: '#00ff00', tolerance: 0 });
    expect(data[3]).toBe(255);
  });
});
