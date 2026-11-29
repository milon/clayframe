import { download, ExportCancelled, exportFilename } from '../export/download';
import { exportMp4 } from '../export/mp4';
import { exportSize, type SizePreset } from '../export/size';
import { expand } from '../model/timeline';
import { createStore } from './store';
import { stopPlayback } from './playback';
import { studio } from './studio';

export type ExportFormat = 'mp4';

export interface ExportState {
  open: boolean;
  running: boolean;
  done: number;
  total: number;
  error: string | null;
  format: ExportFormat;
  size: SizePreset;
}

export const exporter = createStore<ExportState>({
  open: false,
  running: false,
  done: 0,
  total: 0,
  error: null,
  format: 'mp4',
  size: 'original',
});

let controller: AbortController | null = null;

export function openExport(): void {
  stopPlayback();
  exporter.set({ open: true, error: null, done: 0, total: 0 });
}

export function closeExport(): void {
  if (exporter.get().running) return;
  exporter.set({ open: false });
}

export function cancelExport(): void {
  controller?.abort();
}

export async function runExport(): Promise<void> {
  const project = studio.get().project;
  if (!project || exporter.get().running || project.frames.length === 0 || !project.width || !project.height) return;
  const { format, size: preset } = exporter.get();
  const size = exportSize(project.width, project.height, preset);
  const seq = expand(project.frames);

  controller = new AbortController();
  exporter.set({ running: true, done: 0, total: seq.length, error: null });
  try {
    const onProgress = (done: number, total: number) => exporter.set({ done, total });
    let blob: Blob;
    switch (format) {
      case 'mp4':
        blob = await exportMp4({ seq, fps: project.fps, size, onProgress, signal: controller.signal });
        break;
    }
    download(blob, exportFilename(project.name, 'mp4'));
    exporter.set({ open: false });
  } catch (err) {
    if (!(err instanceof ExportCancelled)) {
      exporter.set({ error: err instanceof Error ? err.message : 'Export failed.' });
    }
  } finally {
    controller = null;
    exporter.set({ running: false });
  }
}
