import {
  cropRect, DEFAULT_CROP_ANCHOR, type AspectPreset, type CropAnchor, type CropRect,
} from '../model/aspect';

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
 * Crop to `aspect` (with optional anchors), then fit into a preset height (never upscaling).
 * Dimensions stay even for video codecs.
 */
export function exportSize(
  width: number,
  height: number,
  preset: SizePreset,
  aspect: AspectPreset = 'match',
  cropX: CropAnchor = DEFAULT_CROP_ANCHOR,
  cropY: CropAnchor = DEFAULT_CROP_ANCHOR,
): ExportSize {
  const crop = cropRect(width, height, aspect, cropX, cropY);
  const maxH = preset === 'original' ? crop.height : Number(preset);
  const scale = Math.min(1, maxH / crop.height);
  return { width: even(crop.width * scale), height: even(crop.height * scale) };
}

/** Source crop used by video export and playback for the film's aspect. */
export function exportCrop(
  width: number,
  height: number,
  aspect: AspectPreset,
  cropX: CropAnchor = DEFAULT_CROP_ANCHOR,
  cropY: CropAnchor = DEFAULT_CROP_ANCHOR,
): CropRect {
  return cropRect(width, height, aspect, cropX, cropY);
}
