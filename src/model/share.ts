/** Where Clayframe lives. Fixed rather than `location.origin`, so a share from localhost or a preview still points at the real site. */
export const SITE_URL = 'https://clayframe.milon.im/';

export const SHARE_TITLE = 'Clayframe';
export const SHARE_TEXT = 'Make stop-motion movies in your browser with Clayframe. It works offline and your films stay on your device.';

/** Opens X's compose box with the pitch and link filled in. */
export function xShareUrl(url = SITE_URL, text = SHARE_TEXT): string {
  const q = new URLSearchParams({ text, url });
  return `https://x.com/intent/post?${q}`;
}

/** LinkedIn only takes a link; the card (title, description, image) comes from the page's Open Graph tags. */
export function linkedInShareUrl(url = SITE_URL): string {
  const q = new URLSearchParams({ url });
  return `https://www.linkedin.com/sharing/share-offsite/?${q}`;
}
