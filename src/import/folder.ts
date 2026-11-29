import { encodeFrame, encodeThumb, type EncodedFrame } from '../capture/encode';

const IMAGE_EXT = /\.(jpe?g|png|webp|gif|bmp|avif)$/i;

export function isImage(file: File): boolean {
  return file.type.startsWith('image/') || IMAGE_EXT.test(file.name);
}

export function pathOf(file: File): string {
  return (file.webkitRelativePath || file.name).replaceAll('\\', '/');
}

/** Directory listings have no guaranteed order, so sort by path: `frame_2` comes before `frame_10`. */
export function sortImages(files: File[]): File[] {
  return files
    .filter((f) => isImage(f) && !pathOf(f).split('/').some((part) => part.startsWith('.')))
    .sort((a, b) => pathOf(a).localeCompare(pathOf(b), undefined, { numeric: true, sensitivity: 'base' }));
}

/** The top folder's name, used to name a film created from it. */
export function folderName(files: File[]): string {
  const path = files.find((f) => f.webkitRelativePath)?.webkitRelativePath ?? '';
  return path.includes('/') ? path.split('/')[0] : '';
}

/** Files from a drag-and-drop, walking into dropped folders. */
export async function filesFromDataTransfer(dt: DataTransfer): Promise<File[]> {
  const entries = [...dt.items]
    .map((item) => item.webkitGetAsEntry?.())
    .filter((e): e is FileSystemEntry => !!e);
  if (entries.length === 0) return [...dt.files];

  const out: File[] = [];
  async function walk(entry: FileSystemEntry, prefix: string): Promise<void> {
    if (entry.isFile) {
      const file = await new Promise<File>((res, rej) => (entry as FileSystemFileEntry).file(res, rej));
      Object.defineProperty(file, 'webkitRelativePath', { value: prefix + file.name });
      out.push(file);
      return;
    }
    const reader = (entry as FileSystemDirectoryEntry).createReader();
    // readEntries returns the listing in batches until it returns an empty one.
    for (;;) {
      const batch = await new Promise<FileSystemEntry[]>((res, rej) => reader.readEntries(res, rej));
      if (batch.length === 0) return;
      for (const child of batch) await walk(child, `${prefix}${entry.name}/`);
    }
  }
  for (const entry of entries) await walk(entry, '');
  return out;
}

/** Decode an image file (EXIF orientation applied) and fit it into the film's frame size. */
export async function fileToFrame(
  file: File,
  width: number | null,
  height: number | null,
  quality?: number,
  /** Keep a JPEG's original bytes when it already matches the frame size, as Clayframe's own exports do. */
  reuseJpeg = false,
): Promise<EncodedFrame> {
  const bitmap = await createImageBitmap(file);
  try {
    const w = width ?? even(bitmap.width);
    const h = height ?? even(bitmap.height);
    if (reuseJpeg && isJpeg(file) && bitmap.width === w && bitmap.height === h) {
      const image = file.type === 'image/jpeg' ? file : new Blob([file], { type: 'image/jpeg' });
      return { image, thumb: await encodeThumb(bitmap, w, h), width: w, height: h };
    }
    return await encodeFrame(bitmap, bitmap.width, bitmap.height, w, h, quality);
  } finally {
    bitmap.close();
  }
}

function isJpeg(file: File): boolean {
  return file.type === 'image/jpeg' || /\.jpe?g$/i.test(file.name);
}

function even(n: number): number {
  return Math.max(2, n - (n % 2));
}
