export function download(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function exportFilename(name: string, ext?: string): string {
  const safe = name.trim().replace(/[^\p{L}\p{N}._ -]+/gu, '').replace(/\s+/g, '-') || 'film';
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  return ext ? `${safe}-${stamp}.${ext}` : `${safe}-${stamp}`;
}

export class ExportCancelled extends Error {
  constructor() {
    super('Export cancelled.');
  }
}
