import {
  GRID_STYLES, MAX_ONION, setCaptureRotation, stepOnionCount, toggleView, view, type CaptureRotation, type GridStyle,
} from '../state/view';
import { settings } from '../state/settings';
import { useStore } from '../state/store';
import { CaptureMountIcon, ChromaKeyIcon, GuidesIcon, OnionSkinIcon } from './icons';
import { PanelSection } from './PanelSection';

export function ViewPanel() {
  const v = useStore(view, (s) => s);
  const simple = useStore(settings, (s) => s.simpleStudio);
  const gridLabel = GRID_STYLES.find((g) => g.id === v.gridStyle)?.label ?? v.gridStyle;

  return (
    <>
      <PanelSection
        id="view-onion"
        title="Onion skin"
        icon={OnionSkinIcon}
        summary={v.onion ? `${v.onionCount} frame${v.onionCount === 1 ? '' : 's'} · ${Math.round(v.onionOpacity * 100)}%` : 'Off'}
      >
        <label class="check">
          <input type="checkbox" checked={v.onion} onChange={() => toggleView('onion')} />
          Show previous frames <kbd>O</kbd>
        </label>
        <div class="row stepper">
          <span class="muted">Frames</span>
          <button type="button" disabled={v.onionCount <= 1} onClick={() => stepOnionCount(-1)} aria-label="Fewer onion frames">−</button>
          <span class="stepper-value">{v.onionCount}</span>
          <button type="button" disabled={v.onionCount >= MAX_ONION} onClick={() => stepOnionCount(1)} aria-label="More onion frames">+</button>
        </div>
        <label class="field">
          <span>Opacity {Math.round(v.onionOpacity * 100)}%</span>
          <input
            type="range" min="0.05" max="1" step="0.05" value={v.onionOpacity}
            onInput={(e) => view.set({ onionOpacity: Number((e.currentTarget as HTMLInputElement).value) })}
          />
        </label>
        {!simple && (
          <>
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
          </>
        )}
      </PanelSection>

      {!simple && (
        <PanelSection
          id="view-mount"
          title="Capture mount"
          icon={CaptureMountIcon}
          defaultOpen={false}
          summary={`${v.captureRotation}°${v.captureFlip ? ' · flip' : ''}`}
        >
          <div class="choice-pills" role="radiogroup" aria-label="Capture rotation">
            {([0, 90, 180, 270] as const).map((deg) => (
              <button
                key={deg}
                type="button"
                role="radio"
                aria-checked={v.captureRotation === deg}
                class={`choice-pill${v.captureRotation === deg ? ' active' : ''}`}
                onClick={() => setCaptureRotation(deg as CaptureRotation)}
              >
                {deg}°
              </button>
            ))}
          </div>
          <label class="check">
            <input type="checkbox" checked={v.captureFlip} onChange={() => toggleView('captureFlip')} />
            Flip horizontal
          </label>
          <p class="muted">Applied to new shots and the live preview.</p>
        </PanelSection>
      )}

      {!simple && (
        <PanelSection
          id="view-chroma"
          title="Chroma key"
          icon={ChromaKeyIcon}
          defaultOpen={false}
          summary={v.chroma ? `${Math.round(v.chromaTolerance * 100)}%` : 'Off'}
        >
          <label class="check">
            <input type="checkbox" checked={v.chroma} onChange={() => toggleView('chroma')} />
            Key out a color
          </label>
          {v.chroma && (
            <>
              <label class="check">
                Key color
                <input
                  type="color" value={v.chromaColor}
                  onInput={(e) => view.set({ chromaColor: (e.currentTarget as HTMLInputElement).value })}
                />
              </label>
              <label class="field">
                <span>Tolerance {Math.round(v.chromaTolerance * 100)}%</span>
                <input
                  type="range" min="0" max="1" step="0.01" value={v.chromaTolerance}
                  onInput={(e) => view.set({ chromaTolerance: Number((e.currentTarget as HTMLInputElement).value) })}
                />
              </label>
            </>
          )}
          <p class="muted">Preview, playback and video export only. Captured frames and zip/folder exports keep the original pixels.</p>
        </PanelSection>
      )}

      <PanelSection
        id="view-guides"
        title="Guides"
        icon={GuidesIcon}
        defaultOpen={false}
        summary={[v.grid && gridLabel, !simple && v.crosshair && 'Crosshair', v.mirror && 'Mirror'].filter(Boolean).join(' · ') || 'Off'}
      >
        <label class="check">
          <input type="checkbox" checked={v.grid} onChange={() => toggleView('grid')} />
          Grid <kbd>G</kbd>
        </label>
        {!simple && v.grid && (
          <div class="field">
            <span>Grid style</span>
            <div class="choice-pills" role="radiogroup" aria-label="Grid style">
              {GRID_STYLES.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  role="radio"
                  aria-checked={v.gridStyle === g.id}
                  class={`choice-pill${v.gridStyle === g.id ? ' active' : ''}`}
                  onClick={() => view.set({ gridStyle: g.id as GridStyle })}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>
        )}
        {!simple && (
          <label class="check">
            <input type="checkbox" checked={v.crosshair} onChange={() => toggleView('crosshair')} />
            Center crosshair
          </label>
        )}
        <label class="check">
          <input type="checkbox" checked={v.mirror} onChange={() => toggleView('mirror')} />
          Mirror preview
        </label>
      </PanelSection>
    </>
  );
}
