import { grabFrame } from '../capture/grab';
import type { EncodedFrame } from '../capture/encode';
import { insertHeldAt, normalizeIndices, rangeIndices, toggleIndex } from '../model/timeline';
import type { FrameRef, Project } from '../model/types';
import { collectGarbage, deleteAudio, getImage, getProject, getThumb, listProjects, saveAudio, saveCapture, saveProject } from '../storage/db';
import { ensurePersistent, isPersisted } from '../storage/persist';
import { history, type Snapshot } from './history';
import { clearImageUrls, setImageLoader } from './images';
import { playShutter, settings } from './settings';
import { createStore } from './store';
import { announce } from './ui';

export interface StudioState {
  project: Project | null;
  /** Index of the frame the next capture goes after; -1 inserts at the start. */
  selected: number;
  /**
   * Indices picked as a multi-selection, sorted. Empty means only `selected` is
   * selected; otherwise it always contains `selected`.
   */
  selectedSet: number[];
  /** Where a shift-click range starts. */
  anchor: number;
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
  selectedSet: [],
  anchor: -1,
  capturing: false,
  shot: 0,
  error: null,
  persisted: null,
  playhead: null,
});

let session = 0;

/** Changes each time a film is opened or closed; stored images unused by the timeline may be cleaned up then. */
export function projectSession(): number {
  return session;
}

let stageVideo: HTMLVideoElement | null = null;

export function setStageVideo(el: HTMLVideoElement | null): void {
  stageVideo = el;
}

/** Ids of the frames before the insertion point, nearest last. */
export function previousIds(state: StudioState): string[] {
  return state.project ? state.project.frames.slice(0, state.selected + 1).map((f) => f.id) : [];
}

export function lastProjectId(): string | null {
  return localStorage.getItem(LAST_PROJECT_KEY);
}

// Every change to the open film runs here in order, against the state at the
// moment it runs, so saves never land out of order or overwrite a newer edit.
let queue: Promise<unknown> = Promise.resolve();
function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
}

export function openProject(id: string): Promise<boolean> {
  return enqueue(async () => {
    const project = await getProject(id);
    if (!project) {
      localStorage.removeItem(LAST_PROJECT_KEY);
      return false;
    }
    await collectGarbage(project);
    session++;
    history.reset();
    clearImageUrls();
    localStorage.setItem(LAST_PROJECT_KEY, id);
    studio.set({
      project,
      selected: project.frames.length - 1,
      selectedSet: [],
      anchor: project.frames.length - 1,
      capturing: false,
      error: null,
      playhead: null,
      persisted: await isPersisted(),
    });
    return true;
  });
}

export function closeProject(): void {
  session++;
  localStorage.removeItem(LAST_PROJECT_KEY);
  history.reset();
  clearImageUrls();
  studio.set({ project: null, selected: -1, selectedSet: [], anchor: -1, error: null, playhead: null });
}

/** Open the previous/next film in the home list (wraps). No-op with fewer than two films. */
export async function openAdjacentProject(delta: -1 | 1): Promise<boolean> {
  const current = studio.get().project;
  if (!current) return false;
  const list = await listProjects();
  if (list.length < 2) return false;
  const i = list.findIndex((p) => p.id === current.id);
  if (i < 0) return false;
  const next = list[(i + delta + list.length) % list.length]!;
  if (next.id === current.id) return false;
  return openProject(next.id);
}

/** Every selected frame index, sorted. Empty when only the start marker is selected. */
export function selectedIndices(state: Pick<StudioState, 'selected' | 'selectedSet'>): number[] {
  if (state.selectedSet.length > 0) return state.selectedSet;
  return state.selected >= 0 ? [state.selected] : [];
}

export type SelectMode = 'single' | 'range' | 'toggle';

/** Select a frame. `range` extends from the anchor, `toggle` adds or removes one; the clicked frame becomes primary. */
export function select(index: number, mode: SelectMode = 'single'): void {
  const state = studio.get();
  const p = state.project;
  if (!p) return;
  const i = clampSelection(index, p.frames.length);
  if (i < 0 || mode === 'single') {
    studio.set({ selected: i, selectedSet: [], anchor: i });
    return;
  }
  if (mode === 'range') {
    const from = state.anchor >= 0 ? state.anchor : Math.max(0, state.selected);
    setSelection(rangeIndices(from, i), i, state.anchor >= 0 ? state.anchor : from);
    return;
  }
  const next = toggleIndex(selectedIndices(state), i);
  if (next.length === 0) return;
  setSelection(next, next.includes(i) ? i : next[next.length - 1], i);
}

/** Select several frames at once; `primary` is where the next paste or capture goes after. */
export function setSelection(indices: number[], primary: number, anchor = primary): void {
  const p = studio.get().project;
  if (!p) return;
  const set = normalizeIndices(indices, p.frames.length);
  if (set.length === 0) return;
  studio.set({
    selected: set.includes(primary) ? primary : set[set.length - 1],
    selectedSet: set.length > 1 ? set : [],
    anchor,
  });
}

export function selectAll(): void {
  const p = studio.get().project;
  if (!p || p.frames.length === 0) return;
  setSelection(rangeIndices(0, p.frames.length - 1), p.frames.length - 1, 0);
}

export function snapshot(): Snapshot {
  const s = studio.get();
  return { frames: s.project?.frames ?? [], selected: s.selected };
}

export interface FrameEditResult {
  frames: FrameRef[];
  selected: number;
  /** Multi-selection to show afterwards; omit for just `selected`. */
  selectedSet?: number[];
}

export type FrameEdit = (frames: FrameRef[], selected: number, selection: number[]) => FrameEditResult | null;

/** Apply an edit to the timeline, show it at once and save it. Returning null makes no change. */
export function editFrames(edit: FrameEdit, record = true): Promise<void> {
  return enqueue(async () => {
    const state = studio.get();
    const { project, selected } = state;
    if (!project) return;
    const out = edit(project.frames, selected, selectedIndices(state));
    if (!out) return;
    if (record) history.push(snapshot());
    const next = { ...project, frames: out.frames, updatedAt: Date.now() };
    const primary = clampSelection(out.selected, out.frames.length);
    const set = normalizeIndices(out.selectedSet ?? [], out.frames.length);
    studio.set({
      project: next,
      selected: primary,
      selectedSet: set.length > 1 && set.includes(primary) ? set : [],
      anchor: set.length > 1 ? set[0] : primary,
    });
    await saveProject(next);
  });
}

export function undo(): Promise<void> {
  const prev = history.undo(snapshot());
  if (!prev) return Promise.resolve();
  announce('Undone');
  return editFrames(() => prev, false);
}

export function redo(): Promise<void> {
  const next = history.redo(snapshot());
  if (!next) return Promise.resolve();
  announce('Redone');
  return editFrames(() => next, false);
}

export function updateProject(patch: Partial<Pick<Project, 'name' | 'fps' | 'aspect' | 'cropX' | 'cropY' | 'coverFrameId' | 'notes' | 'tags' | 'audioOffsetMs' | 'audioVolume' | 'audioLoop'>>): Promise<void> {
  return enqueue(async () => {
    const project = studio.get().project;
    if (!project) return;
    const next = { ...project, ...patch, updatedAt: Date.now() };
    studio.set({ project: next });
    await saveProject(next);
  });
}

/**
 * Make `blob` the film's audio bed, replacing any earlier one. Not an undo step: the old clip is
 * deleted once the film points at the new one, so no blob is left behind.
 */
export function attachAudio(
  blob: Blob,
  name: string,
  mime: string,
  settingsFrom?: Partial<Pick<Project, 'audioOffsetMs' | 'audioVolume' | 'audioLoop'>>,
): Promise<void> {
  return enqueue(async () => {
    const project = studio.get().project;
    if (!project) return;
    const audioId = await saveAudio(project.id, blob, mime);
    const next: Project = {
      ...project,
      audioId,
      audioName: name,
      audioOffsetMs: settingsFrom?.audioOffsetMs ?? 0,
      audioVolume: settingsFrom?.audioVolume ?? project.audioVolume,
      audioLoop: settingsFrom?.audioLoop ?? false,
      updatedAt: Date.now(),
    };
    studio.set({ project: next });
    await saveProject(next);
    if (project.audioId) await deleteAudio(project.audioId);
  });
}

export function removeAudio(): Promise<void> {
  return enqueue(async () => {
    const project = studio.get().project;
    if (!project?.audioId) return;
    const next: Project = {
      ...project, audioId: null, audioName: null, audioOffsetMs: 0, audioLoop: false, updatedAt: Date.now(),
    };
    studio.set({ project: next });
    await saveProject(next);
    await deleteAudio(project.audioId);
  });
}

/**
 * Store an encoded frame and insert it at `index` (default: after the
 * selection), then select it. `shownFor` is how many output frames it lasts
 * (1 for a capture). Resolves once the frame is safely written.
 */
export function addFrame(frame: EncodedFrame, index?: number, record = true, shownFor = 1): Promise<void> {
  return enqueue(async () => {
    const { project, selected } = studio.get();
    if (!project) return;
    const at = index ?? selected + 1;
    const id = crypto.randomUUID();
    const before = snapshot();
    const frames = insertHeldAt(project.frames, at, id, shownFor);
    const saved = await saveCapture(
      {
        ...project,
        width: project.width ?? frame.width,
        height: project.height ?? frame.height,
        frames,
      },
      { id, projectId: project.id, image: frame.image, width: frame.width, height: frame.height, createdAt: Date.now() },
      { id, thumb: frame.thumb },
    );
    if (record) history.push(before);
    const last = Math.min(at, frames.length - 1) + (frames.length - project.frames.length) - 1;
    studio.set({ project: saved, selected: last, selectedSet: [], anchor: last });
  });
}

export async function capture(): Promise<void> {
  const { project, capturing } = studio.get();
  if (!project || capturing || !stageVideo || !stageVideo.srcObject) return;
  studio.set({ capturing: true, error: null });
  try {
    const target = project.width && project.height ? { width: project.width, height: project.height } : undefined;
    const frame = await grabFrame(stageVideo, target, settings.get().quality);
    await addFrame(frame);
    playShutter();
    announce(`Frame ${studio.get().selected + 1} captured`);
    studio.set((s) => ({ shot: s.shot + 1 }));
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

function clampSelection(index: number, length: number): number {
  return Math.max(-1, Math.min(length - 1, index));
}
