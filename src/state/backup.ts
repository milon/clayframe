import { exportFilename } from '../export/download';
import { folderExportSupported, pickFolder } from '../export/folder';
import { exportZip } from '../export/zip';
import { listProjects } from '../storage/db';
import { settings } from './settings';
import { announce } from './ui';

/** Write a zip of every film into a user-picked folder (Chromium). */
export async function backupAllToFolder(): Promise<void> {
  if (!folderExportSupported()) {
    announce('This browser cannot write to a folder.');
    return;
  }
  const parent = await pickFolder();
  if (!parent) return;
  const projects = await listProjects();
  if (projects.length === 0) {
    announce('No films to back up.');
    return;
  }
  const quality = settings.get().quality;
  let done = 0;
  for (const p of projects) {
    if (!p.width || p.frames.length === 0) continue;
    const blob = await exportZip(p, false, false, quality, () => undefined);
    const name = exportFilename(p.name, 'zip');
    const handle = await parent.getFileHandle(name, { create: true });
    const writable = await handle.createWritable();
    await writable.write(blob);
    await writable.close();
    done++;
  }
  announce(done === 0 ? 'No films with frames to back up.' : `Backed up ${done} film${done === 1 ? '' : 's'}.`);
}
