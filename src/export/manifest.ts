import type { AspectPreset } from '../model/aspect';
import { cropRect, type CropRect } from '../model/aspect';
import { audioZipPath } from '../model/audio';
import { normalizeFilter, type FrameFilter } from '../model/filter';
import { expandSlots } from '../model/timeline';
import type { Project } from '../model/types';

export interface ManifestFrame {
  file: string;
  hold: number;
  /** Look applied at preview/export; omitted means none. Stored JPEGs stay unfiltered. */
  filter?: FrameFilter;
}

export interface Manifest {
  app: 'clayframe';
  version: 1;
  name: string;
  fps: number;
  aspect: AspectPreset;
  /** Horizontal crop position 0…1; omitted in older zips means center. */
  cropX?: number;
  /** Vertical crop position 0…1; omitted in older zips means center. */
  cropY?: number;
  width: number | null;
  height: number | null;
  notes: string;
  tags: string[];
  holdsExpanded: boolean;
  /** Frames were written cropped to the aspect; width/height are the cropped size. */
  framesCropped: boolean;
  frames: ManifestFrame[];
  /** The film's audio bed, written under `audio/`; null or absent when it has none. */
  audio?: { file: string; offsetMs: number; volume: number; loop?: boolean } | null;
}

export interface ZipPlan {
  manifest: Manifest;
  /** Zip path for each stored frame id, in the order to write them. */
  files: { id: string; path: string }[];
  /** The stored audio clip and where it goes in the archive, or null when the film has none. */
  audio: { id: string; path: string } | null;
}

/**
 * Lay out an image-sequence archive. With holds expanded there is one file per
 * output frame, ready for any editor. Otherwise each shot is stored once and
 * the manifest carries order and holds, which is what import reads back.
 */
/** The aspect crop to apply to stored frames, or null when it would change nothing. */
export function framesCrop(p: Project): CropRect | null {
  if (!p.width || !p.height) return null;
  const crop = cropRect(p.width, p.height, p.aspect, p.cropX, p.cropY);
  return crop.width === p.width && crop.height === p.height ? null : crop;
}

function manifestFrame(file: string, hold: number, filter?: FrameFilter): ManifestFrame {
  const look = normalizeFilter(filter);
  return look === 'none' ? { file, hold } : { file, hold, filter: look };
}

export function planZip(p: Project, expandHolds: boolean, cropped = false, audioMime = ''): ZipPlan {
  const audioPath = p.audioId ? audioZipPath(p.audioName, audioMime) : null;
  const crop = cropped ? framesCrop(p) : null;
  const digits = Math.max(4, String(expandHolds ? expandSlots(p.frames).length : p.frames.length).length);
  const name = (n: number) => `frames/frame_${String(n).padStart(digits, '0')}.jpg`;

  const files: ZipPlan['files'] = [];
  const pathFor = new Map<string, string>();
  const frames: Manifest['frames'] = [];

  if (expandHolds) {
    expandSlots(p.frames).forEach((slot, i) => {
      const path = name(i + 1);
      files.push({ id: slot.id, path });
      frames.push(manifestFrame(path, 1, slot.filter));
    });
  } else {
    p.frames.forEach((f) => {
      let path = pathFor.get(f.id);
      if (!path) {
        path = name(files.length + 1);
        pathFor.set(f.id, path);
        files.push({ id: f.id, path });
      }
      frames.push(manifestFrame(path, f.hold, f.filter));
    });
  }

  return {
    manifest: {
      app: 'clayframe',
      version: 1,
      name: p.name,
      fps: p.fps,
      aspect: p.aspect,
      cropX: p.cropX,
      cropY: p.cropY,
      width: crop ? crop.width : p.width,
      height: crop ? crop.height : p.height,
      notes: p.notes,
      tags: p.tags,
      holdsExpanded: expandHolds,
      framesCropped: crop !== null,
      frames,
      audio: audioPath
        ? { file: audioPath, offsetMs: p.audioOffsetMs, volume: p.audioVolume, loop: p.audioLoop }
        : null,
    },
    files,
    audio: p.audioId && audioPath ? { id: p.audioId, path: audioPath } : null,
  };
}
