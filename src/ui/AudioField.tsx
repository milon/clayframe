import { useEffect, useRef, useState } from 'preact/hooks';
import { clampAudioStartMs, formatClock } from '../model/audio';
import { durationSeconds } from '../model/timeline';
import { addAudioFile, audioDuration } from '../state/audio';
import { playback } from '../state/playback';
import { useStore } from '../state/store';
import { removeAudio, studio, updateProject } from '../state/studio';
import { MusicIcon, ReplaceIcon, TrashIcon } from './icons';

/** The film's audio bed: pick a file, scrub where the film starts in it, set volume, remove it. */
export function AudioField({ bare = false }: { bare?: boolean }) {
  const audioId = useStore(studio, (s) => s.project!.audioId);
  const name = useStore(studio, (s) => s.project!.audioName);
  const offsetMs = useStore(studio, (s) => s.project!.audioOffsetMs);
  const volume = useStore(studio, (s) => s.project!.audioVolume);
  const loop = useStore(studio, (s) => s.project!.audioLoop);
  const frames = useStore(studio, (s) => s.project!.frames);
  const fps = useStore(studio, (s) => s.project!.fps);
  const playing = useStore(playback, (s) => s.playing);
  const [duration, setDuration] = useState<number | null>(null);
  const [level, setLevel] = useState(volume);
  const [startMs, setStartMs] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => setLevel(volume), [volume]);

  useEffect(() => {
    let live = true;
    setDuration(null);
    if (audioId) void audioDuration(audioId).then((d) => live && setDuration(d));
    return () => { live = false; };
  }, [audioId]);

  useEffect(() => {
    if (duration === null) return;
    setStartMs(clampAudioStartMs(offsetMs, duration));
  }, [offsetMs, duration]);

  const pick = async (el: HTMLInputElement) => {
    const file = el.files?.[0];
    el.value = '';
    if (!file) return;
    setBusy(true);
    setError(null);
    setError(await addAudioFile(file));
    setBusy(false);
  };

  const filmSec = durationSeconds(frames, fps);
  const locked = busy || playing;

  return (
    <div class={`audio-field${bare ? '' : ' field'}`}>
      {!bare && <span>Audio</span>}
      {audioId ? (
        <>
          <p class="audio-name" title={name ?? undefined}>
            {name ?? 'Audio track'}
            {duration !== null && <span class="muted"> · {formatClock(duration)}</span>}
          </p>
          {duration !== null && duration > 0 && (
            <AudioStartScrub
              startMs={startMs}
              durationSec={duration}
              filmSec={filmSec}
              loop={loop}
              disabled={locked}
              onScrub={setStartMs}
              onCommit={(ms) => void updateProject({ audioOffsetMs: ms })}
            />
          )}
          <label class="check">
            <input
              type="checkbox"
              checked={loop}
              disabled={locked}
              onChange={() => void updateProject({ audioLoop: !loop })}
            />
            Loop track
          </label>
          <label class="audio-volume">
            <span class="muted">Volume {Math.round(level * 100)}%</span>
            <input
              type="range" min={0} max={1} step={0.05} value={level} aria-label="Audio volume"
              onInput={(e) => setLevel(Number((e.currentTarget as HTMLInputElement).value))}
              onChange={(e) => void updateProject({ audioVolume: Number((e.currentTarget as HTMLInputElement).value) })}
            />
          </label>
          <div class="row">
            <button type="button" disabled={locked} onClick={() => input.current?.click()}>
              <ReplaceIcon />
              Replace…
            </button>
            <button type="button" disabled={locked} onClick={() => void removeAudio()}>
              <TrashIcon />
              Remove
            </button>
          </div>
        </>
      ) : (
        <div class="row">
          <button type="button" disabled={locked} onClick={() => input.current?.click()}>
            <MusicIcon />
            {busy ? 'Adding…' : 'Add audio…'}
          </button>
        </div>
      )}
      {error && <p class="notice error">{error}</p>}
      <input
        ref={input} type="file" hidden accept="audio/*,.mp3,.wav,.ogg,.m4a"
        onChange={(e) => void pick(e.currentTarget as HTMLInputElement)}
      />
    </div>
  );
}

interface ScrubProps {
  startMs: number;
  durationSec: number;
  filmSec: number;
  loop: boolean;
  disabled: boolean;
  onScrub: (ms: number) => void;
  onCommit: (ms: number) => void;
}

function AudioStartScrub({ startMs, durationSec, filmSec, loop, disabled, onScrub, onCommit }: ScrubProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const liveMs = useRef(startMs);
  const drag = useRef<{ pointerId: number } | null>(null);
  const durationMs = durationSec * 1000;
  const maxStart = clampAudioStartMs(Number.POSITIVE_INFINITY, durationSec);
  const startPct = durationMs > 0 ? (startMs / durationMs) * 100 : 0;
  // Without loop, the film only hears through the end of the file; with loop it wraps.
  const windowPct = durationMs > 0 && filmSec > 0
    ? (loop ? 100 - startPct : Math.min(100 - startPct, (filmSec * 1000 / durationMs) * 100))
    : 0;

  liveMs.current = startMs;

  const msAtClientX = (clientX: number): number => {
    const el = trackRef.current;
    if (!el) return liveMs.current;
    const r = el.getBoundingClientRect();
    if (r.width <= 0) return liveMs.current;
    const t = Math.max(0, Math.min(1, (clientX - r.left) / r.width));
    return clampAudioStartMs(t * durationMs, durationSec);
  };

  const endDrag = (e: PointerEvent) => {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    drag.current = null;
    try { (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId); } catch { /* already released */ }
    const ms = msAtClientX(e.clientX);
    liveMs.current = ms;
    onScrub(ms);
    onCommit(ms);
  };

  return (
    <div class="audio-start">
      <span class="muted">Start {formatClock(startMs / 1000)}</span>
      <div
        ref={trackRef}
        class={`audio-scrub${disabled ? ' disabled' : ''}`}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label="Soundtrack start"
        aria-valuemin={0}
        aria-valuemax={maxStart}
        aria-valuenow={startMs}
        aria-valuetext={formatClock(startMs / 1000)}
        aria-disabled={disabled}
        onPointerDown={(e) => {
          if (disabled || e.button !== 0) return;
          e.preventDefault();
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          drag.current = { pointerId: e.pointerId };
          onScrub(msAtClientX(e.clientX));
        }}
        onPointerMove={(e) => {
          if (!drag.current || drag.current.pointerId !== e.pointerId) return;
          onScrub(msAtClientX(e.clientX));
        }}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={(e) => {
          if (disabled) return;
          const step = e.shiftKey ? 1000 : 100;
          let next: number | null = null;
          if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = startMs - step;
          else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = startMs + step;
          else if (e.key === 'Home') next = 0;
          else if (e.key === 'End') next = maxStart;
          if (next === null) return;
          e.preventDefault();
          const ms = clampAudioStartMs(next, durationSec);
          onScrub(ms);
          onCommit(ms);
        }}
      >
        <div class="audio-scrub-rail" />
        {windowPct > 0 && (
          <div
            class="audio-scrub-window"
            style={{ left: `${startPct}%`, width: `${windowPct}%` }}
          />
        )}
        <div class="audio-scrub-handle" style={{ left: `${startPct}%` }} />
      </div>
    </div>
  );
}
