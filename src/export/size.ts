export interface ExportSize {
  width: number;
  height: number;
}

export type SizePreset = 'original' | '1080' | '720' | '480';

export const SIZE_LABELS: Record<SizePreset, string> = {
  original: 'Original',
  '1080': '1080p',
  '720': '720p',
  '480': '480p',
};

const even = (n: number) => Math.max(2, Math.floor(n / 2) * 2);

/** Fit the film into a preset height (never upscaling), with even dimensions for video codecs. */
export function exportSize(width: number, height: number, preset: SizePreset): ExportSize {
  const maxH = preset === 'original' ? height : Number(preset);
  const scale = Math.min(1, maxH / height);
  return { width: even(width * scale), height: even(height * scale) };
}
