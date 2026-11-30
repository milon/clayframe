import {
  cycleCaptureRotation, GRID_STYLES, MAX_ONION, stepOnionCount, toggleView, view, type GridStyle,
} from '../state/view';
import { useStore } from '../state/store';

export function ViewPanel() {
  const v = useStore(view, (s) => s);

  return (
    <section class="panel">
      <h2>Onion skin</h2>
      <label class="check">
        <input type="checkbox" checked={v.onion} onChange={() => toggleView('onion')} />
        Show previous frames <kbd>O</kbd>
      </label>
      <div class="row">
        <span class="muted">Frames</span>
        <button disabled={v.onionCount <= 1} onClick={() => stepOnionCount(-1)} aria-label="Fewer onion frames">−</button>
        <span>{v.onionCount}</span>
        <button disabled={v.onionCount >= MAX_ONION} onClick={() => stepOnionCount(1)} aria-label="More onion frames">+</button>
      </div>
      <label class="field">
        <span>Opacity {Math.round(v.onionOpacity * 100)}%</span>
        <input
          type="range" min="0.05" max="1" step="0.05" value={v.onionOpacity}
          onInput={(e) => view.set({ onionOpacity: Number((e.currentTarget as HTMLInputElement).value) })}
        />
      </label>
      <label class="field">
        <span>Falloff {v.onionFalloff.toFixed(1)}</span>
        <input
          type="range" min="0.5" max="2.5" step="0.1" value={v.onionFalloff}
          onInput={(e) => view.set({ onionFalloff: Number((e.currentTarget as HTMLInputElement).value) })}
        />
      </label>
      <label class="check">
        <input type="checkbox" checked={v.difference} onChange={() => toggleView('difference')} />
        Difference blend
      </label>

      <h2>Capture mount</h2>
      <div class="row">
        <button type="button" onClick={cycleCaptureRotation}>Rotate {v.captureRotation}°</button>
        <label class="check">
          <input type="checkbox" checked={v.captureFlip} onChange={() => toggleView('captureFlip')} />
          Flip H
        </label>
      </div>
      <p class="muted">Applied to new shots (and the live preview).</p>

      <h2>Guides</h2>
      <label class="check">
        <input type="checkbox" checked={v.grid} onChange={() => toggleView('grid')} />
        Grid <kbd>G</kbd>
      </label>
      {v.grid && (
        <label class="field">
          <span>Grid style</span>
          <select
            value={v.gridStyle}
            onChange={(e) => view.set({ gridStyle: (e.currentTarget as HTMLSelectElement).value as GridStyle })}
          >
            {GRID_STYLES.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
          </select>
        </label>
      )}
      <label class="check">
        <input type="checkbox" checked={v.crosshair} onChange={() => toggleView('crosshair')} />
        Center crosshair
      </label>
      <label class="check">
        <input type="checkbox" checked={v.mirror} onChange={() => toggleView('mirror')} />
        Mirror preview
      </label>
    </section>
  );
}
