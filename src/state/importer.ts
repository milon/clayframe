import { fileToFrame, folderName, sortImages } from '../import/folder';
import { insertAt } from '../model/timeline';
import type { Project } from '../model/types';
import { createProject, getProject, saveCapture } from '../storage/db';
import { ensurePersistent } from '../storage/persist';
import { createStore } from './store';
import { describeSaveError, openProject, studio } from './studio';

export interface ImportState {
  running: boolean;
  done: number;
  total: number;
  skipped: string[];
  error: string | null;
  /** Set when the last import finished, so the result can be shown. */
  finished: boolean;
}

export const importer = createStore<ImportState>({
  running: false, done: 0, total: 0, skipped: [], error: null, finished: false,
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
 */
export async function importImages(files: File[]): Promise<void> {
  if (importer.get().running) return;
  const sorted = sortImages(files);
  if (sorted.length === 0) {
    importer.set({ finished: true, total: 0, done: 0, skipped: [], error: 'No images were found in that selection.' });
    return;
  }

  controller = new AbortController();
  const { signal } = controller;
  importer.set({ running: true, done: 0, total: sorted.length, skipped: [], error: null, finished: false });

  const open = studio.get().project;
  let project: Project = open ?? await createProject(folderName(files) || 'Imported film', 12);
  let at = open ? studio.get().selected + 1 : 0;
  const skipped: string[] = [];

  try {
    for (let i = 0; i < sorted.length && !signal.aborted; i++) {
      const file = sorted[i];
      let frame;
      try {
        frame = await fileToFrame(file, project.width, project.height);
      } catch {
        skipped.push(file.webkitRelativePath || file.name);
        importer.set({ done: i + 1, skipped: skipped.slice() });
        continue;
      }
      const id = crypto.randomUUID();
      project = await saveCapture(
        {
          ...project,
          width: project.width ?? frame.width,
          height: project.height ?? frame.height,
          frames: insertAt(project.frames, at, id),
        },
        { id, projectId: project.id, image: frame.image, width: frame.width, height: frame.height, createdAt: Date.now() },
        { id, thumb: frame.thumb },
      );
      if (open && studio.get().project?.id === project.id) studio.set({ project, selected: at });
      at++;
      importer.set({ done: i + 1 });
    }
    void ensurePersistent().then((persisted) => studio.set({ persisted }));
  } catch (err) {
    importer.set({ error: describeSaveError(err) });
  } finally {
    controller = null;
    importer.set({ running: false, finished: true, skipped });
    if (!open) await openProject(project.id);
    else if (studio.get().project?.id === project.id) {
      const latest = await getProject(project.id);
      if (latest) studio.set({ project: latest });
    }
  }
}
