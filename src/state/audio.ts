import { audioMimeFor } from '../model/audio';
import { probeAudio } from '../playback/audio';
import { getAudio } from '../storage/db';
import { attachAudio } from './studio';

/** Clip lengths by audio id, so the panel does not decode the blob on every render. */
const durations = new Map<string, number | null>();

/** Check that the browser can play `file`, then store it as the film's audio. Resolves an error message or null. */
export async function addAudioFile(file: File): Promise<string | null> {
  const mime = file.type.startsWith('audio/') ? file.type : audioMimeFor(file.name) || file.type;
  const probed = await probeAudio(file);
  if (!probed) return 'This browser cannot play that file. Try MP3, WAV, OGG or M4A.';
  try {
    await attachAudio(file, file.name, mime);
  } catch (err) {
    return err instanceof DOMException && err.name === 'QuotaExceededError'
      ? 'Storage is full, so the audio was not saved.'
      : err instanceof Error ? err.message : 'The audio could not be saved.';
  }
  return null;
}

/** Length in seconds of a stored clip, or null when unknown. */
export async function audioDuration(audioId: string): Promise<number | null> {
  if (durations.has(audioId)) return durations.get(audioId) ?? null;
  const rec = await getAudio(audioId);
  const probed = rec ? await probeAudio(rec.blob) : null;
  const d = probed?.duration ?? null;
  durations.set(audioId, d);
  return d;
}
