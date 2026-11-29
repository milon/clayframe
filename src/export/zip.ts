import { strToU8, zipSync, type Zippable } from 'fflate';
import type { Project } from '../model/types';
import { getImage } from '../storage/db';
import { ExportCancelled } from './download';
import { planZip } from './manifest';

export async function exportZip(
  p: Project,
  expandHolds: boolean,
  onProgress: (done: number, total: number) => void,
  signal?: AbortSignal,
): Promise<Blob> {
  const { manifest, files } = planZip(p, expandHolds);
  const zipped: Zippable = {};
  const bytesById = new Map<string, Uint8Array>();

  for (let i = 0; i < files.length; i++) {
    if (signal?.aborted) throw new ExportCancelled();
    const { id, path } = files[i];
    let bytes = bytesById.get(id);
    if (!bytes) {
      const blob = await getImage(id);
      if (!blob) throw new Error('A frame is missing from storage.');
      bytes = new Uint8Array(await blob.arrayBuffer());
      if (expandHolds) bytesById.set(id, bytes);
    }
    // JPEGs are already compressed; store them as they are.
    zipped[path] = [bytes, { level: 0 }];
    onProgress(i + 1, files.length);
  }
  zipped['project.json'] = strToU8(JSON.stringify(manifest, null, 2));

  return new Blob([zipSync(zipped) as Uint8Array<ArrayBuffer>], { type: 'application/zip' });
}
