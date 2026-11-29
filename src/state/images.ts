import { useEffect, useState } from 'preact/hooks';

export type ImageKind = 'image' | 'thumb';
export type ImageLoader = (id: string, kind: ImageKind) => Promise<Blob | undefined>;

let loader: ImageLoader = async () => undefined;
const urls = new Map<string, Promise<string | null>>();

/** Where frame blobs come from. Changing it drops every cached URL. */
export function setImageLoader(next: ImageLoader): void {
  loader = next;
  clearImageUrls();
}

export function imageUrl(id: string, kind: ImageKind): Promise<string | null> {
  const key = `${kind}:${id}`;
  let url = urls.get(key);
  if (!url) {
    url = loader(id, kind).then((blob) => (blob ? URL.createObjectURL(blob) : null));
    urls.set(key, url);
  }
  return url;
}

export function clearImageUrls(): void {
  for (const url of urls.values()) void url.then((u) => u && URL.revokeObjectURL(u));
  urls.clear();
}

/** Resolve object URLs for a list of frame ids; entries stay null until loaded. */
export function useImageUrls(ids: string[], kind: ImageKind): (string | null)[] {
  const key = ids.join(',');
  const [resolved, setResolved] = useState<{ key: string; urls: (string | null)[] }>({ key: '', urls: [] });

  useEffect(() => {
    let live = true;
    void Promise.all(ids.map((id) => imageUrl(id, kind))).then((list) => {
      if (live) setResolved({ key, urls: list });
    });
    return () => { live = false; };
  }, [key, kind]);

  return resolved.key === key ? resolved.urls : ids.map(() => null);
}
