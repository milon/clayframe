export const ASPECT_PRESETS = [
  'youtube',
  'facebook',
  'instagram',
  'reels',
  'tiktok',
  'cinema',
  'classic',
  'ultrawide',
  'match',
] as const;

export type AspectPreset = (typeof ASPECT_PRESETS)[number];

/** Display name plus ratio, Stop Motion Studio–style. */
export const ASPECT_LABELS: Record<AspectPreset, string> = {
  youtube: 'YouTube (16:9)',
  facebook: 'Facebook (16:9)',
  instagram: 'Instagram (1:1)',
  reels: 'Instagram Reels (9:16)',
  tiktok: 'TikTok (9:16)',
  cinema: 'Cinema (2.39:1)',
  classic: 'Classic (4:3)',
  ultrawide: 'Ultrawide (19:9)',
  match: 'Match frames',
};

export const DEFAULT_ASPECT: AspectPreset = 'youtube';

/** Older ratio ids from early builds, remapped on load. */
const LEGACY: Record<string, AspectPreset> = {
  '16:9': 'youtube',
  '4:3': 'classic',
  '1:1': 'instagram',
  '9:16': 'reels',
  '19:9': 'ultrawide',
};

/** Numeric ratio for a preset. `match` uses the stored frame size when known. */
export function aspectValue(preset: AspectPreset, width?: number | null, height?: number | null): number {
  switch (preset) {
    case 'youtube':
    case 'facebook':
      return 16 / 9;
    case 'classic':
      return 4 / 3;
    case 'instagram':
      return 1;
    case 'reels':
    case 'tiktok':
      return 9 / 16;
    case 'ultrawide':
      return 19 / 9;
    case 'cinema':
      return 2.39;
    case 'match':
      return width && height && height > 0 ? width / height : 16 / 9;
  }
}

export function isAspectPreset(v: unknown): v is AspectPreset {
  return typeof v === 'string' && (ASPECT_PRESETS as readonly string[]).includes(v);
}

/** Old projects without `aspect` keep current framing (no crop). */
export function normalizeAspect(v: unknown): AspectPreset {
  if (isAspectPreset(v)) return v;
  if (typeof v === 'string' && v in LEGACY) return LEGACY[v];
  return 'match';
}

export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

const even = (n: number) => Math.max(2, Math.floor(n / 2) * 2);

/**
 * Largest centered rectangle of `preset` that fits inside `srcW`×`srcH`.
 * Dimensions are even so video codecs stay happy.
 */
export function cropRect(srcW: number, srcH: number, preset: AspectPreset): CropRect {
  if (srcW <= 0 || srcH <= 0) return { x: 0, y: 0, width: 0, height: 0 };
  if (preset === 'match') {
    return { x: 0, y: 0, width: even(srcW), height: even(srcH) };
  }
  const target = aspectValue(preset);
  const src = srcW / srcH;
  let width: number;
  let height: number;
  if (src > target) {
    height = even(srcH);
    width = even(height * target);
  } else {
    width = even(srcW);
    height = even(width / target);
  }
  width = Math.min(width, even(srcW));
  height = Math.min(height, even(srcH));
  return {
    x: Math.max(0, Math.floor((srcW - width) / 2)),
    y: Math.max(0, Math.floor((srcH - height) / 2)),
    width,
    height,
  };
}
