import { strToU8, zipSync, type Zippable } from 'fflate';
import type { Project } from '../model/types';
import { ExportCancelled } from './download';
import { frameLoader } from './frames';
import { getAudio } from '../storage/db';
import { framesCrop, planZip } from './manifest';

export async function exportZip(
  p: Project,
  expandHolds: boolean,
  cropped: boolean,
  quality: number,
  onProgress: (done: number, total: number) => void,
  signal?: AbortSignal,
): Promise<Blob> {
  const bed = p.audioId ? await getAudio(p.audioId) : undefined;
  // A film whose clip is gone from storage is exported without it rather than pointing at nothing.
  const { manifest, files, audio } = planZip(bed ? p : { ...p, audioId: null }, expandHolds, cropped, bed?.mime);
  const load = frameLoader(cropped ? framesCrop(p) : null, quality);
  const zipped: Zippable = {};
  const bytesById = new Map<string, Uint8Array>();

  for (let i = 0; i < files.length; i++) {
    if (signal?.aborted) throw new ExportCancelled();
    const { id, path } = files[i];
    let bytes = bytesById.get(id);
    if (!bytes) {
      bytes = new Uint8Array(await (await load(id)).arrayBuffer());
      if (expandHolds) bytesById.set(id, bytes);
    }
    // JPEGs are already compressed; store them as they are.
    zipped[path] = [bytes, { level: 0 }];
    onProgress(i + 1, files.length);
  }
  if (audio && bed) zipped[audio.path] = [new Uint8Array(await bed.blob.arrayBuffer()), { level: 0 }];
  zipped['project.json'] = strToU8(JSON.stringify(manifest, null, 2));

  return new Blob([zipSync(zipped) as Uint8Array<ArrayBuffer>], { type: 'application/zip' });
}
