import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import type { FrameRecord, Project } from '../model/types';
import {
  collectGarbage, countFrames, createProject, deleteProject, duplicateProject, getImage, getProject, getThumb, listProjects, saveCapture, saveProject,
} from './db';

function frame(p: Project, id: string): FrameRecord {
  return { id, projectId: p.id, image: new Blob([id]), width: 4, height: 2, createdAt: Date.now() };
}

async function withFrames(name: string, ids: string[]): Promise<Project> {
  let p = await createProject(name);
  for (const id of ids) {
    p = await saveCapture({ ...p, frames: [...p.frames, { id, hold: 1 }] }, frame(p, id), { id, thumb: new Blob([id]) });
  }
  return p;
}

describe('storage', () => {
  it('creates and lists projects, newest first', async () => {
    const a = await createProject('First');
    await new Promise((r) => setTimeout(r, 2));
    const b = await saveProject({ ...(await createProject('Second')) });
    const names = (await listProjects()).map((p) => p.name);
    expect(names.indexOf(b.name)).toBeLessThan(names.indexOf(a.name));
  });

  it('normalizes tags on load, including films saved without any', async () => {
    const p = await createProject('Tagged');
    expect((await getProject(p.id))?.tags).toEqual([]);
    await saveProject({ ...p, tags: [' Clay ', 'clay', 'WIP'] });
    expect((await getProject(p.id))?.tags).toEqual(['clay', 'wip']);
    const legacy = { ...p } as Partial<Project>;
    delete legacy.tags;
    await saveProject(legacy as Project);
    expect((await getProject(p.id))?.tags).toEqual([]);
  });

  it('copies tags when duplicating', async () => {
    const p = await withFrames('Tag dup', ['t1']);
    await saveProject({ ...p, tags: ['clay'] });
    expect((await duplicateProject(p.id))?.tags).toEqual(['clay']);
  });

  it('stores a capture with its project update', async () => {
    const p = await withFrames('Capture', ['c1', 'c2']);
    expect((await getProject(p.id))?.frames.map((f) => f.id)).toEqual(['c1', 'c2']);
    expect(await (await getImage('c2'))?.text()).toBe('c2');
    expect(await countFrames(p.id)).toBe(2);
  });

  it('collects frames the timeline dropped', async () => {
    const p = await withFrames('Garbage', ['g1', 'g2', 'g3']);
    const kept = await saveProject({ ...p, frames: p.frames.filter((f) => f.id !== 'g2') });
    expect(await collectGarbage(kept)).toBe(1);
    expect(await getImage('g2')).toBeUndefined();
    expect(await getImage('g1')).toBeDefined();
  });

  it('duplicates a film with new frame ids that outlive the original', async () => {
    const base = await withFrames('Original', ['o1', 'o2']);
    const src = await saveProject({
      ...base, fps: 8, aspect: 'cinema', width: 640, height: 480,
      frames: [{ id: 'o1', hold: 2 }, { id: 'o2', hold: 1 }, { id: 'o1', hold: 3 }],
    });
    const copy = await duplicateProject(src.id);
    expect(copy).toBeDefined();
    expect(copy!.id).not.toBe(src.id);
    expect(copy!.name).toBe('Copy of Original');
    expect([copy!.fps, copy!.aspect, copy!.width, copy!.height]).toEqual([8, 'cinema', 640, 480]);
    expect(copy!.frames.map((f) => f.hold)).toEqual([2, 1, 3]);
    const ids = copy!.frames.map((f) => f.id);
    expect(ids.every((i) => i !== 'o1' && i !== 'o2')).toBe(true);
    expect(ids[0]).toBe(ids[2]);
    expect(await countFrames(copy!.id)).toBe(2);
    expect(await getProject(copy!.id)).toEqual(copy);

    await deleteProject(src.id);
    expect(await (await getImage(ids[1]))?.text()).toBe('o2');
    expect(await (await getThumb(ids[0]))?.text()).toBe('o1');
    expect(await getImage('o1')).toBeUndefined();
  });

  it('returns undefined when duplicating a missing film', async () => {
    expect(await duplicateProject('nope')).toBeUndefined();
  });

  it('fills in cover and notes for films saved without them', async () => {
    const p = await createProject('Old');
    expect([p.coverFrameId, p.notes]).toEqual([null, '']);
    const { coverFrameId: _c, notes: _n, ...legacy } = p;
    const saved = await saveProject(legacy as Project);
    expect((await getProject(saved.id))).toMatchObject({ coverFrameId: null, notes: '' });
    const set = await saveProject({ ...saved, coverFrameId: 'x', notes: 'lamp' });
    expect(await getProject(set.id)).toMatchObject({ coverFrameId: 'x', notes: 'lamp' });
  });

  it('deletes a project and its frames', async () => {
    const p = await withFrames('Doomed', ['d1']);
    await deleteProject(p.id);
    expect(await getProject(p.id)).toBeUndefined();
    expect(await getImage('d1')).toBeUndefined();
  });
});
