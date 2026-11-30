export interface LoadedAudio {
  el: HTMLAudioElement;
  url: string;
  /** Clip length in seconds; Infinity or NaN streams are reported as null. */
  duration: number | null;
}

/** Load a blob into an audio element. Resolves null when the browser cannot decode it. */
export function loadAudio(blob: Blob, timeoutMs = 5000): Promise<LoadedAudio | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const el = new Audio();
    el.preload = 'auto';
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      el.onloadedmetadata = null;
      el.onerror = null;
      if (!ok) {
        URL.revokeObjectURL(url);
        resolve(null);
        return;
      }
      resolve({ el, url, duration: Number.isFinite(el.duration) ? el.duration : null });
    };
    const timer = setTimeout(() => finish(false), timeoutMs);
    el.onloadedmetadata = () => finish(true);
    el.onerror = () => finish(false);
    el.src = url;
  });
}

export function disposeAudio(a: LoadedAudio): void {
  a.el.pause();
  a.el.removeAttribute('src');
  a.el.load();
  URL.revokeObjectURL(a.url);
}

/** Clip length in seconds, or null when the blob is not audio this browser can play. */
export async function probeAudio(blob: Blob): Promise<{ duration: number | null } | null> {
  const loaded = await loadAudio(blob);
  if (!loaded) return null;
  const { duration } = loaded;
  disposeAudio(loaded);
  return { duration };
}

/**
 * Plays a loaded clip alongside the film. `start` takes the position in the clip that should
 * sound right now; a negative position waits that long first. When `loop` is on, a short clip
 * repeats for the whole film. Playback failures (autoplay policy, a decode error mid-clip)
 * leave the film silent rather than breaking it.
 */
export class AudioBed {
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private readonly clip: LoadedAudio,
    volume: number,
    private readonly loop = false,
  ) {
    clip.el.volume = Math.max(0, Math.min(1, volume));
    clip.el.loop = loop;
  }

  start(positionMs: number): void {
    const { el } = this.clip;
    clearTimeout(this.timer);
    el.pause();
    if (positionMs < 0) {
      this.timer = setTimeout(() => this.start(0), -positionMs);
      return;
    }
    let seconds = positionMs / 1000;
    if (this.clip.duration !== null && seconds >= this.clip.duration) {
      if (!this.loop) return; // clip already over
      seconds %= this.clip.duration;
    }
    try {
      el.currentTime = seconds;
    } catch {
      return;
    }
    void el.play().catch(() => undefined);
  }

  stop(): void {
    clearTimeout(this.timer);
    this.clip.el.pause();
  }

  dispose(): void {
    this.stop();
    disposeAudio(this.clip);
  }
}
