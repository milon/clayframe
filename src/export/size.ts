import { cropRect, type AspectPreset, type CropRect } from '../model/aspect';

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

/**
 * Center-crop to `aspect`, then fit into a preset height (never upscaling).
 * Dimensions stay even for video codecs.
 */
export function exportSize(
  width: number,
  height: number,
  preset: SizePreset,
  aspect: AspectPreset = 'match',
): ExportSize {
  const crop = cropRect(width, height, aspect);
  const maxH = preset === 'original' ? crop.height : Number(preset);
  const scale = Math.min(1, maxH / crop.height);
  return { width: even(crop.width * scale), height: even(crop.height * scale) };
}

/** Source crop used by video export and playback for the film's aspect. */
export function exportCrop(width: number, height: number, aspect: AspectPreset): CropRect {
  return cropRect(width, height, aspect);
}
