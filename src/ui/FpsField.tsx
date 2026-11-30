import { useEffect, useState } from 'preact/hooks';
import { FPS_MAX, FPS_MIN, FPS_PRESETS, clampFps } from './fps';

export function FpsField({ value, onChange }: { value: number; onChange: (fps: number) => void }) {
  const [custom, setCustom] = useState(() => !FPS_PRESETS.includes(value));
  const [draft, setDraft] = useState(String(value));
  const outside = value < FPS_MIN || value > FPS_MAX;

  useEffect(() => {
    setDraft(String(value));
    if (!FPS_PRESETS.includes(value)) setCustom(true);
  }, [value]);

  return (
    <div class="fps-field">
      <select
        value={custom && !outside ? 'custom' : String(value)}
        onChange={(e) => {
          const next = (e.currentTarget as HTMLSelectElement).value;
          if (next === 'custom') {
            setCustom(true);
            onChange(clampFps(value));
            return;
          }
          setCustom(false);
          onChange(Number(next));
        }}
      >
        {outside && <option value={value}>{value} fps</option>}
        {FPS_PRESETS.map((n) => <option key={n} value={n}>{n} fps</option>)}
        <option value="custom">Custom…</option>
      </select>
      {custom && !outside && (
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
