import { strFromU8, unzip } from 'fflate';
import type { Manifest, ManifestFrame } from '../export/manifest';
import { audioMimeFor, normalizeOffsetMs, normalizeVolume } from '../model/audio';
import { normalizeAspect, normalizeCropAnchor } from '../model/aspect';
import { normalizeFilter, type FrameFilter } from '../model/filter';
import { normalizeTags } from '../model/tags';
import { MAX_HOLD } from '../model/timeline';

export function isZip(file: File): boolean {
  return file.type === 'application/zip' || file.type === 'application/x-zip-compressed' || /\.zip$/i.test(file.name);
}

export interface ZipContents {
  manifest: Manifest | null;
  /** Every file in the archive except the manifest, with its path so folder-style sorting works. */
  files: File[];
  /** Files by their path relative to the manifest, as its frame entries name them. */
  byPath: Map<string, File>;
}

export async function readZip(zip: File): Promise<ZipContents> {
  const bytes = new Uint8Array(await zip.arrayBuffer());
  const entries = await new Promise<Record<string, Uint8Array>>((resolve, reject) =>
    unzip(bytes, { filter: (f) => !f.name.endsWith('/') && !f.name.startsWith('__MACOSX/') }, (err, out) =>
      err ? reject(new Error('That zip could not be read.')) : resolve(out)));

  const root = zip.name.replace(/\.zip$/i, '');
  // Shallowest project.json wins; its folder is what manifest paths are relative to.
  const manifestPath = Object.keys(entries)
    .filter((p) => p === 'project.json' || p.endsWith('/project.json'))
    .sort((a, b) => a.split('/').length - b.split('/').length)[0];
  const manifest = manifestPath ? parseManifest(strFromU8(entries[manifestPath])) : null;
  const base = manifestPath ? manifestPath.slice(0, -'project.json'.length) : '';

  const files: File[] = [];
  const byPath = new Map<string, File>();
  for (const [path, data] of Object.entries(entries)) {
    if (path === manifestPath) continue;
    const file = new File([data as Uint8Array<ArrayBuffer>], path.split('/').pop()!, { type: mimeFor(path) });
    Object.defineProperty(file, 'webkitRelativePath', { value: `${root}/${path}` });
    files.push(file);
    if (path.startsWith(base)) byPath.set(path.slice(base.length), file);
  }
  return { manifest, files, byPath };
}

/** A Clayframe manifest, or null when the JSON is something else. */
export function parseManifest(json: string): Manifest | null {
  let m: unknown;
  try {
    m = JSON.parse(json);
  } catch {
    return null;
  }
  if (!m || typeof m !== 'object') return null;
  const o = m as Record<string, unknown>;
  if (o.app !== 'clayframe' || o.version !== 1 || !Array.isArray(o.frames)) return null;
  const frames = o.frames.flatMap((f) => {
    const row = f as { file?: unknown; hold?: unknown; filter?: unknown };
    const file = row?.file;
    const hold = Number(row?.hold);
    if (typeof file !== 'string') return [];
    const entry: ManifestFrame = {
      file,
      hold: Number.isFinite(hold) ? Math.max(1, Math.min(MAX_HOLD, Math.round(hold))) : 1,
    };
    const filter = normalizeFilter(row.filter);
    if (filter !== 'none') entry.filter = filter;
    return [entry];
  });
  const fps = Number(o.fps);
  const dim = (v: unknown) => (typeof v === 'number' && v > 0 ? Math.round(v) : null);
  return {
    app: 'clayframe',
    version: 1,
    name: typeof o.name === 'string' && o.name.trim() ? o.name.trim() : 'Imported film',
    fps: Number.isFinite(fps) && fps > 0 && fps <= 60 ? fps : 12,
    aspect: normalizeAspect(o.aspect),
    cropX: normalizeCropAnchor(o.cropX),
    cropY: normalizeCropAnchor(o.cropY),
    width: dim(o.width),
    height: dim(o.height),
    notes: typeof o.notes === 'string' ? o.notes : '',
    tags: normalizeTags(o.tags),
    holdsExpanded: o.holdsExpanded === true,
    framesCropped: o.framesCropped === true,
    frames,
    audio: parseAudio(o.audio),
  };
}

function parseAudio(a: unknown): Manifest['audio'] {
  if (!a || typeof a !== 'object') return null;
  const o = a as Record<string, unknown>;
  if (typeof o.file !== 'string' || !o.file) return null;
  return {
    file: o.file,
    offsetMs: normalizeOffsetMs(o.offsetMs),
    volume: normalizeVolume(o.volume),
    loop: o.loop === true,
  };
}

/**
 * The files to store, each once in order of first use, and the timeline as
 * indexes into that list. Frames whose file is missing are dropped.
 */
export type ImportTimelineEntry = { file: number; hold: number; filter?: FrameFilter };

export function planImport(manifest: Manifest, available: Set<string>): { files: string[]; timeline: ImportTimelineEntry[] } {
  const files: string[] = [];
  const index = new Map<string, number>();
  const timeline: ImportTimelineEntry[] = [];
  for (const f of manifest.frames) {
    if (!available.has(f.file)) continue;
    let i = index.get(f.file);
    if (i === undefined) {
      i = files.push(f.file) - 1;
      index.set(f.file, i);
    }
    const filter = normalizeFilter(f.filter);
    timeline.push(filter === 'none' ? { file: i, hold: f.hold } : { file: i, hold: f.hold, filter });
  }
  return { files, timeline };
}

function mimeFor(path: string): string {
  const ext = path.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'jpg': case 'jpeg': return 'image/jpeg';
    case 'png': return 'image/png';
    case 'webp': return 'image/webp';
    case 'gif': return 'image/gif';
    case 'avif': return 'image/avif';
    case 'bmp': return 'image/bmp';
    default: return audioMimeFor(path);
  }
}
