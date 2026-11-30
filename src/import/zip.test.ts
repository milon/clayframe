import { describe, expect, it } from 'vitest';
import { planZip } from '../export/manifest';
import type { Project } from '../model/types';
import { parseManifest, planImport } from './zip';

const project: Project = {
  id: 'p', name: 'Ball', fps: 15, aspect: 'classic', cropX: 0.5, cropY: 0.5, width: 800, height: 600, coverFrameId: null, notes: 'Warm lamp, left', tags: ['clay', 'wip'],
  audioId: null, audioName: null, audioOffsetMs: 0, audioVolume: 1, audioLoop: false, createdAt: 0, updatedAt: 0,
  frames: [{ id: 'a', hold: 1 }, { id: 'b', hold: 3 }, { id: 'a', hold: 2 }],
};

describe('parseManifest', () => {
  it('reads back what export writes', () => {
    const { manifest } = planZip(project, false);
    expect(parseManifest(JSON.stringify(manifest))).toEqual(manifest);
  });

  it('defaults notes to empty for older zips', () => {
    const m = parseManifest(JSON.stringify({ app: 'clayframe', version: 1, frames: [] }))!;
    expect(m.notes).toBe('');
  });

  it('round-trips tags and normalizes them', () => {
    const { manifest } = planZip(project, false);
    expect(manifest.tags).toEqual(['clay', 'wip']);
    expect(parseManifest(JSON.stringify({ ...manifest, tags: [' Clay ', 'clay', 7, 'Walk'] }))!.tags).toEqual(['clay', 'walk']);
  });

  it('defaults tags to empty for older zips', () => {
    expect(parseManifest(JSON.stringify({ app: 'clayframe', version: 1, frames: [] }))!.tags).toEqual([]);
  });

  it('reads framesCropped and defaults it to false for older zips', () => {
    const cropped = planZip({ ...project, aspect: 'instagram' }, false, true).manifest;
    expect(cropped.framesCropped).toBe(true);
    expect(parseManifest(JSON.stringify(cropped))).toEqual(cropped);
    expect(parseManifest(JSON.stringify({ app: 'clayframe', version: 1, frames: [] }))!.framesCropped).toBe(false);
  });

  it('rejects other JSON', () => {
    expect(parseManifest('{"name":"x"}')).toBeNull();
    expect(parseManifest('not json')).toBeNull();
  });

  it('clamps bad values', () => {
    const m = parseManifest(JSON.stringify({
      app: 'clayframe', version: 1, name: ' ', fps: 0, width: -1,
      frames: [{ file: 'a.jpg', hold: 99 }, { hold: 1 }, { file: 'b.jpg', hold: 'x' }],
    }))!;
    expect(m.name).toBe('Imported film');
    expect(m.fps).toBe(12);
    expect(m.width).toBeNull();
    expect(m.frames).toEqual([{ file: 'a.jpg', hold: 8 }, { file: 'b.jpg', hold: 1 }]);
  });
});

describe('planImport', () => {
  it('stores each shot once and rebuilds order and holds', () => {
    const { manifest, files } = planZip(project, false);
    const plan = planImport(manifest, new Set(files.map((f) => f.path)));
    expect(plan.files).toEqual(['frames/frame_0001.jpg', 'frames/frame_0002.jpg']);
    expect(plan.timeline).toEqual([{ file: 0, hold: 1 }, { file: 1, hold: 3 }, { file: 0, hold: 2 }]);
  });

  it('round-trips per-frame looks', () => {
    const filtered = {
      ...project,
      frames: [
        { id: 'a', hold: 1, filter: 'vivid' as const },
        { id: 'b', hold: 2, filter: 'mono' as const },
        { id: 'a', hold: 1 },
      ],
    };
    const { manifest, files } = planZip(filtered, false);
    expect(parseManifest(JSON.stringify(manifest))).toEqual(manifest);
    const plan = planImport(manifest, new Set(files.map((f) => f.path)));
    expect(plan.timeline).toEqual([
      { file: 0, hold: 1, filter: 'vivid' },
      { file: 1, hold: 2, filter: 'mono' },
      { file: 0, hold: 1 },
    ]);
  });

  it('drops frames whose file is missing', () => {
    const { manifest } = planZip(project, true);
    const plan = planImport(manifest, new Set(['frames/frame_0002.jpg']));
    expect(plan.files).toEqual(['frames/frame_0002.jpg']);
    expect(plan.timeline).toEqual([{ file: 0, hold: 1 }]);
  });
});

describe('audio in the manifest', () => {
  const scored: Project = {
    ...project, audioId: 'a1', audioName: 'Click track.mp3', audioOffsetMs: 2000, audioVolume: 0.5, audioLoop: true,
  };

  it('points at the audio file with offset, volume and loop, and round-trips', () => {
    const plan = planZip(scored, false, false, 'audio/mpeg');
    expect(plan.audio).toEqual({ id: 'a1', path: 'audio/Click_track.mp3' });
    expect(plan.manifest.audio).toEqual({ file: 'audio/Click_track.mp3', offsetMs: 2000, volume: 0.5, loop: true });
    expect(parseManifest(JSON.stringify(plan.manifest))).toEqual(plan.manifest);
  });

  it('writes null for a silent film and reads old zips as having none', () => {
    const plan = planZip(project, false);
    expect(plan.audio).toBeNull();
    expect(plan.manifest.audio).toBeNull();
    expect(parseManifest(JSON.stringify({ app: 'clayframe', version: 1, frames: [] }))!.audio).toBeNull();
  });

  it('clamps bad audio values and drops an entry without a file', () => {
    const m = parseManifest(JSON.stringify({
      app: 'clayframe', version: 1, frames: [], audio: { file: 'audio/a.mp3', offsetMs: 'x', volume: 9 },
    }))!;
    expect(m.audio).toEqual({ file: 'audio/a.mp3', offsetMs: 0, volume: 1, loop: false });
    expect(parseManifest(JSON.stringify({ app: 'clayframe', version: 1, frames: [], audio: { volume: 1 } }))!.audio).toBeNull();
  });
});
