import { useEffect, useRef, useState } from 'preact/hooks';
import { FPS_MAX, FPS_MIN, FPS_PRESETS, clampFps } from './fps';

export function FpsField({ value, onChange }: { value: number; onChange: (fps: number) => void }) {
  const [custom, setCustom] = useState(() => !FPS_PRESETS.includes(value));
  const [draft, setDraft] = useState(String(value));
  const customInput = useRef<HTMLInputElement>(null);
  const focusCustom = useRef(false);

  useEffect(() => {
    setDraft(String(value));
    if (!FPS_PRESETS.includes(value)) setCustom(true);
  }, [value]);

  useEffect(() => {
    if (!custom || !focusCustom.current) return;
    focusCustom.current = false;
    const id = requestAnimationFrame(() => {
      customInput.current?.focus();
      customInput.current?.select();
    });
    return () => cancelAnimationFrame(id);
  }, [custom]);

  const commitDraft = (text: string) => {
    setDraft(text);
    const n = Number(text);
    if (Number.isFinite(n) && n >= FPS_MIN && n <= FPS_MAX) onChange(Math.round(n));
  };

  const step = (delta: 1 | -1) => {
    const next = clampFps((Number(draft) || value) + delta);
    setDraft(String(next));
    onChange(next);
  };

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
        {custom ? (
          <div class="choice-pill choice-pill-edit active" role="radio" aria-checked="true">
            <input
              ref={customInput}
              class="choice-pill-input"
              type="number"
              inputMode="numeric"
              min={FPS_MIN}
              max={FPS_MAX}
              step={1}
              aria-label="Custom frames per second"
              value={draft}
              onInput={(e) => commitDraft((e.currentTarget as HTMLInputElement).value)}
              onChange={(e) => commitDraft((e.currentTarget as HTMLInputElement).value)}
              onBlur={() => {
                const next = clampFps(Number(draft));
                setDraft(String(next));
                onChange(next);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') (e.currentTarget as HTMLInputElement).blur();
              }}
            />
            <span class="choice-pill-steppers">
              <button type="button" class="choice-pill-step" aria-label="Increase frames per second" onClick={() => step(1)}>
                <StepUpIcon />
              </button>
              <button type="button" class="choice-pill-step" aria-label="Decrease frames per second" onClick={() => step(-1)}>
                <StepDownIcon />
              </button>
            </span>
          </div>
        ) : (
          <button
            type="button"
            role="radio"
            aria-checked={false}
            class="choice-pill"
            onClick={() => {
              focusCustom.current = true;
              setCustom(true);
            }}
          >
            Custom
          </button>
        )}
      </div>
    </div>
  );
}

function StepUpIcon() {
  return (
    <svg viewBox="0 0 12 8" width="8" height="5" aria-hidden="true">
      <path d="M1 6.5 6 1.5l5 5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  );
}

function StepDownIcon() {
  return (
    <svg viewBox="0 0 12 8" width="8" height="5" aria-hidden="true">
      <path d="M1 1.5 6 6.5l5-5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  );
}
