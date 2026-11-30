import type { AspectPreset } from '../model/aspect';
import { cropRect, type CropRect } from '../model/aspect';
import { audioZipPath } from '../model/audio';
import { expand } from '../model/timeline';
import type { Project } from '../model/types';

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
  frames: { file: string; hold: number }[];
  /** The film's audio bed, written under `audio/`; null or absent when it has none. */
  audio?: { file: string; offsetMs: number; volume: number } | null;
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

export function planZip(p: Project, expandHolds: boolean, cropped = false, audioMime = ''): ZipPlan {
  const audioPath = p.audioId ? audioZipPath(p.audioName, audioMime) : null;
  const crop = cropped ? framesCrop(p) : null;
  const ids = expandHolds ? expand(p.frames) : p.frames.map((f) => f.id);
  const digits = Math.max(4, String(ids.length).length);
  const name = (n: number) => `frames/frame_${String(n).padStart(digits, '0')}.jpg`;

  const files: ZipPlan['files'] = [];
  const pathFor = new Map<string, string>();
  const frames: Manifest['frames'] = [];

  ids.forEach((id, i) => {
    if (expandHolds) {
      const path = name(i + 1);
      files.push({ id, path });
      frames.push({ file: path, hold: 1 });
      return;
    }
    let path = pathFor.get(id);
    if (!path) {
      path = name(files.length + 1);
      pathFor.set(id, path);
      files.push({ id, path });
    }
    frames.push({ file: path, hold: p.frames[i].hold });
  });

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
      audio: audioPath ? { file: audioPath, offsetMs: p.audioOffsetMs, volume: p.audioVolume } : null,
    },
    files,
    audio: p.audioId && audioPath ? { id: p.audioId, path: audioPath } : null,
  };
}
