import { useEffect, useRef, useState } from 'preact/hooks';
import { updateProject } from '../state/studio';

const SAVE_DELAY_MS = 600;

/** Free-text film notes. Saves shortly after typing stops, and on blur or leaving the film. */
export function NotesField({ value }: { value: string }) {
  const [text, setText] = useState(value);
  const dirty = useRef(false);
  const latest = useRef(text);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const flush = () => {
    clearTimeout(timer.current);
    if (!dirty.current) return;
    dirty.current = false;
    void updateProject({ notes: latest.current });
  };

  // Pick up changes made elsewhere (another film opened) unless the user is mid-edit.
  useEffect(() => {
    if (!dirty.current && value !== latest.current) {
      latest.current = value;
      setText(value);
    }
  }, [value]);

  useEffect(() => flush, []);

  return (
    <textarea
      class="notes"
      rows={5}
      value={text}
      placeholder="Shot list, lighting reminders…"
      onInput={(e) => {
        const next = (e.currentTarget as HTMLTextAreaElement).value;
        latest.current = next;
        dirty.current = true;
        setText(next);
        clearTimeout(timer.current);
        timer.current = setTimeout(flush, SAVE_DELAY_MS);
      }}
      onBlur={flush}
    />
  );
}
