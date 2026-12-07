import { useEffect, useState } from 'preact/hooks';
import { camera } from '../state/camera';
import {
  interval, MAX_INTERVAL, MIN_INTERVAL, setIntervalSeconds, startInterval, stopInterval,
} from '../state/interval';
import { settings } from '../state/settings';
import { useStore } from '../state/store';
import { StopIcon, TimerIcon } from './icons';
import { PanelSection } from './PanelSection';

const INTERVAL_PRESETS = [1, 2, 5, 10, 30];

export function IntervalPanel() {
  const s = useStore(interval, (x) => x);
  const live = useStore(camera, (c) => c.status === 'on');
  const simple = useStore(settings, (x) => x.simpleStudio);
  const [custom, setCustom] = useState(() => !INTERVAL_PRESETS.includes(s.seconds));

  useEffect(() => {
    if (!INTERVAL_PRESETS.includes(s.seconds)) setCustom(true);
  }, [s.seconds]);

  useEffect(() => {
    if (!simple) return;
    setCustom(false);
    if (INTERVAL_PRESETS.includes(s.seconds)) return;
    const nearest = INTERVAL_PRESETS.reduce((best, n) => (
      Math.abs(n - s.seconds) < Math.abs(best - s.seconds) ? n : best
    ));
    setIntervalSeconds(nearest);
  }, [simple]);

  return (
    <PanelSection
      id="interval"
      title="Interval"
      icon={TimerIcon}
      defaultOpen={false}
      summary={s.running ? `Every ${s.seconds}s · ${s.taken} shot${s.taken === 1 ? '' : 's'}` : `${s.seconds}s`}
    >
      <div class="field">
        <span>Seconds between shots</span>
        <div class="choice-pills" role="radiogroup" aria-label="Interval seconds">
          {INTERVAL_PRESETS.map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={!custom && s.seconds === n}
              class={`choice-pill${!custom && s.seconds === n ? ' active' : ''}`}
              onClick={() => {
                setCustom(false);
                setIntervalSeconds(n);
              }}
            >
              {n}s
            </button>
          ))}
          {!simple && (
            <button
              type="button"
              role="radio"
              aria-checked={custom}
              class={`choice-pill${custom ? ' active' : ''}`}
              onClick={() => setCustom(true)}
            >
              Custom
            </button>
          )}
        </div>
        {!simple && custom && (
          <input
            type="number"
            min={MIN_INTERVAL}
            max={MAX_INTERVAL}
            step={1}
            value={s.seconds}
            aria-label="Custom interval seconds"
            onChange={(e) => setIntervalSeconds(Number((e.currentTarget as HTMLInputElement).value))}
          />
        )}
      </div>
      <div class="row panel-actions">
        {s.running ? (
          <button type="button" class="active" onClick={stopInterval}>
            <StopIcon />
            Stop interval
          </button>
        ) : (
          <button type="button" disabled={!live} onClick={startInterval} title="Shoot automatically (I)">
            <TimerIcon />
            Start interval
          </button>
        )}
        {s.running && <span class="muted">{s.taken} {s.taken === 1 ? 'shot' : 'shots'}</span>}
      </div>
      {!live && <p class="muted">Start the camera to shoot on a timer, for timelapse or hands-free animating.</p>}
    </PanelSection>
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
