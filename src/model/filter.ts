export const FRAME_FILTERS = [
  'none',
  'mono',
  'sepia',
  'warm',
  'cool',
  'contrast',
  'fade',
  'vivid',
] as const;

export type FrameFilter = (typeof FRAME_FILTERS)[number];

export const FILTER_LABELS: Record<FrameFilter, string> = {
  none: 'None',
  mono: 'Mono',
  sepia: 'Sepia',
  warm: 'Warm',
  cool: 'Cool',
  contrast: 'Contrast',
  fade: 'Fade',
  vivid: 'Vivid',
};

export function isFrameFilter(v: unknown): v is FrameFilter {
  return typeof v === 'string' && (FRAME_FILTERS as readonly string[]).includes(v);
}

/** Older timeline entries with no filter field mean none. */
export function normalizeFilter(v: unknown): FrameFilter {
  return isFrameFilter(v) ? v : 'none';
}

/** CSS `filter` value for canvas or an `<img>`. */
export function filterCss(filter: FrameFilter): string {
  switch (filter) {
    case 'none':
      return 'none';
    case 'mono':
      return 'grayscale(1)';
    case 'sepia':
      return 'sepia(0.85)';
    case 'warm':
      return 'sepia(0.28) saturate(1.15) hue-rotate(-12deg)';
    case 'cool':
      return 'saturate(0.92) hue-rotate(18deg) brightness(1.03)';
    case 'contrast':
      return 'contrast(1.35) saturate(1.12)';
    case 'fade':
      return 'contrast(0.9) brightness(1.08) saturate(0.65)';
    case 'vivid':
      return 'saturate(1.5) contrast(1.12)';
  }
}

/** Cache / lookahead key so the same JPEG can be decoded with different looks. */
export function filterCacheKey(id: string, filter: FrameFilter = 'none'): string {
  return filter === 'none' ? id : `${id}:${filter}`;
}
