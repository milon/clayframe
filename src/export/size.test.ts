import { describe, expect, it } from 'vitest';
import { exportSize } from './size';

describe('exportSize', () => {
  it('keeps the original size, rounded to even', () => {
    expect(exportSize(1281, 721, 'original')).toEqual({ width: 1280, height: 720 });
  });
  it('scales down to a preset height', () => {
    expect(exportSize(1920, 1080, '720')).toEqual({ width: 1280, height: 720 });
    expect(exportSize(800, 600, '480')).toEqual({ width: 640, height: 480 });
  });
  it('never scales up', () => {
    expect(exportSize(640, 360, '1080')).toEqual({ width: 640, height: 360 });
  });
});
