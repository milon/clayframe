export const MAX_TAGS = 12;
export const MAX_TAG_LENGTH = 24;

/**
 * Clean a tag list from storage, a manifest or user input: strings only,
 * trimmed, whitespace collapsed, lowercase, de-duplicated, length-capped.
 */
export function normalizeTags(value: unknown): string[] {
  const list = Array.isArray(value) ? value : typeof value === 'string' ? value.split(',') : [];
  const out: string[] = [];
  for (const item of list) {
    if (typeof item !== 'string') continue;
    const tag = item.replace(/\s+/g, ' ').trim().toLowerCase().slice(0, MAX_TAG_LENGTH).trim();
    if (tag && !out.includes(tag)) out.push(tag);
    if (out.length >= MAX_TAGS) break;
  }
  return out;
}

/** Add tags typed as free text (comma separated) to an existing list. */
export function addTags(tags: string[], input: string): string[] {
  return normalizeTags([...tags, ...input.split(',')]);
}

export function removeTag(tags: string[], tag: string): string[] {
  return tags.filter((t) => t !== tag);
}

/** Every distinct tag across films, sorted alphabetically. */
export function allTags(projects: { tags: string[] }[]): string[] {
  return [...new Set(projects.flatMap((p) => p.tags))].sort();
}

/** Films carrying every selected tag; no selection keeps them all. */
export function filterByTags<T extends { tags: string[] }>(projects: T[], selected: string[]): T[] {
  return selected.length === 0 ? projects : projects.filter((p) => selected.every((t) => p.tags.includes(t)));
}

/** Selected tags that still exist on some film. */
export function pruneSelected(selected: string[], available: string[]): string[] {
  return selected.filter((t) => available.includes(t));
}
