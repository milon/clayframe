import 'fake-indexeddb/auto';
import { openDB } from 'idb';
import { describe, expect, it } from 'vitest';

describe('IndexedDB upgrade from v1', () => {
  it('adds the audio store and keeps old films readable with audio defaults', async () => {
    const old = await openDB('clayframe', 1, {
      upgrade(d) {
        d.createObjectStore('projects', { keyPath: 'id' });
        d.createObjectStore('frames', { keyPath: 'id' }).createIndex('byProject', 'projectId');
        d.createObjectStore('thumbs', { keyPath: 'id' });
      },
    });
    await old.put('projects', {
      id: 'legacy', name: 'Legacy', fps: 12, aspect: 'match', width: 4, height: 2,
      frames: [{ id: 'f1', hold: 1 }], createdAt: 1, updatedAt: 1,
    });
    await old.put('frames', { id: 'f1', projectId: 'legacy', image: new Blob(['f1']), width: 4, height: 2, createdAt: 1 });
    old.close();

    const { getProject, getImage, saveAudio, getAudio, countFrames } = await import('./db');
    const p = await getProject('legacy');
    expect(p).toMatchObject({
      name: 'Legacy', audioId: null, audioName: null, audioOffsetMs: 0, audioVolume: 1, audioLoop: false, notes: '', tags: [],
    });
    expect(await countFrames('legacy')).toBe(1);
    expect(await (await getImage('f1'))?.text()).toBe('f1');

    const id = await saveAudio('legacy', new Blob(['a']), 'audio/mpeg');
    expect((await getAudio(id))?.mime).toBe('audio/mpeg');

    // The upgrade wrote the defaults into the stored row, not just on read.
    const raw = await openDB('clayframe', 2);
    expect(await raw.get('projects', 'legacy')).toMatchObject({
      audioId: null, audioName: null, audioOffsetMs: 0, audioVolume: 1, audioLoop: false,
    });
    expect([...raw.objectStoreNames].sort()).toEqual(['audio', 'frames', 'projects', 'thumbs']);
    raw.close();
  });
});
