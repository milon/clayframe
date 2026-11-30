import { fileToFrame, folderName, sortImages } from '../import/folder';
import { audioMimeFor } from '../model/audio';
import { isZip, planImport, readZip, type ZipContents } from '../import/zip';
import { createProject } from '../storage/db';
import { ensurePersistent } from '../storage/persist';
import { history } from './history';
import { settings } from './settings';
import { createStore } from './store';
import { addFrame, attachAudio, describeSaveError, editFrames, openProject, snapshot, studio, updateProject } from './studio';

export interface ImportState {
  running: boolean;
  done: number;
  total: number;
  skipped: string[];
  error: string | null;
  /** Set when the last import finished, so the result can be shown. */
  finished: boolean;
  /** Name of the film rebuilt from a Clayframe zip, if that is what was imported. */
  restored: string | null;
}

export const importer = createStore<ImportState>({
  running: false, done: 0, total: 0, skipped: [], error: null, finished: false, restored: null,
});

let controller: AbortController | null = null;

export function cancelImport(): void {
  controller?.abort();
}

export function dismissImport(): void {
  importer.set({ finished: false, skipped: [], error: null });
}

/**
 * Turn image files into frames. Without an open film a new one is created
 * (named after the folder); with one, frames go after the selected frame.
 * The whole import is one undo step. A Clayframe zip is restored as a new
 * film; any other zip is read as a folder of images.
 */
export async function importImages(files: File[]): Promise<void> {
  if (importer.get().running) return;
  controller = new AbortController();
  importer.set({ running: true, done: 0, total: 0, skipped: [], error: null, finished: false, restored: null });

  try {
    const zip = files.find(isZip);
    let zipped: ZipContents | null = null;
    if (zip) {
      zipped = await readZip(zip);
      if (zipped.manifest) {
        await restoreFilm(zipped, controller.signal);
        return;
      }
    }
    const all = zipped ? [...files.filter((f) => !isZip(f)), ...zipped.files] : files;
    await addImages(all, controller.signal);
  } catch (err) {
    importer.set({ error: describeSaveError(err) });
  } finally {
    controller = null;
    importer.set({ running: false, finished: true });
  }
}

async function addImages(files: File[], signal: AbortSignal): Promise<void> {
  const sorted = sortImages(files);
  if (sorted.length === 0) {
    importer.set({ error: 'No images were found in that selection.' });
    return;
  }
  importer.set({ total: sorted.length });

  if (!studio.get().project) {
    const s = settings.get();
    const created = await createProject(folderName(files) || 'Imported film', s.defaultFps, s.defaultAspect);
    await openProject(created.id);
  }
  const projectId = studio.get().project!.id;
  history.push(snapshot());
  const skipped: string[] = [];

  for (let i = 0; i < sorted.length && !signal.aborted; i++) {
    const project = studio.get().project;
    if (project?.id !== projectId) break;
    const file = sorted[i];
    try {
      const frame = await fileToFrame(file, project.width, project.height, settings.get().quality);
      await addFrame(frame, undefined, false);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'QuotaExceededError') throw err;
      skipped.push(file.webkitRelativePath || file.name);
    }
    importer.set({ done: i + 1, skipped: skipped.slice() });
  }
  void ensurePersistent().then((persisted) => studio.set({ persisted }));
}

/** Rebuild an exported film: each shot stored once, then order and holds from the manifest. */
async function restoreFilm({ manifest, byPath }: ZipContents, signal: AbortSignal): Promise<void> {
  const m = manifest!;
  const plan = planImport(m, new Set(byPath.keys()));
  if (plan.files.length === 0) {
    importer.set({ error: 'That zip has a project.json but none of its frames.' });
    return;
  }
  importer.set({ total: plan.files.length, restored: m.name });

  const created = await createProject(m.name, m.fps, m.aspect);
  await openProject(created.id);
  await updateProject({
    notes: m.notes,
    tags: m.tags,
    cropX: m.cropX ?? 0.5,
    cropY: m.cropY ?? 0.5,
  });
  const skipped: string[] = [];
  // Where each stored file landed in the timeline, or -1 if it could not be read.
  const position: number[] = [];

  for (let i = 0; i < plan.files.length && !signal.aborted; i++) {
    const project = studio.get().project;
    if (project?.id !== created.id) return;
    const path = plan.files[i];
    try {
      const frame = await fileToFrame(
        byPath.get(path)!, project.width ?? m.width, project.height ?? m.height, settings.get().quality, true,
      );
      await addFrame(frame, undefined, false);
      position.push(studio.get().project!.frames.length - 1);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'QuotaExceededError') throw err;
      position.push(-1);
      skipped.push(path);
    }
    importer.set({ done: i + 1, skipped: skipped.slice() });
  }

  if (studio.get().project?.id !== created.id) return;
  await editFrames((frames) => {
    const timeline = plan.timeline
      .filter((t) => (position[t.file] ?? -1) >= 0)
      .map((t) => (t.filter && t.filter !== 'none'
        ? { id: frames[position[t.file]].id, hold: t.hold, filter: t.filter }
        : { id: frames[position[t.file]].id, hold: t.hold }));
    return { frames: timeline, selected: timeline.length - 1 };
  }, false);

  // The audio bed is optional: a missing or unreadable file leaves the film silent.
  const bed = m.audio ? byPath.get(m.audio.file) : undefined;
  if (m.audio && bed && studio.get().project?.id === created.id) {
    const mime = bed.type.startsWith('audio/') ? bed.type : audioMimeFor(bed.name);
    try {
      await attachAudio(bed, bed.name, mime, {
        audioOffsetMs: m.audio.offsetMs,
        audioVolume: m.audio.volume,
        audioLoop: m.audio.loop === true,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'QuotaExceededError') throw err;
      skipped.push(m.audio.file);
      importer.set({ skipped: skipped.slice() });
    }
  } else if (m.audio) {
    skipped.push(m.audio.file);
    importer.set({ skipped: skipped.slice() });
  }
  void ensurePersistent().then((persisted) => studio.set({ persisted }));
}
