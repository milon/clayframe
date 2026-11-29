import { grabFrame } from '../capture/grab';
import { insertAt } from '../model/timeline';
import type { FrameRef, Project } from '../model/types';
import { collectGarbage, getImage, getProject, getThumb, saveCapture, saveProject } from '../storage/db';
import { ensurePersistent, isPersisted } from '../storage/persist';
import { clearImageUrls, setImageLoader } from './images';
import { createStore } from './store';

export interface StudioState {
  project: Project | null;
  /** Index of the frame the next capture goes after; -1 inserts at the start. */
  selected: number;
  capturing: boolean;
  /** Bumped on each capture so the stage can flash. */
  shot: number;
  error: string | null;
  persisted: boolean | null;
  /** Timeline index being shown by playback, or null when not playing. */
  playhead: number | null;
}

const LAST_PROJECT_KEY = 'clayframe.lastProject';

setImageLoader((id, kind) => (kind === 'image' ? getImage(id) : getThumb(id)));

export const studio = createStore<StudioState>({
  project: null,
  selected: -1,
  capturing: false,
  shot: 0,
  error: null,
  persisted: null,
  playhead: null,
});

let stageVideo: HTMLVideoElement | null = null;

export function setStageVideo(el: HTMLVideoElement | null): void {
  stageVideo = el;
}

export function currentProject(): Project {
  const p = studio.get().project;
  if (!p) throw new Error('No project is open.');
  return p;
}

/** Ids of the frames before the insertion point, nearest last. */
export function previousIds(state: StudioState): string[] {
  return state.project ? state.project.frames.slice(0, state.selected + 1).map((f) => f.id) : [];
}

export function lastProjectId(): string | null {
  return localStorage.getItem(LAST_PROJECT_KEY);
}

export async function openProject(id: string): Promise<boolean> {
  const project = await getProject(id);
  if (!project) {
    localStorage.removeItem(LAST_PROJECT_KEY);
    return false;
  }
  await collectGarbage(project);
  clearImageUrls();
  localStorage.setItem(LAST_PROJECT_KEY, id);
  studio.set({
    project,
    selected: project.frames.length - 1,
    capturing: false,
    error: null,
    persisted: await isPersisted(),
  });
  return true;
}

export function closeProject(): void {
  localStorage.removeItem(LAST_PROJECT_KEY);
  clearImageUrls();
  studio.set({ project: null, selected: -1, error: null });
}

export function select(index: number): void {
  const p = studio.get().project;
  if (!p) return;
  studio.set({ selected: Math.max(-1, Math.min(p.frames.length - 1, index)) });
}

/** Save a new frame order; `selected` defaults to keeping the same index in range. */
export async function setFrames(frames: FrameRef[], selected?: number): Promise<void> {
  const p = currentProject();
  const next = { ...p, frames };
  studio.set({
    project: next,
    selected: Math.max(-1, Math.min(frames.length - 1, selected ?? studio.get().selected)),
  });
  studio.set({ project: await saveProject(next) });
}

export async function updateProject(patch: Partial<Pick<Project, 'name' | 'fps'>>): Promise<void> {
  const next = { ...currentProject(), ...patch };
  studio.set({ project: next });
  studio.set({ project: await saveProject(next) });
}

export async function capture(): Promise<void> {
  const { project, selected, capturing } = studio.get();
  if (!project || capturing || !stageVideo || !stageVideo.srcObject) return;
  studio.set({ capturing: true, error: null });
  try {
    const target = project.width && project.height ? { width: project.width, height: project.height } : undefined;
    const g = await grabFrame(stageVideo, target);
    const id = crypto.randomUUID();
    const next: Project = {
      ...project,
      width: project.width ?? g.width,
      height: project.height ?? g.height,
      frames: insertAt(project.frames, selected + 1, id),
    };
    const saved = await saveCapture(
      next,
      { id, projectId: project.id, image: g.image, width: g.width, height: g.height, createdAt: Date.now() },
      { id, thumb: g.thumb },
    );
    studio.set((s) => ({ project: saved, selected: selected + 1, shot: s.shot + 1 }));
    if (!studio.get().persisted) void ensurePersistent().then((persisted) => studio.set({ persisted }));
  } catch (err) {
    studio.set({ error: describeSaveError(err) });
  } finally {
    studio.set({ capturing: false });
  }
}

export function describeSaveError(err: unknown): string {
  if (err instanceof DOMException && err.name === 'QuotaExceededError') {
    return 'Storage is full, so the frame was not saved. Export and delete old projects to make room.';
  }
  return err instanceof Error ? err.message : 'The frame could not be saved.';
}
