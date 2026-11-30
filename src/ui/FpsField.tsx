import { useEffect, useState } from 'preact/hooks';
import { FPS_MAX, FPS_MIN, FPS_PRESETS, clampFps } from './fps';

export function FpsField({ value, onChange }: { value: number; onChange: (fps: number) => void }) {
  const preset = FPS_PRESETS.includes(value);
  const [custom, setCustom] = useState(() => !preset);
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
    if (!FPS_PRESETS.includes(value)) setCustom(true);
  }, [value]);

  return (
    <div class="fps-field">
      <div class="choice-pills" role="radiogroup" aria-label="Frames per second">
        {FPS_PRESETS.map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={!custom && value === n}
            class={`choice-pill${!custom && value === n ? ' active' : ''}`}
            onClick={() => {
              setCustom(false);
              onChange(n);
            }}
          >
            {n}
          </button>
        ))}
        <button
          type="button"
          role="radio"
          aria-checked={custom}
          class={`choice-pill${custom ? ' active' : ''}`}
          onClick={() => {
            setCustom(true);
            onChange(clampFps(value));
          }}
        >
          Custom
        </button>
      </div>
      {custom && (
        <input
          type="number"
          min={FPS_MIN}
          max={FPS_MAX}
          step={1}
          aria-label="Custom frames per second"
          value={draft}
          onInput={(e) => {
            const text = (e.currentTarget as HTMLInputElement).value;
            setDraft(text);
            const n = Number(text);
            if (n >= FPS_MIN && n <= FPS_MAX) onChange(Math.round(n));
          }}
          onBlur={() => {
            const next = clampFps(Number(draft));
            setDraft(String(next));
            onChange(next);
          }}
        />
      )}
    </div>
  );
}
