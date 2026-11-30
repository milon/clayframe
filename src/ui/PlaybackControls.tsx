import { playback, startPlayback, stopPlayback, toggleLoop } from '../state/playback';
import { useStore } from '../state/store';
import { studio } from '../state/studio';
import { LastIcon, LoopIcon, PlayIcon, StopIcon } from './icons';

export function PlaybackControls() {
  const { playing, loop, lastN } = useStore(playback, (s) => s);
  const empty = useStore(studio, (s) => (s.project?.frames.length ?? 0) === 0);

  return (
    <div class="row playback">
      <button class={playing ? 'active' : ''} disabled={empty} onClick={() => (playing ? stopPlayback() : startPlayback('all'))} title="Play film (P)">
        {playing ? <StopIcon /> : <PlayIcon />}
        {playing ? 'Stop' : 'Play'}
      </button>
      <span class="split">
        <button disabled={empty || playing} onClick={() => startPlayback('last')} title="Play the frames before the insertion point (L)">
          <LastIcon />
          Last
        </button>
        <select
          class="inline-select"
          value={lastN}
          onChange={(e) => playback.set({ lastN: Number((e.currentTarget as HTMLSelectElement).value) })}
          aria-label="Frames to play with Last"
        >
          {[6, 12, 24, 48].map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </span>
      <button class={loop ? 'active' : ''} onClick={toggleLoop} aria-pressed={loop} title="Loop (Shift+L)">
        <LoopIcon />
        Loop
      </button>
    </div>
  );
}
