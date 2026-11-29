import { useEffect, useState } from 'preact/hooks';
import { camera } from '../state/camera';
import {
  interval, MAX_INTERVAL, MIN_INTERVAL, setIntervalSeconds, startInterval, stopInterval,
} from '../state/interval';
import { useStore } from '../state/store';

export function IntervalPanel() {
  const s = useStore(interval, (x) => x);
  const live = useStore(camera, (c) => c.status === 'on');

  return (
    <section class="panel">
      <h2>Interval</h2>
      <label class="field">
        <span>Seconds between shots</span>
        <input
          type="number" min={MIN_INTERVAL} max={MAX_INTERVAL} step={1} value={s.seconds}
          onChange={(e) => setIntervalSeconds(Number((e.currentTarget as HTMLInputElement).value))}
        />
      </label>
      <div class="row">
        {s.running ? (
          <button class="active" onClick={stopInterval}>Stop interval</button>
        ) : (
          <button disabled={!live} onClick={startInterval} title="Shoot automatically (I)">Start interval</button>
        )}
        {s.running && <span class="muted">{s.taken} {s.taken === 1 ? 'shot' : 'shots'}</span>}
      </div>
      {!live && <p class="muted">Start the camera to shoot on a timer, for timelapse or hands-free animating.</p>}
    </section>
  );
}

/** Countdown badge for the stage while the interval runs. */
export function IntervalBadge() {
  const nextAt = useStore(interval, (s) => (s.running ? s.nextAt : null));
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    if (nextAt === null) return;
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, [nextAt]);

  if (nextAt === null) return null;
  const left = Math.max(0, Math.ceil((nextAt - now) / 1000));
  return (
    <span class={`stage-badge interval-badge${left <= 1 ? ' soon' : ''}`} aria-hidden="true">
      ● Next shot in {left}s
    </span>
  );
}
