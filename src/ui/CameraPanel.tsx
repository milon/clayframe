import { CONTROL_LABELS, lockHint, type Control } from '../camera/locks';
import { camera, startCamera, stopCamera, toggleLocks } from '../state/camera';
import { useStore } from '../state/store';
import { CameraIcon, CameraOffIcon, LockIcon, UnlockIcon } from './icons';
import { PanelSection } from './PanelSection';

export function CameraPanel() {
  const state = useStore(camera, (s) => s);
  const on = state.status === 'on';
  const hint = state.locks && lockHint(state.locks);
  const deviceLabel = state.devices.find((d) => d.deviceId === state.deviceId)?.label
    || (on ? 'Live' : 'Off');

  return (
    <PanelSection id="camera" title="Camera" icon={CameraIcon} summary={deviceLabel}>
      {state.error && <p class="notice error">{state.error}</p>}

      {state.devices.length > 0 && (
        <div class="field">
          <span>Device</span>
          <div class="choice-stack" role="radiogroup" aria-label="Camera device">
            {state.devices.map((d, i) => {
              const active = d.deviceId === state.deviceId;
              return (
                <button
                  key={d.deviceId}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  class={`choice-row${active ? ' active' : ''}`}
                  onClick={() => void startCamera(d.deviceId)}
                >
                  <span class="choice-row-label">{d.label || `Camera ${i + 1}`}</span>
                  {active && on && <span class="choice-row-meta">Live</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {on && state.width && state.height && (
        <p class="muted panel-stat">Resolution {state.width}×{state.height}</p>
      )}

      <div class="row panel-actions">
        {on ? (
          <button type="button" onClick={stopCamera}>
            <CameraOffIcon />
            Stop camera
          </button>
        ) : (
          <button type="button" class="primary" disabled={state.status === 'starting'} onClick={() => void startCamera()}>
            <CameraIcon />
            {state.status === 'starting' ? 'Starting…' : 'Start camera'}
          </button>
        )}
        {on && (
          <button type="button" class={state.locked ? 'active' : ''} onClick={() => void toggleLocks()}>
            {state.locked ? <UnlockIcon /> : <LockIcon />}
            {state.locked ? 'Unlock' : 'Lock'}
          </button>
        )}
      </div>

      {on && state.locks && (
        <ul class="chips">
          {(Object.keys(CONTROL_LABELS) as Control[]).map((c) => (
            <li key={c} class={`chip ${state.locks![c]}`}>
              {CONTROL_LABELS[c]}: {state.locks![c] === 'unsupported' ? 'auto (not lockable)' : state.locks![c]}
            </li>
          ))}
        </ul>
      )}
      {on && hint && <p class="notice warn">{hint}</p>}
    </PanelSection>
  );
}
