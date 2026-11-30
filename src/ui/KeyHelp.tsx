import { useEffect, useRef } from 'preact/hooks';
import { useStore } from '../state/store';
import { toggleHelp, ui } from '../state/ui';
import { CheckIcon } from './icons';
import { helpGroups, type Shortcut } from './keys';

export function KeyHelp({ shortcuts }: { shortcuts: Shortcut[] }) {
  const open = useStore(ui, (s) => s.help);
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      class="dialog key-help"
      aria-labelledby="key-help-title"
      onCancel={(e) => {
        e.preventDefault();
        toggleHelp(false);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape' || e.key === '?') {
          e.preventDefault();
          toggleHelp(false);
        }
      }}
      onClick={(e) => {
        if (e.target === ref.current) toggleHelp(false);
      }}
    >
      <h2 id="key-help-title">Keyboard shortcuts</h2>
      <div class="key-groups">
        {helpGroups(shortcuts).map(({ group, rows }) => (
          <section key={group}>
            <h3>{group}</h3>
            <dl>
              {rows.map((r) => (
                <div key={r.label} class="key-row">
                  <dt>{r.keys.map((k, i) => <kbd key={i}>{k}</kbd>)}</dt>
                  <dd>{r.label}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
      <div class="row dialog-actions">
        <button class="primary" onClick={() => toggleHelp(false)}>
          <CheckIcon />
          Close
        </button>
      </div>
    </dialog>
  );
}
