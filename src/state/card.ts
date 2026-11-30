import { renderCard } from '../capture/card';
import { CARD_DEFAULT_SIZE, cardIndex, clampCardFrames, isHexColor, type CardPlacement } from '../model/card';
import { settings } from './settings';
import { createStore } from './store';
import { addFrame, describeSaveError, studio } from './studio';
import { announce } from './ui';

export interface CardState {
  open: boolean;
  text: string;
  /** Length on screen, in output frames. */
  frames: number;
  fg: string;
  bg: string;
  placement: CardPlacement;
  /** Optional still used as the card background (letterboxed). Not persisted. */
  photo: Blob | null;
  photoName: string | null;
  busy: boolean;
  error: string | null;
}

const KEY = 'clayframe.card';

export const card = createStore<CardState>({
  open: false,
  text: '',
  frames: 36,
  fg: '#ffffff',
  bg: '#000000',
  placement: 'after',
  photo: null,
  photoName: null,
  busy: false,
  error: null,
  ...load(),
});

card.subscribe(({ frames, fg, bg, placement }) => localStorage.setItem(KEY, JSON.stringify({ frames, fg, bg, placement })));

export function openCard(placement?: CardPlacement): void {
  card.set({ open: true, error: null, ...(placement ? { placement } : {}) });
}

export function closeCard(): void {
  if (card.get().busy) return;
  card.set({ open: false, error: null, photo: null, photoName: null });
}

/** Accept an image file as the card background, or clear it. */
export async function setCardPhoto(file: File | null): Promise<void> {
  if (!file) {
    card.set({ photo: null, photoName: null, error: null });
    return;
  }
  if (!file.type.startsWith('image/')) {
    card.set({ error: 'Pick an image file (JPEG, PNG, WebP…).' });
    return;
  }
  try {
    // Fail early if the browser cannot decode it.
    const bmp = await createImageBitmap(file);
    bmp.close();
  } catch {
    card.set({ error: 'That image could not be opened.' });
    return;
  }
  card.set({ photo: file, photoName: file.name || 'Photo', error: null });
}

/** True when the dialog has something to turn into a frame. */
export function cardReady(state: Pick<CardState, 'text' | 'photo'> = card.get()): boolean {
  return Boolean(state.photo) || Boolean(state.text.trim());
}

/** Render the card to a JPEG and insert it where the dialog says. */
export async function addCard(): Promise<void> {
  const { project, selected } = studio.get();
  const c = card.get();
  if (!project || c.busy || !cardReady(c)) return;
  card.set({ busy: true, error: null });
  try {
    const width = project.width ?? CARD_DEFAULT_SIZE.width;
    const height = project.height ?? CARD_DEFAULT_SIZE.height;
    const encoded = await renderCard(
      { text: c.text, fg: c.fg, bg: c.bg },
      width,
      height,
      project.aspect,
      settings.get().quality,
      c.photo,
      project.cropX,
      project.cropY,
    );
    const frames = clampCardFrames(c.frames);
    await addFrame(encoded, cardIndex(c.placement, selected, project.frames.length), true, frames);
    announce('Title card added');
    card.set({ open: false, text: '', photo: null, photoName: null });
  } catch (err) {
    card.set({ error: describeSaveError(err) });
  } finally {
    card.set({ busy: false });
  }
}

function load(): Partial<CardState> {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<CardState>;
    const placements: CardPlacement[] = ['start', 'after', 'end'];
    return {
      frames: clampCardFrames(Number(raw.frames), 36),
      ...(isHexColor(raw.fg) ? { fg: raw.fg } : {}),
      ...(isHexColor(raw.bg) ? { bg: raw.bg } : {}),
      ...(placements.includes(raw.placement as CardPlacement) ? { placement: raw.placement } : {}),
    };
  } catch {
    return {};
  }
}
