export type CardPlacement = 'start' | 'end' | 'after';

export const CARD_MIN_FRAMES = 1;
export const CARD_MAX_FRAMES = 240;
/** Used when the film has no frames yet, so no size is fixed. */
export const CARD_DEFAULT_SIZE = { width: 1280, height: 720 };

export const CARD_PLACEMENTS: { id: CardPlacement; label: string }[] = [
  { id: 'start', label: 'At the start' },
  { id: 'after', label: 'After the selection' },
  { id: 'end', label: 'At the end' },
];

export function clampCardFrames(n: number, fallback = 24): number {
  if (!Number.isFinite(n)) return fallback;
  return Math.max(CARD_MIN_FRAMES, Math.min(CARD_MAX_FRAMES, Math.round(n)));
}

/** Timeline index a card goes in at; `selected` is the primary frame (-1 for the start marker). */
export function cardIndex(placement: CardPlacement, selected: number, length: number): number {
  if (placement === 'start') return 0;
  if (placement === 'end') return length;
  return Math.max(0, Math.min(length, selected + 1));
}

export function isHexColor(v: unknown): v is string {
  return typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
}

/** Where a `srcW`×`srcH` image sits when letterboxed into `dstW`×`dstH`. */
export function fitContain(
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
): { x: number; y: number; width: number; height: number } {
  const scale = Math.min(dstW / Math.max(1, srcW), dstH / Math.max(1, srcH));
  const width = srcW * scale;
  const height = srcH * scale;
  return { x: (dstW - width) / 2, y: (dstH - height) / 2, width, height };
}

/** Greedy word wrap. Blank lines are kept; a word wider than `maxWidth` gets a line to itself. */
export function wrapText(measure: (text: string) => number, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split('\n')) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let line = words[0];
    for (const word of words.slice(1)) {
      const next = `${line} ${word}`;
      if (measure(next) <= maxWidth) line = next;
      else {
        lines.push(line);
        line = word;
      }
    }
    lines.push(line);
  }
  while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  return lines;
}

export interface CardLayout {
  lines: string[];
  fontSize: number;
  lineHeight: number;
}

const LINE_HEIGHT = 1.25;

/**
 * Largest font size at which the wrapped text fits in `width`×`height`.
 * `measure(text, size)` gives the pixel width of `text` at `size`.
 */
export function layoutCard(
  measure: (text: string, size: number) => number,
  text: string,
  width: number,
  height: number,
): CardLayout {
  const max = Math.max(12, Math.floor(height / 4));
  for (let size = max; size > 10; size -= 2) {
    const lines = wrapText((t) => measure(t, size), text, width);
    const fits = lines.length * size * LINE_HEIGHT <= height
      && lines.every((l) => measure(l, size) <= width);
    if (fits) return { lines, fontSize: size, lineHeight: size * LINE_HEIGHT };
  }
  return { lines: wrapText((t) => measure(t, 10), text, width), fontSize: 10, lineHeight: 10 * LINE_HEIGHT };
}
