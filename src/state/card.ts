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
  card.set({ open: false });
}

/** Render the card to a JPEG and insert it where the dialog says. */
export async function addCard(): Promise<void> {
  const { project, selected } = studio.get();
  const c = card.get();
  if (!project || c.busy || !c.text.trim()) return;
  card.set({ busy: true, error: null });
  try {
    const width = project.width ?? CARD_DEFAULT_SIZE.width;
    const height = project.height ?? CARD_DEFAULT_SIZE.height;
    const encoded = await renderCard({ text: c.text, fg: c.fg, bg: c.bg }, width, height, project.aspect, settings.get().quality);
    const frames = clampCardFrames(c.frames);
    await addFrame(encoded, cardIndex(c.placement, selected, project.frames.length), true, frames);
    announce('Title card added');
    card.set({ open: false, text: '' });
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
