import { useEffect, useState } from 'preact/hooks';

export type ImageKind = 'image' | 'thumb';
export type ImageLoader = (id: string, kind: ImageKind) => Promise<Blob | undefined>;

let loader: ImageLoader = async () => undefined;
const pending = new Map<string, Promise<string | null>>();
const resolved = new Map<string, string | null>();

/** Where frame blobs come from. Changing it drops every cached URL. */
export function setImageLoader(next: ImageLoader): void {
  loader = next;
  clearImageUrls();
}

export function imageUrl(id: string, kind: ImageKind): Promise<string | null> {
  const key = `${kind}:${id}`;
  let url = pending.get(key);
  if (!url) {
    url = loader(id, kind).then((blob) => {
      const u = blob ? URL.createObjectURL(blob) : null;
      if (pending.get(key) === url) resolved.set(key, u);
      return u;
    });
    pending.set(key, url);
  }
  return url;
}

export function clearImageUrls(): void {
  for (const url of resolved.values()) if (url) URL.revokeObjectURL(url);
  pending.clear();
  resolved.clear();
}

/** Object URLs for frame ids. Known ones return at once; the rest fill in as they load. */
export function useImageUrls(ids: string[], kind: ImageKind): (string | null)[] {
  const [, rerender] = useState(0);
  const key = ids.join(',');

  useEffect(() => {
    let live = true;
    const missing = ids.filter((id) => !resolved.has(`${kind}:${id}`));
    if (missing.length) {
      void Promise.all(missing.map((id) => imageUrl(id, kind))).then(() => {
        if (live) rerender((n) => n + 1);
      });
    }
    return () => { live = false; };
  }, [key, kind]);

  return ids.map((id) => resolved.get(`${kind}:${id}`) ?? null);
}
