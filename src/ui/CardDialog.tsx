import { useEffect, useRef, useState } from 'preact/hooks';
import { drawCard } from '../capture/card';
import { CARD_DEFAULT_SIZE, CARD_MAX_FRAMES, CARD_MIN_FRAMES, CARD_PLACEMENTS, clampCardFrames, type CardPlacement } from '../model/card';
import { addCard, card, cardReady, closeCard, setCardPhoto } from '../state/card';
import { useStore } from '../state/store';
import { studio } from '../state/studio';
import { ImageIcon, PlusIcon, TrashIcon, TypeIcon, XIcon } from './icons';

const PREVIEW_W = 400;

export function CardDialog() {
  const c = useStore(card, (s) => s);
  const project = useStore(studio, (s) => s.project);
  const ref = useRef<HTMLDialogElement>(null);
  const preview = useRef<HTMLCanvasElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [photoBmp, setPhotoBmp] = useState<ImageBitmap | null>(null);

  const width = project?.width ?? CARD_DEFAULT_SIZE.width;
  const height = project?.height ?? CARD_DEFAULT_SIZE.height;
  const aspect = project?.aspect ?? 'match';
  const cropX = project?.cropX ?? 0.5;
  const cropY = project?.cropY ?? 0.5;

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
    let live = true;
    if (!c.photo) {
      setPhotoBmp((prev) => {
        prev?.close();
        return null;
      });
      return;
    }
    void createImageBitmap(c.photo).then((bmp) => {
      if (!live) {
        bmp.close();
        return;
      }
      setPhotoBmp((prev) => {
        prev?.close();
        return bmp;
      });
    }).catch(() => {
      if (live) setPhotoBmp(null);
    });
    return () => { live = false; };
  }, [c.photo]);

  useEffect(() => {
    const canvas = preview.current;
    if (!c.open || !canvas) return;
    canvas.width = PREVIEW_W;
    canvas.height = Math.max(1, Math.round((PREVIEW_W * height) / width));
    drawCard(canvas.getContext('2d')!, canvas.width, canvas.height, {
      text: c.text,
      fg: c.fg,
      bg: c.bg,
      photo: photoBmp,
      photoWidth: photoBmp?.width,
      photoHeight: photoBmp?.height,
    }, aspect, cropX, cropY);
  }, [c.open, c.text, c.fg, c.bg, photoBmp, width, height, aspect, cropX, cropY]);

  const seconds = project ? clampCardFrames(c.frames) / project.fps : 0;
  const ready = cardReady(c) && !!project;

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
      <div class="field">
        <span>Photo</span>
        {c.photoName ? (
          <div class="row card-photo">
            <p class="audio-name" title={c.photoName}>{c.photoName}</p>
            <button type="button" disabled={c.busy} onClick={() => void setCardPhoto(null)}>
              <TrashIcon />
              Remove
            </button>
          </div>
        ) : (
          <button type="button" disabled={c.busy} onClick={() => fileRef.current?.click()}>
            <ImageIcon />
            Choose photo…
          </button>
        )}
        <input
          ref={fileRef}
          type="file"
          hidden
          accept="image/*"
          onChange={(e) => {
            const file = (e.currentTarget as HTMLInputElement).files?.[0] ?? null;
            (e.currentTarget as HTMLInputElement).value = '';
            void setCardPhoto(file);
          }}
        />
        <p class="muted">Optional. The photo fills the frame (letterboxed). Add text on top if you want.</p>
      </div>
      <label class="field">
        <span>Text</span>
        <textarea
          ref={textRef}
          class="notes"
          rows={3}
          value={c.text}
          disabled={c.busy}
          placeholder={c.photo ? 'Optional caption…' : 'Title, credits, The End…'}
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
          {c.photo ? 'Letterbox' : 'Background'}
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
        <button type="button" disabled={c.busy} onClick={closeCard}>
          <XIcon />
          Cancel
        </button>
        <button type="button" class="primary" disabled={c.busy || !ready} onClick={() => void addCard()}>
          {c.busy ? <TypeIcon /> : <PlusIcon />}
          {c.busy ? 'Adding…' : 'Add card'}
        </button>
      </div>
    </dialog>
  );
}
