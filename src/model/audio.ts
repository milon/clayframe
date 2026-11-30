import type { FrameRef, Project } from './types';

export type AudioFields = Pick<Project, 'audioId' | 'audioName' | 'audioOffsetMs' | 'audioVolume' | 'audioLoop'>;

export const NO_AUDIO: AudioFields = {
  audioId: null, audioName: null, audioOffsetMs: 0, audioVolume: 1, audioLoop: false,
};

/** Largest start offset, either way, that is kept (one hour). */
export const MAX_AUDIO_OFFSET_MS = 3_600_000;

export function normalizeVolume(v: unknown): number {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 1;
}

export function normalizeOffsetMs(v: unknown): number {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? Math.max(-MAX_AUDIO_OFFSET_MS, Math.min(MAX_AUDIO_OFFSET_MS, Math.round(n))) : 0;
}

/**
 * Start point inside a clip for the Film-panel scrubber: always in-file (0…duration−1 ms).
 * Negative project offsets display as 0 until the user picks a new start.
 */
export function clampAudioStartMs(offsetMs: number, durationSec: number): number {
  const durationMs = Number.isFinite(durationSec) && durationSec > 0 ? durationSec * 1000 : 0;
  const max = Math.max(0, Math.min(MAX_AUDIO_OFFSET_MS, Math.floor(durationMs) - 1));
  const n = Number.isFinite(offsetMs) ? Math.round(offsetMs) : 0;
  return Math.max(0, Math.min(max, n));
}

/** Audio fields for a film saved before they existed, or with bad values. */
export function withAudioDefaults<T extends object>(src: T): T & AudioFields {
  const p = src as T & Partial<AudioFields>;
  const audioId = typeof p.audioId === 'string' && p.audioId ? p.audioId : null;
  return {
    ...src,
    audioId,
    audioName: audioId && typeof p.audioName === 'string' && p.audioName ? p.audioName : null,
    audioOffsetMs: normalizeOffsetMs(p.audioOffsetMs),
    audioVolume: normalizeVolume(p.audioVolume),
    audioLoop: p.audioLoop === true,
  };
}

/**
 * Where in the clip audio should be when the film is at timeline index `fromFrame`
 * (holds counted). Negative means the clip has not started yet: it starts after that long.
 */
export function audioPositionMs(frames: FrameRef[], fromFrame: number, fps: number, offsetMs: number): number {
  let held = 0;
  for (let i = 0; i < Math.min(fromFrame, frames.length); i++) held += frames[i].hold;
  return offsetMs + (held / fps) * 1000;
}

/** MIME type for the audio containers the app accepts, from the file extension. */
export function audioMimeFor(name: string): string {
  switch (name.split('.').pop()?.toLowerCase()) {
    case 'mp3': return 'audio/mpeg';
    case 'wav': case 'wave': return 'audio/wav';
    case 'ogg': case 'oga': return 'audio/ogg';
    case 'm4a': case 'mp4': case 'aac': return 'audio/mp4';
    case 'webm': return 'audio/webm';
    case 'flac': return 'audio/flac';
    default: return '';
  }
}

function extensionFor(mime: string): string {
  switch (mime.toLowerCase().split(';')[0]) {
    case 'audio/mpeg': case 'audio/mp3': return 'mp3';
    case 'audio/wav': case 'audio/x-wav': case 'audio/wave': return 'wav';
    case 'audio/ogg': return 'ogg';
    case 'audio/mp4': case 'audio/x-m4a': case 'audio/aac': return 'm4a';
    case 'audio/webm': return 'webm';
    case 'audio/flac': return 'flac';
    default: return 'audio';
  }
}

/** Path inside a zip or folder export: `audio/<safe name>`, always with an extension. */
export function audioZipPath(name: string | null, mime: string): string {
  const base = (name ?? '').split(/[\\/]/).pop() ?? '';
  const safe = base
    .normalize('NFKD')
    .replace(/[^\w.-]+/g, '_')
    .replace(/^[._]+|_+$/g, '')
    .slice(0, 80);
  const stem = safe.replace(/\.[A-Za-z0-9]{1,5}$/, '') || 'track';
  const ext = /\.([A-Za-z0-9]{1,5})$/.exec(safe)?.[1]?.toLowerCase() ?? extensionFor(mime);
  return `audio/${stem}.${ext}`;
}

/** m:ss for a clip length, or an empty string when unknown. */
export function formatClock(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) return '';
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
