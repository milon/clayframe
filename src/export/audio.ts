import { ExportCancelled } from './download';

export interface AudioExportInput {
  blob: Blob;
  /** Position in the clip, in ms, that sounds at frame 0 of the film. Negative delays the clip. */
  offsetMs: number;
  volume: number;
  /** Repeat the clip to fill the film when it is shorter. */
  loop?: boolean;
}

export interface EncodedAudio {
  sampleRate: number;
  numberOfChannels: number;
  chunks: { chunk: EncodedAudioChunk; meta?: EncodedAudioChunkMetadata }[];
}

export const AUDIO_SAMPLE_RATE = 48_000;
const CHANNELS = 2;
const AAC = 'mp4a.40.2';
const BLOCK_FRAMES = 4096;

export const AUDIO_UNSUPPORTED = 'This browser cannot encode AAC audio, so the MP4 has no sound. Export the zip to keep the audio file, or try Chrome or Edge.';
export const AUDIO_UNREADABLE = 'The audio file could not be decoded or encoded, so the MP4 has no sound.';

export function audioEncodeSupported(): boolean {
  return typeof AudioEncoder !== 'undefined' && typeof AudioData !== 'undefined' && typeof OfflineAudioContext !== 'undefined';
}

export async function pickAudioConfig(): Promise<AudioEncoderConfig | null> {
  if (!audioEncodeSupported()) return null;
  const config: AudioEncoderConfig = { codec: AAC, sampleRate: AUDIO_SAMPLE_RATE, numberOfChannels: CHANNELS, bitrate: 128_000 };
  try {
    return (await AudioEncoder.isConfigSupported(config)).supported ? config : null;
  } catch {
    return null;
  }
}

/** Decode the clip and lay it onto a silent bed exactly `seconds` long, with volume and offset applied. */
export async function renderMix(input: AudioExportInput, seconds: number): Promise<AudioBuffer> {
  const length = Math.max(1, Math.ceil(seconds * AUDIO_SAMPLE_RATE));
  const ctx = new OfflineAudioContext(CHANNELS, length, AUDIO_SAMPLE_RATE);
  const clip = await ctx.decodeAudioData(await input.blob.arrayBuffer());
  const source = ctx.createBufferSource();
  source.buffer = clip;
  source.loop = input.loop === true;
  const gain = ctx.createGain();
  gain.gain.value = input.volume;
  source.connect(gain).connect(ctx.destination);
  // A positive offset skips into the clip; a negative one leaves silence first.
  // With loop, the first pass starts at the offset, then wraps from the start of the file.
  if (input.offsetMs >= 0) source.start(0, input.offsetMs / 1000);
  else source.start(-input.offsetMs / 1000);
  if (input.loop) source.stop(seconds);
  return ctx.startRendering();
}

/**
 * Decode, mix and AAC-encode the clip up front (it is small next to the video), so a failure costs
 * nothing: it resolves a warning for the export dialog instead, and the video goes out without sound.
 */
export async function prepareAudio(
  input: AudioExportInput, seconds: number, signal?: AbortSignal,
): Promise<{ audio: EncodedAudio } | { warning: string }> {
  const config = await pickAudioConfig();
  if (!config) return { warning: AUDIO_UNSUPPORTED };
  try {
    const buffer = await renderMix(input, seconds);
    const chunks: EncodedAudio['chunks'] = [];
    await encodeBuffer(buffer, config, (chunk, meta) => chunks.push({ chunk, meta }), signal);
    return { audio: { sampleRate: buffer.sampleRate, numberOfChannels: buffer.numberOfChannels, chunks } };
  } catch (err) {
    if (err instanceof ExportCancelled) throw err;
    return { warning: AUDIO_UNREADABLE };
  }
}

async function encodeBuffer(
  buffer: AudioBuffer,
  config: AudioEncoderConfig,
  onChunk: (chunk: EncodedAudioChunk, meta?: EncodedAudioChunkMetadata) => void,
  signal?: AbortSignal,
): Promise<void> {
  let failure: Error | null = null;
  const encoder = new AudioEncoder({
    output: onChunk,
    error: (e) => { failure = e instanceof Error ? e : new Error(String(e)); },
  });
  encoder.configure(config);
  try {
    const channels = Array.from({ length: buffer.numberOfChannels }, (_, c) => buffer.getChannelData(c));
    for (let at = 0; at < buffer.length; at += BLOCK_FRAMES) {
      if (signal?.aborted) throw new ExportCancelled();
      if (failure) throw failure;
      const frames = Math.min(BLOCK_FRAMES, buffer.length - at);
      const planar = new Float32Array(frames * channels.length);
      channels.forEach((data, c) => planar.set(data.subarray(at, at + frames), c * frames));
      const data = new AudioData({
        format: 'f32-planar',
        sampleRate: buffer.sampleRate,
        numberOfFrames: frames,
        numberOfChannels: channels.length,
        timestamp: Math.round((at / buffer.sampleRate) * 1_000_000),
        data: planar,
      });
      encoder.encode(data);
      data.close();
      while (encoder.encodeQueueSize > 16) await new Promise((r) => setTimeout(r, 4));
    }
    await encoder.flush();
    if (failure) throw failure;
  } finally {
    if (encoder.state !== 'closed') encoder.close();
  }
}
