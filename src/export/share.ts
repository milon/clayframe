/** Wrap an export blob as a File the share sheet can take. */
export function toFile(blob: Blob, filename: string): File {
  return new File([blob], filename, { type: blob.type });
}

/** True when this browser can hand `file` to the system share sheet. */
export function canShareFile(file: File): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') {
    return false;
  }
  try {
    return navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}

/**
 * Open the share sheet for `file`. Must run inside a click. Resolves false when
 * the person dismissed the sheet, so that isn't reported as an error.
 */
export async function shareFile(file: File, title: string): Promise<boolean> {
  try {
    await navigator.share({ files: [file], title });
    return true;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return false;
    throw err;
  }
}
