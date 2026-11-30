import { download, ExportCancelled, exportFilename } from '../export/download';
import { AUDIO_UNSUPPORTED, audioEncodeSupported } from '../export/audio';
import { canShareFile, shareFile, toFile } from '../export/share';
import { getAudio } from '../storage/db';
import { exportGif } from '../export/gif';
import { exportMp4, mp4Supported } from '../export/mp4';
import { exportCrop, exportSize, type SizePreset } from '../export/size';
import { exportWebm, recorderMimeType } from '../export/webm';
import { exportWebp, webpEncodeSupported } from '../export/webp';
import { exportZip } from '../export/zip';
import { exportFolder, folderExportSupported, pickFolder } from '../export/folder';
import { expandSlots } from '../model/timeline';
import { settings } from './settings';
import { createStore } from './store';
import { stopPlayback } from './playback';
import { studio } from './studio';
import { chromaKey } from './view';

export type ExportFormat = 'mp4' | 'webm' | 'gif' | 'webp' | 'zip' | 'folder';

export interface ExportState {
  open: boolean;
  running: boolean;
  done: number;
  total: number;
  error: string | null;
  format: ExportFormat;
  size: SizePreset;
  expandHolds: boolean;
  /** Image sequences only: write JPEGs cropped to the film's aspect instead of full frames. */
  cropFrames: boolean;
  /** A finished video that can be shared, kept so the share button has a fresh click to run in. */
  shareable: File | null;
  /** Name of a finished video, shown with `warning` after an export that left something out. */
  saved: string | null;
  /** Set when a finished export left something out, such as audio the browser could not encode. */
  warning: string | null;
}

export function formatAvailable(format: ExportFormat): boolean {
  switch (format) {
    case 'mp4': return mp4Supported();
    case 'webm': return recorderMimeType() !== null;
    case 'gif': return true;
    case 'webp': return webpEncodeSupported();
    case 'zip': return true;
    case 'folder': return folderExportSupported();
  }
}

export const exporter = createStore<ExportState>({
  open: false,
  running: false,
  done: 0,
  total: 0,
  error: null,
  format: mp4Supported() ? 'mp4' : 'webm',
  size: 'original',
  expandHolds: true,
  cropFrames: false,
  shareable: null,
  saved: null,
  warning: null,
});

let controller: AbortController | null = null;

export function openExport(format?: ExportFormat): void {
  stopPlayback();
  exporter.set({ open: true, error: null, done: 0, total: 0, shareable: null, saved: null, warning: null, ...(format ? { format } : {}) });
}

export function closeExport(): void {
  if (exporter.get().running) return;
  exporter.set({ open: false, shareable: null, saved: null, warning: null });
}

export function cancelExport(): void {
  controller?.abort();
}

export async function runExport(): Promise<void> {
  const project = studio.get().project;
  if (!project || exporter.get().running || project.frames.length === 0 || !project.width || !project.height) return;
  const { format, size: preset, expandHolds, cropFrames } = exporter.get();
  const quality = settings.get().quality;

  let folder: FileSystemDirectoryHandle | null = null;
  if (format === 'folder') {
    try {
      folder = await pickFolder();
    } catch (err) {
      exporter.set({ error: err instanceof Error ? err.message : 'Could not open that folder.' });
      return;
    }
    if (!folder) return;
  }

  controller = new AbortController();
  const { signal } = controller;
  exporter.set({ running: true, done: 0, total: 0, error: null, warning: null, saved: null });
  const onProgress = (done: number, total: number) => exporter.set({ done, total });
  try {
    if (folder) {
      await exportFolder(folder, exportFilename(project.name), project, expandHolds, cropFrames, quality, onProgress, signal);
    } else if (format === 'zip') {
      const blob = await exportZip(project, expandHolds, cropFrames, quality, onProgress, signal);
      download(blob, exportFilename(project.name, 'zip'));
    } else if (format === 'gif' || format === 'webp') {
      const size = exportSize(project.width, project.height, preset, project.aspect, project.cropX, project.cropY);
      const crop = exportCrop(project.width, project.height, project.aspect, project.cropX, project.cropY);
      const opts = {
        seq: expandSlots(project.frames), fps: project.fps, size, crop, watermark: settings.get().watermark, chroma: chromaKey(), onProgress, signal,
      };
      const blob = format === 'gif' ? await exportGif(opts) : await exportWebp(opts);
      const file = toFile(blob, exportFilename(project.name, format));
      download(file, file.name);
      if (canShareFile(file)) {
        exporter.set({ shareable: file, saved: file.name });
        return;
      }
    } else {
      const size = exportSize(project.width, project.height, preset, project.aspect, project.cropX, project.cropY);
      const crop = exportCrop(project.width, project.height, project.aspect, project.cropX, project.cropY);
      let warning: string | null = null;
      // Only MP4 carries the audio bed so far; the dialog says so for WebM before the export starts.
      const bed = format === 'mp4' && project.audioId ? await getAudio(project.audioId) : undefined;
      const audio = bed
        ? { blob: bed.blob, offsetMs: project.audioOffsetMs, volume: project.audioVolume, loop: project.audioLoop }
        : undefined;
      const opts = {
        seq: expandSlots(project.frames), fps: project.fps, size, crop, watermark: settings.get().watermark, chroma: chromaKey(), audio,
        onWarning: (message: string) => { warning = message; },
        onProgress, signal,
      };
      const blob = format === 'mp4' ? await exportMp4(opts) : await exportWebm(opts);
      const file = toFile(blob, exportFilename(project.name, blob.type === 'video/mp4' ? 'mp4' : 'webm'));
      download(file, file.name);
      // Sharing needs a fresh click, so keep the dialog open with a Share button when it is possible.
      // A warning also keeps the dialog open so it gets read.
      if (canShareFile(file) || warning) {
        exporter.set({ shareable: canShareFile(file) ? file : null, saved: file.name, warning });
        return;
      }
    }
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

export function audioNote(format: ExportFormat, hasAudio: boolean): string | null {
  if (!hasAudio) return null;
  if (format === 'gif' || format === 'webp') return 'Animated images have no sound, so the audio bed is left out.';
  if (format === 'webm') return 'WebM export does not include the audio yet. Use MP4 for sound, or export the zip to keep the audio file.';
  if (format === 'mp4' && !audioEncodeSupported()) return AUDIO_UNSUPPORTED;
  return null;
}

export async function shareExport(): Promise<void> {
  const file = exporter.get().shareable;
  if (!file) return;
  try {
    await shareFile(file, file.name);
  } catch (err) {
    exporter.set({ error: err instanceof Error ? err.message : 'Could not share the video.' });
  }
}

export function downloadExport(): void {
  const file = exporter.get().shareable;
  if (file) download(file, file.name);
}
