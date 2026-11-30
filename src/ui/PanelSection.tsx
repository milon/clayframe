import type { ComponentChildren, ComponentType } from 'preact';
import { useState } from 'preact/hooks';

const KEY = 'clayframe.panels';

function readOpen(id: string, fallback: boolean): boolean {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, boolean>;
    return typeof raw[id] === 'boolean' ? raw[id] : fallback;
  } catch {
    return fallback;
  }
}

function writeOpen(id: string, open: boolean): void {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, boolean>;
    localStorage.setItem(KEY, JSON.stringify({ ...raw, [id]: open }));
  } catch {
    // Ignore quota / private-mode failures.
  }
}

/** A sidebar block that can fold closed. Open state is remembered per `id`. */
export function PanelSection({
  id,
  title,
  icon: Icon,
  defaultOpen = true,
  summary,
  children,
}: {
  id: string;
  title: string;
  icon?: ComponentType;
  defaultOpen?: boolean;
  /** Shown on the header when the section is closed. */
  summary?: string;
  children: ComponentChildren;
}) {
  const [open, setOpen] = useState(() => readOpen(id, defaultOpen));

  const toggle = () => {
    const next = !open;
    setOpen(next);
    writeOpen(id, next);
  };

  return (
    <section class={`panel-section${open ? ' is-open' : ''}`}>
      <button type="button" class="panel-toggle" aria-expanded={open} onClick={toggle}>
        {Icon && <Icon />}
        <span class="panel-toggle-text">
          <span class="panel-title">{title}</span>
          {!open && summary && <span class="panel-summary">{summary}</span>}
        </span>
        <span class="panel-chevron" aria-hidden="true" />
      </button>
      {open && <div class="panel-body">{children}</div>}
    </section>
  );
}
