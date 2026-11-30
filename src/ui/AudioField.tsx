import { useEffect, useRef, useState } from 'preact/hooks';
import { formatClock } from '../model/audio';
import { addAudioFile, audioDuration } from '../state/audio';
import { playback } from '../state/playback';
import { useStore } from '../state/store';
import { removeAudio, studio, updateProject } from '../state/studio';

/** The film's audio bed: pick a file, set its volume, remove it. */
export function AudioField({ bare = false }: { bare?: boolean }) {
  const audioId = useStore(studio, (s) => s.project!.audioId);
  const name = useStore(studio, (s) => s.project!.audioName);
  const volume = useStore(studio, (s) => s.project!.audioVolume);
  const playing = useStore(playback, (s) => s.playing);
  const [duration, setDuration] = useState<number | null>(null);
  const [level, setLevel] = useState(volume);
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

  const pick = async (el: HTMLInputElement) => {
    const file = el.files?.[0];
    el.value = '';
    if (!file) return;
    setBusy(true);
    setError(null);
    setError(await addAudioFile(file));
    setBusy(false);
  };

  return (
    <div class={`audio-field${bare ? '' : ' field'}`}>
      {!bare && <span>Audio</span>}
      {audioId ? (
        <>
          <p class="audio-name" title={name ?? undefined}>
            {name ?? 'Audio track'}
            {duration !== null && <span class="muted"> · {formatClock(duration)}</span>}
          </p>
          <label class="audio-volume">
            <span class="muted">Volume {Math.round(level * 100)}%</span>
            <input
              type="range" min={0} max={1} step={0.05} value={level} aria-label="Audio volume"
              onInput={(e) => setLevel(Number((e.currentTarget as HTMLInputElement).value))}
              onChange={(e) => void updateProject({ audioVolume: Number((e.currentTarget as HTMLInputElement).value) })}
            />
          </label>
          <div class="row">
            <button type="button" disabled={busy || playing} onClick={() => input.current?.click()}>Replace…</button>
            <button type="button" disabled={busy || playing} onClick={() => void removeAudio()}>Remove</button>
          </div>
        </>
      ) : (
        <div class="row">
          <button type="button" disabled={busy || playing} onClick={() => input.current?.click()}>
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
