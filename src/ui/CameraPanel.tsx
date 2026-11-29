import { camera, startCamera, stopCamera } from '../state/camera';
import { useStore } from '../state/store';

export function CameraPanel() {
  const state = useStore(camera, (s) => s);
  const on = state.status === 'on';

  return (
    <section class="panel">
      <h2>Camera</h2>
      {state.error && <p class="notice error">{state.error}</p>}

      {state.devices.length > 0 && (
        <label class="field">
          <span>Device</span>
          <select
            value={state.deviceId ?? ''}
            onChange={(e) => void startCamera((e.currentTarget as HTMLSelectElement).value)}
          >
            {state.devices.map((d, i) => (
              <option key={d.deviceId} value={d.deviceId}>{d.label || `Camera ${i + 1}`}</option>
            ))}
          </select>
        </label>
      )}

      {on && state.width && state.height && (
        <p class="muted">Resolution {state.width}×{state.height}</p>
      )}

      <div class="row">
        {on ? (
          <button onClick={stopCamera}>Stop camera</button>
        ) : (
          <button class="primary" disabled={state.status === 'starting'} onClick={() => void startCamera()}>
            {state.status === 'starting' ? 'Starting…' : 'Start camera'}
          </button>
        )}
      </div>
    </section>
  );
}
