import { DEFAULT_ASPECT, isAspectPreset, type AspectPreset } from '../model/aspect';
import { createStore } from './store';

export interface Settings {
  /** Frame rate offered for new films. */
  defaultFps: number;
  /** Aspect mask offered for new films. */
  defaultAspect: AspectPreset;
  /** JPEG quality for captured and imported frames, 0.5–1. */
  quality: number;
  shutterSound: boolean;
  /** Draw the Clayframe mark top-right on playback and video exports. */
  watermark: boolean;
  /** Hide advanced tools so the shoot loop stays obvious (great for kids). */
  simpleStudio: boolean;
}

const KEY = 'clayframe.settings';

export const QUALITY_PRESETS = [
  { value: 0.8, label: 'Smaller files' },
  { value: 0.92, label: 'Balanced' },
  { value: 0.98, label: 'Best quality' },
];

const defaults: Settings = {
  defaultFps: 12,
  defaultAspect: DEFAULT_ASPECT,
  quality: 0.92,
  shutterSound: false,
  watermark: true,
  simpleStudio: true,
};

export const settings = createStore<Settings>({ ...defaults, ...load() });

settings.subscribe((s) => localStorage.setItem(KEY, JSON.stringify(s)));

function load(): Partial<Settings> {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Settings>;
    return {
      ...raw,
      watermark: typeof raw.watermark === 'boolean' ? raw.watermark : true,
      simpleStudio: typeof raw.simpleStudio === 'boolean' ? raw.simpleStudio : true,
      defaultAspect: isAspectPreset(raw.defaultAspect) ? raw.defaultAspect : DEFAULT_ASPECT,
    };
  } catch {
    return {};
  }
}

let audio: AudioContext | null = null;

/** A short, soft click. Silent until the first user gesture has unlocked audio. */
export function playShutter(): void {
  if (!settings.get().shutterSound) return;
  try {
    audio ??= new AudioContext();
    const t = audio.currentTime;
    const length = Math.floor(audio.sampleRate * 0.04);
    const buffer = audio.createBuffer(1, length, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3;
    const src = audio.createBufferSource();
    const gain = audio.createGain();
    gain.gain.setValueAtTime(0.35, t);
    src.buffer = buffer;
    src.connect(gain).connect(audio.destination);
    src.start(t);
  } catch {
    // No audio output; the flash still shows the capture.
  }
}
