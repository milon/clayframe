import type { Project } from '../model/types';
import { getImage } from '../storage/db';
import { ExportCancelled } from './download';
import { planZip } from './manifest';

export function folderExportSupported(): boolean {
  return typeof window.showDirectoryPicker === 'function';
}

/** Ask for a parent folder. Must run inside the click that started the export. */
export async function pickFolder(): Promise<FileSystemDirectoryHandle | null> {
  try {
    return await window.showDirectoryPicker!({ id: 'clayframe-export', mode: 'readwrite', startIn: 'pictures' });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return null;
    throw err;
  }
}

/**
 * Write the same layout as the zip (frames/frame_NNNN.jpg plus project.json)
 * into a new folder called `name` inside `parent`.
 */
export async function exportFolder(
  parent: FileSystemDirectoryHandle,
  name: string,
  p: Project,
  expandHolds: boolean,
  onProgress: (done: number, total: number) => void,
  signal?: AbortSignal,
): Promise<void> {
  const { manifest, files } = planZip(p, expandHolds);
  const root = await parent.getDirectoryHandle(name, { create: true });
  const framesDir = await root.getDirectoryHandle('frames', { create: true });

  for (let i = 0; i < files.length; i++) {
    if (signal?.aborted) throw new ExportCancelled();
    const { id, path } = files[i];
    const blob = await getImage(id);
    if (!blob) throw new Error('A frame is missing from storage.');
    await writeFile(framesDir, path.slice('frames/'.length), blob);
    onProgress(i + 1, files.length);
  }
  await writeFile(root, 'project.json', new Blob([JSON.stringify(manifest, null, 2)], { type: 'application/json' }));
}

async function writeFile(dir: FileSystemDirectoryHandle, name: string, data: Blob): Promise<void> {
  const handle = await dir.getFileHandle(name, { create: true });
  const out = await handle.createWritable();
  try {
    await out.write(data);
    await out.close();
  } catch (err) {
    await out.abort().catch(() => undefined);
    throw err;
  }
}
