import { grabFrame } from '../capture/grab';
import { insertAt } from '../model/timeline';
import type { Project } from '../model/types';
import { setImageLoader } from './images';
import { createStore } from './store';

export interface StudioState {
  project: Project;
  /** Index of the frame the next capture goes after; -1 inserts at the start. */
  selected: number;
  capturing: boolean;
  /** Bumped on each capture so the stage can flash. */
  shot: number;
  error: string | null;
}

const memory = new Map<string, { image: Blob; thumb: Blob }>();
setImageLoader(async (id, kind) => memory.get(id)?.[kind]);

function emptyProject(): Project {
  const now = Date.now();
  return {
    id: crypto.randomUUID(), name: 'Untitled', fps: 12, width: null, height: null,
    frames: [], createdAt: now, updatedAt: now,
  };
}

export const studio = createStore<StudioState>({
  project: emptyProject(),
  selected: -1,
  capturing: false,
  shot: 0,
  error: null,
});

let stageVideo: HTMLVideoElement | null = null;

export function setStageVideo(el: HTMLVideoElement | null): void {
  stageVideo = el;
}

/** Ids of the frames before the insertion point, nearest last. */
export function previousIds(state: StudioState): string[] {
  return state.project.frames.slice(0, state.selected + 1).map((f) => f.id);
}

export async function capture(): Promise<void> {
  const { project, selected, capturing } = studio.get();
  if (capturing || !stageVideo || !stageVideo.srcObject) return;
  studio.set({ capturing: true, error: null });
  try {
    const target = project.width && project.height ? { width: project.width, height: project.height } : undefined;
    const g = await grabFrame(stageVideo, target);
    const id = crypto.randomUUID();
    memory.set(id, { image: g.image, thumb: g.thumb });
    const next: Project = {
      ...project,
      width: project.width ?? g.width,
      height: project.height ?? g.height,
      frames: insertAt(project.frames, selected + 1, id),
      updatedAt: Date.now(),
    };
    studio.set((s) => ({ project: next, selected: selected + 1, shot: s.shot + 1 }));
  } catch (err) {
    studio.set({ error: err instanceof Error ? err.message : 'Capture failed.' });
  } finally {
    studio.set({ capturing: false });
  }
}
