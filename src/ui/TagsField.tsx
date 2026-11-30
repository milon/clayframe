import { useState } from 'preact/hooks';
import { addTags, MAX_TAG_LENGTH, MAX_TAGS, removeTag } from '../model/tags';
import { updateProject } from '../state/studio';

/** Edit a film's tags: type and press Enter or comma to add, click a tag to remove it. */
export function TagsField({ tags }: { tags: string[] }) {
  const [text, setText] = useState('');

  const commit = (input = text) => {
    setText('');
    if (!input.trim()) return;
    const next = addTags(tags, input);
    if (next.length !== tags.length) void updateProject({ tags: next });
  };

  return (
    <div class="tags-field">
      {tags.length > 0 && (
        <ul class="tag-list">
          {tags.map((t) => (
            <li key={t}>
              <button type="button" class="tag" title={`Remove "${t}"`} aria-label={`Remove tag ${t}`} onClick={() => void updateProject({ tags: removeTag(tags, t) })}>
                {t} ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <input
        type="text"
        value={text}
        maxLength={MAX_TAG_LENGTH}
        disabled={tags.length >= MAX_TAGS}
        placeholder={tags.length >= MAX_TAGS ? 'Tag limit reached' : 'Add a tag…'}
        onInput={(e) => {
          const v = (e.currentTarget as HTMLInputElement).value;
          if (v.includes(',')) commit(v);
          else setText(v);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            commit();
          }
        }}
        onBlur={() => commit()}
      />
    </div>
  );
}
