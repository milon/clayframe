import { describe, expect, it } from 'vitest';
import {
  audioMimeFor, audioPositionMs, audioZipPath, clampAudioStartMs, formatClock, MAX_AUDIO_OFFSET_MS, normalizeOffsetMs, normalizeVolume, withAudioDefaults,
} from './audio';

describe('withAudioDefaults', () => {
  it('fills in a film saved before audio existed', () => {
    expect(withAudioDefaults({ name: 'Old' })).toEqual({
      name: 'Old', audioId: null, audioName: null, audioOffsetMs: 0, audioVolume: 1, audioLoop: false,
    });
  });

  it('keeps valid audio fields', () => {
    const p = { audioId: 'a1', audioName: 'beat.mp3', audioOffsetMs: 1500, audioVolume: 0.4, audioLoop: true };
    expect(withAudioDefaults(p)).toEqual(p);
  });

  it('repairs bad values', () => {
    const p = withAudioDefaults({
      audioId: '', audioName: 'ghost.mp3', audioOffsetMs: Number.NaN, audioVolume: 7, audioLoop: 'yes',
    } as never);
    expect(p).toMatchObject({ audioId: null, audioName: null, audioOffsetMs: 0, audioVolume: 1, audioLoop: false });
    expect(withAudioDefaults({ audioId: 'a', audioName: 5 } as never as { audioName: string }).audioName).toBeNull();
  });
});

describe('normalizers', () => {
  it('clamps volume to 0..1 and defaults to 1', () => {
    expect([normalizeVolume(-1), normalizeVolume(0.25), normalizeVolume(3), normalizeVolume('x'), normalizeVolume(undefined)]).toEqual([0, 0.25, 1, 1, 1]);
  });

  it('rounds offsets, clamps them and defaults to 0', () => {
    expect(normalizeOffsetMs(12.6)).toBe(13);
    expect(normalizeOffsetMs(-250)).toBe(-250);
    expect(normalizeOffsetMs(1e12)).toBe(MAX_AUDIO_OFFSET_MS);
    expect(normalizeOffsetMs(null)).toBe(0);
    expect(normalizeOffsetMs('2000')).toBe(2000);
  });

  it('clamps an in-file start for the scrubber', () => {
    expect(clampAudioStartMs(1500, 20)).toBe(1500);
    expect(clampAudioStartMs(-500, 20)).toBe(0);
    expect(clampAudioStartMs(99_999, 20)).toBe(19_999);
    expect(clampAudioStartMs(0, 0)).toBe(0);
    expect(clampAudioStartMs(500, Number.NaN)).toBe(0);
  });
});

describe('audioPositionMs', () => {
  const frames = [{ id: 'a', hold: 2 }, { id: 'b', hold: 1 }, { id: 'c', hold: 3 }];

  it('counts holds before the starting frame', () => {
    expect(audioPositionMs(frames, 0, 10, 0)).toBe(0);
    expect(audioPositionMs(frames, 2, 10, 0)).toBe(300);
    expect(audioPositionMs(frames, 3, 10, 0)).toBe(600);
  });

  it('adds the offset, which may leave the clip not yet started', () => {
    expect(audioPositionMs(frames, 1, 10, 1000)).toBe(1200);
    expect(audioPositionMs(frames, 0, 10, -500)).toBe(-500);
  });

  it('ignores a start past the end', () => {
    expect(audioPositionMs(frames, 99, 10, 0)).toBe(600);
  });
});

describe('zip paths and names', () => {
  it('puts the clip under audio/ with a safe name', () => {
    expect(audioZipPath('Click track.mp3', 'audio/mpeg')).toBe('audio/Click_track.mp3');
    expect(audioZipPath('../../evil/beat.WAV', 'audio/wav')).toBe('audio/beat.wav');
  });

  it('adds an extension from the MIME type, and falls back to "track"', () => {
    expect(audioZipPath('song', 'audio/ogg')).toBe('audio/song.ogg');
    expect(audioZipPath(null, 'audio/mp4')).toBe('audio/track.m4a');
    expect(audioZipPath('???', '')).toBe('audio/track.audio');
  });

  it('guesses a MIME type from the extension', () => {
    expect(audioMimeFor('a.MP3')).toBe('audio/mpeg');
    expect(audioMimeFor('a.m4a')).toBe('audio/mp4');
    expect(audioMimeFor('a.txt')).toBe('');
  });

  it('formats clip lengths', () => {
    expect(formatClock(75.4)).toBe('1:15');
    expect(formatClock(9)).toBe('0:09');
    expect(formatClock(null)).toBe('');
    expect(formatClock(Number.NaN)).toBe('');
  });
});
