import { useEffect, useRef, useState } from 'preact/hooks';
import { openExport } from '../state/exporter';
import { useStore } from '../state/store';
import { studio } from '../state/studio';
import { theme, toggleTheme } from '../state/theme';
import { toggleAbout, toggleHelp, toggleSettings } from '../state/ui';
import {
  AboutIcon, ExportIcon, FilmsIcon, KeyboardIcon, MoonIcon, SettingsIcon, SunIcon,
} from './icons';

/** Phone topbar: primary actions stay visible; the rest live in a ⋯ menu. */
export function TopbarMenu({ onBack }: { onBack: () => void }) {
  const project = useStore(studio, (s) => s.project);
  const resolvedTheme = useStore(theme, (s) => s.resolved);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('pointerdown', onPointer);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onPointer);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const run = (fn: () => void) => {
    setOpen(false);
    fn();
  };

  return (
    <div class="topbar-mobile-actions" ref={root}>
      {project && (
        <>
          <button
            class="icon primary"
            disabled={project.frames.length === 0}
            aria-label="Export"
            onClick={() => openExport()}
          >
            <ExportIcon />
          </button>
          <button class="icon" aria-label="All films" onClick={onBack}>
            <FilmsIcon />
          </button>
        </>
      )}
      <button
        class="icon"
        aria-label="More"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((v) => !v)}
      >
        <MoreIcon />
      </button>
      {open && (
        <div class="topbar-menu" role="menu">
          <button
            type="button"
            role="menuitem"
            onClick={() => run(toggleTheme)}
          >
            {resolvedTheme === 'dark' ? <SunIcon /> : <MoonIcon />}
            {resolvedTheme === 'dark' ? 'Light mode' : 'Dark mode'}
          </button>
          <button type="button" role="menuitem" onClick={() => run(() => toggleSettings(true))}>
            <SettingsIcon />
            Settings
          </button>
          <button type="button" role="menuitem" onClick={() => run(() => toggleAbout(true))}>
            <AboutIcon />
            About
          </button>
          {project && (
            <button type="button" role="menuitem" onClick={() => run(() => toggleHelp(true))}>
              <KeyboardIcon />
              Shortcuts
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function MoreIcon() {
  return (
    <svg class="icon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
      <circle cx="5" cy="12" r="2" />
      <circle cx="12" cy="12" r="2" />
      <circle cx="19" cy="12" r="2" />
    </svg>
  );
}
