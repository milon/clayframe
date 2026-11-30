import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { DEFAULT_ASPECT, normalizeAspect, type AspectPreset } from '../model/aspect';
import { normalizeTags } from '../model/tags';
import type { FrameRecord, Project, ThumbRecord } from '../model/types';

interface ClayDB extends DBSchema {
  projects: { key: string; value: Project };
  frames: { key: string; value: FrameRecord; indexes: { byProject: string } };
  thumbs: { key: string; value: ThumbRecord };
}

let dbPromise: Promise<IDBPDatabase<ClayDB>> | null = null;

function db(): Promise<IDBPDatabase<ClayDB>> {
  dbPromise ??= openDB<ClayDB>('clayframe', 1, {
    upgrade(d) {
      d.createObjectStore('projects', { keyPath: 'id' });
      d.createObjectStore('frames', { keyPath: 'id' }).createIndex('byProject', 'projectId');
      d.createObjectStore('thumbs', { keyPath: 'id' });
    },
  });
  return dbPromise;
}

export async function listProjects(): Promise<Project[]> {
  const all = await (await db()).getAll('projects');
  return all.map(withAspect).sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getProject(id: string): Promise<Project | undefined> {
  const p = await (await db()).get('projects', id);
  return p ? withAspect(p) : undefined;
}

export async function createProject(name: string, fps = 12, aspect: AspectPreset = DEFAULT_ASPECT): Promise<Project> {
  const now = Date.now();
  const p: Project = {
    id: crypto.randomUUID(), name, fps, aspect, width: null, height: null,
    frames: [], coverFrameId: null, notes: '', tags: [], createdAt: now, updatedAt: now,
  };
  await (await db()).put('projects', p);
  return p;
}

/** Fill in `aspect`, `coverFrameId`, `notes` and `tags` for films saved before those fields existed. */
export function withAspect(p: Project): Project {
  return {
    ...p,
    aspect: normalizeAspect(p.aspect),
    coverFrameId: typeof p.coverFrameId === 'string' && p.coverFrameId ? p.coverFrameId : null,
    notes: typeof p.notes === 'string' ? p.notes : '',
    tags: normalizeTags(p.tags),
  };
}

export async function saveProject(p: Project): Promise<Project> {
  const next = { ...p, updatedAt: Date.now() };
  await (await db()).put('projects', next);
  return next;
}

/** The frame, its thumbnail and the project that references it commit together or not at all. */
export async function saveCapture(next: Project, frame: FrameRecord, thumb: ThumbRecord): Promise<Project> {
  const saved = { ...next, updatedAt: Date.now() };
  const tx = (await db()).transaction(['projects', 'frames', 'thumbs'], 'readwrite');
  await Promise.all([
    tx.objectStore('frames').put(frame),
    tx.objectStore('thumbs').put(thumb),
    tx.objectStore('projects').put(saved),
    tx.done,
  ]);
  return saved;
}

export async function getImage(id: string): Promise<Blob | undefined> {
  return (await (await db()).get('frames', id))?.image;
}

export async function getThumb(id: string): Promise<Blob | undefined> {
  return (await (await db()).get('thumbs', id))?.thumb;
}

export async function deleteProject(id: string): Promise<void> {
  const d = await db();
  const ids = await d.getAllKeysFromIndex('frames', 'byProject', id);
  const tx = d.transaction(['projects', 'frames', 'thumbs'], 'readwrite');
  await Promise.all([
    ...ids.flatMap((k) => [tx.objectStore('frames').delete(k), tx.objectStore('thumbs').delete(k)]),
    tx.objectStore('projects').delete(id),
    tx.done,
  ]);
}

/**
 * Copy a film into a new project named "Copy of …". Every frame the timeline references gets a new id
 * (image and thumbnail both), so deleting either film never touches the other. Frames the timeline
 * dropped are not carried over. All of it commits in one transaction.
 */
export async function duplicateProject(id: string): Promise<Project | undefined> {
  const d = await db();
  const tx = d.transaction(['projects', 'frames', 'thumbs'], 'readwrite');
  const source = await tx.objectStore('projects').get(id);
  if (!source) {
    await tx.done;
    return undefined;
  }
  const now = Date.now();
  const copy: Project = {
    ...withAspect(source),
    id: crypto.randomUUID(),
    name: `Copy of ${source.name}`,
    frames: [],
    createdAt: now,
    updatedAt: now,
  };
  const renamed = new Map<string, string>();
  for (const ref of source.frames) {
    let newId = renamed.get(ref.id);
    if (!newId) {
      const [frame, thumb] = await Promise.all([
        tx.objectStore('frames').get(ref.id),
        tx.objectStore('thumbs').get(ref.id),
      ]);
      if (!frame) continue; // a dangling ref has nothing to copy
      newId = crypto.randomUUID();
      renamed.set(ref.id, newId);
      tx.objectStore('frames').put({ ...frame, id: newId, projectId: copy.id });
      if (thumb) tx.objectStore('thumbs').put({ ...thumb, id: newId });
    }
    copy.frames.push({ ...ref, id: newId });
  }
  // The cover points at a frame id, which the copy renamed.
  copy.coverFrameId = (source.coverFrameId && renamed.get(source.coverFrameId)) || null;
  tx.objectStore('projects').put(copy);
  await tx.done;
  return copy;
}

/** Delete frames the timeline no longer references. Only safe when no undo history can bring them back. */
export async function collectGarbage(p: Project): Promise<number> {
  const d = await db();
  const used = new Set(p.frames.map((f) => f.id));
  const ids = await d.getAllKeysFromIndex('frames', 'byProject', p.id);
  const orphans = ids.filter((k) => !used.has(k));
  if (orphans.length === 0) return 0;
  const tx = d.transaction(['frames', 'thumbs'], 'readwrite');
  await Promise.all([
    ...orphans.flatMap((k) => [tx.objectStore('frames').delete(k), tx.objectStore('thumbs').delete(k)]),
    tx.done,
  ]);
  return orphans.length;
}

export async function countFrames(projectId: string): Promise<number> {
  return (await db()).countFromIndex('frames', 'byProject', projectId);
}
