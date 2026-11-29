import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import type { FrameRecord, Project } from '../model/types';
import {
  collectGarbage, countFrames, createProject, deleteProject, getImage, getProject, listProjects, saveCapture, saveProject,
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

  it('deletes a project and its frames', async () => {
    const p = await withFrames('Doomed', ['d1']);
    await deleteProject(p.id);
    expect(await getProject(p.id)).toBeUndefined();
    expect(await getImage('d1')).toBeUndefined();
  });
});
