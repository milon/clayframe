import { describe, expect, it } from 'vitest';
import { linkedInShareUrl, SHARE_TEXT, SITE_URL, xShareUrl } from './share';

describe('share links', () => {
  it('builds an X post with the pitch and the site link', () => {
    const u = new URL(xShareUrl());
    expect(u.origin + u.pathname).toBe('https://x.com/intent/post');
    expect(u.searchParams.get('text')).toBe(SHARE_TEXT);
    expect(u.searchParams.get('url')).toBe(SITE_URL);
  });

  it('encodes a link that carries its own query string', () => {
    const u = new URL(xShareUrl('https://example.com/?a=1&b=2', 'hi & bye'));
    expect(u.searchParams.get('url')).toBe('https://example.com/?a=1&b=2');
    expect(u.searchParams.get('text')).toBe('hi & bye');
  });

  it('builds a LinkedIn share that carries only the link', () => {
    const u = new URL(linkedInShareUrl());
    expect(u.origin + u.pathname).toBe('https://www.linkedin.com/sharing/share-offsite/');
    expect(u.searchParams.get('url')).toBe(SITE_URL);
    expect([...u.searchParams.keys()]).toEqual(['url']);
  });
});
