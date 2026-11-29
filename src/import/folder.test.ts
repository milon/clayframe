import { describe, expect, it } from 'vitest';
import { folderName, sortImages } from './folder';

function file(path: string, type = ''): File {
  const f = new File(['x'], path.split('/').pop()!, { type });
  Object.defineProperty(f, 'webkitRelativePath', { value: path });
  return f;
}

describe('sortImages', () => {
  it('sorts numerically and drops non-images', () => {
    const out = sortImages([
      file('walk/frame_10.jpg'),
      file('walk/frame_2.jpg'),
      file('walk/notes.txt', 'text/plain'),
      file('walk/frame_1.PNG'),
    ]);
    expect(out.map((f) => f.name)).toEqual(['frame_1.PNG', 'frame_2.jpg', 'frame_10.jpg']);
  });

  it('keeps sub-folders together in order', () => {
    const out = sortImages([file('s/b/1.jpg'), file('s/a/2.jpg'), file('s/a/10.jpg')]);
    expect(out.map((f) => f.webkitRelativePath)).toEqual(['s/a/2.jpg', 's/a/10.jpg', 's/b/1.jpg']);
  });

  it('ignores hidden files such as ._ resource forks', () => {
    expect(sortImages([file('s/._1.jpg'), file('s/.thumbs/2.jpg'), file('s/3.jpg')]).map((f) => f.name)).toEqual(['3.jpg']);
  });

  it('accepts images by MIME type when the extension is unusual', () => {
    expect(sortImages([file('s/shot', 'image/jpeg')])).toHaveLength(1);
  });
});

describe('folderName', () => {
  it('uses the top folder', () => {
    expect(folderName([file('walk/frame_1.jpg')])).toBe('walk');
    expect(folderName([new File(['x'], 'loose.jpg')])).toBe('');
  });
});
