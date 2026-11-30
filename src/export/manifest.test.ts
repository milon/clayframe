import { describe, expect, it } from 'vitest';
import type { Project } from '../model/types';
import { framesCrop, planZip } from './manifest';

const project: Project = {
  id: 'p', name: 'Walk', fps: 12, aspect: 'youtube', cropX: 0.5, cropY: 0.5, width: 640, height: 360,
  frames: [{ id: 'a', hold: 2 }, { id: 'b', hold: 1 }, { id: 'a', hold: 1 }],
  coverFrameId: null, notes: 'Warm lamp, left', tags: ['clay', 'wip'],
  audioId: null, audioName: null, audioOffsetMs: 0, audioVolume: 1, audioLoop: false,
  createdAt: 0, updatedAt: 0,
};

describe('planZip', () => {
  it('writes one file per output frame when holds are expanded', () => {
    const plan = planZip(project, true);
    expect(plan.files.map((f) => `${f.id}:${f.path}`)).toEqual([
      'a:frames/frame_0001.jpg', 'a:frames/frame_0002.jpg', 'b:frames/frame_0003.jpg', 'a:frames/frame_0004.jpg',
    ]);
    expect(plan.manifest.frames.every((f) => f.hold === 1)).toBe(true);
  });

  it('stores each shot once and keeps holds otherwise', () => {
    const plan = planZip(project, false);
    expect(plan.files.map((f) => f.id)).toEqual(['a', 'b']);
    expect(plan.manifest.frames).toEqual([
      { file: 'frames/frame_0001.jpg', hold: 2 },
      { file: 'frames/frame_0002.jpg', hold: 1 },
      { file: 'frames/frame_0001.jpg', hold: 1 },
    ]);
  });

  it('carries per-frame looks without rewriting JPEG paths', () => {
    const filtered = {
      ...project,
      frames: [
        { id: 'a', hold: 2, filter: 'mono' as const },
        { id: 'b', hold: 1 },
        { id: 'a', hold: 1, filter: 'warm' as const },
      ],
    };
    const plan = planZip(filtered, false);
    expect(plan.files.map((f) => f.id)).toEqual(['a', 'b']);
    expect(plan.manifest.frames).toEqual([
      { file: 'frames/frame_0001.jpg', hold: 2, filter: 'mono' },
      { file: 'frames/frame_0002.jpg', hold: 1 },
      { file: 'frames/frame_0001.jpg', hold: 1, filter: 'warm' },
    ]);
  });

  it('widens numbering for long films', () => {
    const long = { ...project, frames: Array.from({ length: 12000 }, (_, i) => ({ id: `f${i}`, hold: 1 })) };
    expect(planZip(long, true).files[0].path).toBe('frames/frame_00001.jpg');
  });

  it('carries notes in the manifest', () => {
    expect(planZip(project, false).manifest.notes).toBe('Warm lamp, left');
    expect(planZip(project, true).manifest.notes).toBe('Warm lamp, left');
  });

  it('defaults to full frames', () => {
    const plan = planZip(project, false);
    expect(plan.manifest.framesCropped).toBe(false);
    expect(plan.manifest.width).toBe(640);
    expect(plan.manifest.height).toBe(360);
  });

  it('records the cropped size when frames are cropped', () => {
    const wide = { ...project, aspect: 'instagram' as const };
    const plan = planZip(wide, false, true);
    expect(plan.manifest.framesCropped).toBe(true);
    expect([plan.manifest.width, plan.manifest.height]).toEqual([360, 360]);
    expect(framesCrop(wide)).toEqual({ x: 140, y: 0, width: 360, height: 360 });
  });

  it('does not crop when the aspect already fits', () => {
    expect(framesCrop(project)).toBeNull();
    expect(planZip(project, false, true).manifest.framesCropped).toBe(false);
  });

  it('round-trips aspect in the manifest', () => {
    expect(planZip(project, false).manifest.aspect).toBe('youtube');
    expect(planZip({ ...project, aspect: 'cinema' }, true).manifest.aspect).toBe('cinema');

  });
});

