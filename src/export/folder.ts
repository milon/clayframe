import type { Project } from '../model/types';
import { ExportCancelled } from './download';
import { frameLoader } from './frames';
import { getAudio } from '../storage/db';
import { framesCrop, planZip } from './manifest';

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
  cropped: boolean,
  quality: number,
  onProgress: (done: number, total: number) => void,
  signal?: AbortSignal,
): Promise<void> {
  const bed = p.audioId ? await getAudio(p.audioId) : undefined;
  const { manifest, files, audio } = planZip(bed ? p : { ...p, audioId: null }, expandHolds, cropped, bed?.mime);
  const load = frameLoader(cropped ? framesCrop(p) : null, quality);
  const root = await parent.getDirectoryHandle(name, { create: true });
  const framesDir = await root.getDirectoryHandle('frames', { create: true });

  for (let i = 0; i < files.length; i++) {
    if (signal?.aborted) throw new ExportCancelled();
    const { id, path } = files[i];
    await writeFile(framesDir, path.slice('frames/'.length), await load(id));
    onProgress(i + 1, files.length);
  }
  if (audio && bed) {
    const audioDir = await root.getDirectoryHandle('audio', { create: true });
    await writeFile(audioDir, audio.path.slice('audio/'.length), bed.blob);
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
