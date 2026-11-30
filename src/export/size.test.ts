import { describe, expect, it } from 'vitest';
import { exportCrop, exportSize } from './size';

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

  it('crops to aspect before scaling', () => {
    expect(exportSize(1920, 1080, 'original', 'instagram')).toEqual({ width: 1080, height: 1080 });
    expect(exportSize(1920, 1080, '720', 'instagram')).toEqual({ width: 720, height: 720 });
  });
});

describe('exportCrop', () => {
  it('matches cropRect for the film aspect', () => {
    expect(exportCrop(1920, 1080, 'instagram')).toEqual({ x: 420, y: 0, width: 1080, height: 1080 });
    expect(exportCrop(1920, 1080, 'match')).toEqual({ x: 0, y: 0, width: 1920, height: 1080 });
  });
});

