import { describe, expect, it } from 'vitest';
import { filterCacheKey, filterCss, isFrameFilter, normalizeFilter } from './filter';

describe('normalizeFilter', () => {
  it('keeps known filters and defaults unknown to none', () => {
    expect(normalizeFilter('warm')).toBe('warm');
    expect(normalizeFilter('none')).toBe('none');
    expect(normalizeFilter(undefined)).toBe('none');
    expect(normalizeFilter('nope')).toBe('none');
  });
});

describe('isFrameFilter', () => {
  it('accepts only the shipped presets', () => {
    expect(isFrameFilter('vivid')).toBe(true);
    expect(isFrameFilter('blur')).toBe(false);
  });
});

describe('filterCss', () => {
  it('returns none for the passthrough preset', () => {
    expect(filterCss('none')).toBe('none');
  });

  it('returns a non-empty filter for every look', () => {
    expect(filterCss('mono')).toContain('grayscale');
    expect(filterCss('sepia')).toContain('sepia');
  });
});

describe('filterCacheKey', () => {
  it('keeps bare ids for none and suffixes others', () => {
    expect(filterCacheKey('a')).toBe('a');
    expect(filterCacheKey('a', 'none')).toBe('a');
    expect(filterCacheKey('a', 'mono')).toBe('a:mono');
  });
});
