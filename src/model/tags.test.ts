import { describe, expect, it } from 'vitest';
import { addTags, allTags, filterByTags, MAX_TAGS, MAX_TAG_LENGTH, normalizeTags, pruneSelected, removeTag } from './tags';

describe('normalizeTags', () => {
  it('trims, lowercases and de-duplicates', () => {
    expect(normalizeTags([' Clay ', 'clay', 'WALK  cycle'])).toEqual(['clay', 'walk cycle']);
  });
  it('drops non-strings and empties', () => {
    expect(normalizeTags(['a', 3, null, '', '  '])).toEqual(['a']);
  });
  it('treats missing or malformed values as no tags', () => {
    expect(normalizeTags(undefined)).toEqual([]);
    expect(normalizeTags({})).toEqual([]);
  });
  it('splits a comma separated string', () => {
    expect(normalizeTags('a, b ,,c')).toEqual(['a', 'b', 'c']);
  });
  it('caps tag length and count', () => {
    expect(normalizeTags(['x'.repeat(100)])[0]).toHaveLength(MAX_TAG_LENGTH);
    expect(normalizeTags(Array.from({ length: 50 }, (_, i) => `t${i}`))).toHaveLength(MAX_TAGS);
  });
});

describe('tag helpers', () => {
  it('adds typed tags without duplicates', () => {
    expect(addTags(['a'], 'B, a, c')).toEqual(['a', 'b', 'c']);
  });
  it('removes a tag', () => {
    expect(removeTag(['a', 'b'], 'a')).toEqual(['b']);
  });
  const films = [{ tags: ['clay', 'wip'] }, { tags: ['clay'] }, { tags: [] }];
  it('lists distinct tags sorted', () => {
    expect(allTags(films)).toEqual(['clay', 'wip']);
  });
  it('filters films by every selected tag', () => {
    expect(filterByTags(films, [])).toHaveLength(3);
    expect(filterByTags(films, ['clay'])).toHaveLength(2);
    expect(filterByTags(films, ['clay', 'wip'])).toHaveLength(1);
  });
  it('prunes tags that no longer exist', () => {
    expect(pruneSelected(['a', 'b'], ['b'])).toEqual(['b']);
  });
});
