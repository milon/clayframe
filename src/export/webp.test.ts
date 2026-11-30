import { describe, expect, it } from 'vitest';
import { muxAnimatedWebp, stripWebpRiff } from './webp';

describe('stripWebpRiff', () => {
  it('returns the payload after RIFF/WEBP', () => {
    const payload = new Uint8Array([0x56, 0x50, 0x38, 0x20, 1, 2, 3, 4]);
    const riff = new Uint8Array(12 + payload.length);
    riff.set([0x52, 0x49, 0x46, 0x46], 0);
    riff[4] = payload.length + 4;
    riff.set([0x57, 0x45, 0x42, 0x50], 8);
    riff.set(payload, 12);
    expect([...stripWebpRiff(riff)]).toEqual([...payload]);
  });

  it('rejects non-webp bytes', () => {
    expect(() => stripWebpRiff(new Uint8Array(16))).toThrow(/WebP/);
  });
});

describe('muxAnimatedWebp', () => {
  it('writes a RIFF/WEBP file with VP8X ANIM and ANMF chunks', async () => {
    const bitstream = new Uint8Array([0x56, 0x50, 0x38, 0x20, 9, 0, 0, 0, 1, 2, 3, 4, 5]);
    const blob = muxAnimatedWebp([{ bitstream, duration: 100 }, { bitstream, duration: 50 }], 32, 24);
    expect(blob.type).toBe('image/webp');
    const bytes = new Uint8Array(await blob.arrayBuffer());
    expect(String.fromCharCode(...bytes.subarray(0, 4))).toBe('RIFF');
    expect(String.fromCharCode(...bytes.subarray(8, 12))).toBe('WEBP');
    const asText = String.fromCharCode(...bytes);
    expect(asText).toContain('VP8X');
    expect(asText).toContain('ANIM');
    expect(asText).toContain('ANMF');
  });
});
