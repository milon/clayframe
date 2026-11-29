import { fileToFrame, folderName, sortImages } from '../import/folder';
import { settings } from './settings';
import { createProject } from '../storage/db';
import { ensurePersistent } from '../storage/persist';
import { history } from './history';
import { createStore } from './store';
import { addFrame, describeSaveError, openProject, snapshot, studio } from './studio';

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
 * The whole import is one undo step.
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

  if (!studio.get().project) {
    const created = await createProject(folderName(files) || 'Imported film', settings.get().defaultFps);
    await openProject(created.id);
  }
  const projectId = studio.get().project!.id;
  history.push(snapshot());
  const skipped: string[] = [];

  try {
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
  } catch (err) {
    importer.set({ error: describeSaveError(err) });
  } finally {
    controller = null;
    importer.set({ running: false, finished: true, skipped });
  }
}
