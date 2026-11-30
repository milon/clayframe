import { useEffect, useRef } from 'preact/hooks';
import { drawCard } from '../capture/card';
import { CARD_DEFAULT_SIZE, CARD_MAX_FRAMES, CARD_MIN_FRAMES, CARD_PLACEMENTS, clampCardFrames, type CardPlacement } from '../model/card';
import { addCard, card, closeCard } from '../state/card';
import { useStore } from '../state/store';
import { studio } from '../state/studio';

const PREVIEW_W = 400;

export function CardDialog() {
  const c = useStore(card, (s) => s);
  const project = useStore(studio, (s) => s.project);
  const ref = useRef<HTMLDialogElement>(null);
  const preview = useRef<HTMLCanvasElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);

  const width = project?.width ?? CARD_DEFAULT_SIZE.width;
  const height = project?.height ?? CARD_DEFAULT_SIZE.height;
  const aspect = project?.aspect ?? 'match';

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (c.open && !d.open) {
      d.showModal();
      textRef.current?.focus();
    }
    if (!c.open && d.open) d.close();
  }, [c.open]);

  useEffect(() => {
    const canvas = preview.current;
    if (!c.open || !canvas) return;
    canvas.width = PREVIEW_W;
    canvas.height = Math.max(1, Math.round((PREVIEW_W * height) / width));
    drawCard(canvas.getContext('2d')!, canvas.width, canvas.height, c, aspect);
  }, [c.open, c.text, c.fg, c.bg, width, height, aspect]);

  const seconds = project ? clampCardFrames(c.frames) / project.fps : 0;

  return (
    <dialog
      ref={ref}
      class="dialog"
      aria-labelledby="card-title"
      onCancel={(e) => {
        e.preventDefault();
        closeCard();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          closeCard();
        }
      }}
    >
      <h2 id="card-title">Title card</h2>
      <canvas ref={preview} class="card-preview" aria-label="Title card preview" />
      <label class="field">
        <span>Text</span>
        <textarea
          ref={textRef}
          class="notes"
          rows={3}
          value={c.text}
          disabled={c.busy}
          placeholder="Title, credits, The End…"
          onInput={(e) => card.set({ text: (e.currentTarget as HTMLTextAreaElement).value })}
        />
      </label>
      <label class="field">
        <span>
          Duration in frames
          {project && <> · {seconds.toFixed(1)} s at {project.fps} fps</>}
        </span>
        <input
          type="number"
          min={CARD_MIN_FRAMES}
          max={CARD_MAX_FRAMES}
          step={1}
          value={c.frames}
          disabled={c.busy}
          onInput={(e) => {
            const n = Number((e.currentTarget as HTMLInputElement).value);
            if (n >= CARD_MIN_FRAMES) card.set({ frames: Math.min(CARD_MAX_FRAMES, Math.round(n)) });
          }}
          onBlur={() => card.set({ frames: clampCardFrames(c.frames) })}
        />
      </label>
      <div class="row card-colors">
        <label class="check">
          Text
          <input type="color" value={c.fg} disabled={c.busy} onInput={(e) => card.set({ fg: (e.currentTarget as HTMLInputElement).value })} />
        </label>
        <label class="check">
          Background
          <input type="color" value={c.bg} disabled={c.busy} onInput={(e) => card.set({ bg: (e.currentTarget as HTMLInputElement).value })} />
        </label>
      </div>
      <label class="field">
        <span>Insert</span>
        <select
          value={c.placement}
          disabled={c.busy}
          onChange={(e) => card.set({ placement: (e.currentTarget as HTMLSelectElement).value as CardPlacement })}
        >
          {CARD_PLACEMENTS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
        </select>
      </label>
      {c.error && <p class="notice error" role="alert">{c.error}</p>}
      <div class="row dialog-actions">
        <button type="button" disabled={c.busy} onClick={closeCard}>Cancel</button>
        <button type="button" class="primary" disabled={c.busy || !c.text.trim() || !project} onClick={() => void addCard()}>
          {c.busy ? 'Adding…' : 'Add card'}
        </button>
      </div>
    </dialog>
  );
}
