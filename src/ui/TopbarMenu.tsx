import { useEffect, useRef, useState } from 'preact/hooks';
import { openExport } from '../state/exporter';
import { useStore } from '../state/store';
import { openAdjacentProject, studio } from '../state/studio';
import { theme, toggleTheme } from '../state/theme';
import { toggleAbout, toggleHelp, toggleSettings } from '../state/ui';
import { listProjects } from '../storage/db';
import { releaseCamera } from '../state/camera';
import {
  AboutIcon, ExportIcon, FilmsIcon, KeyboardIcon, MoonIcon, SettingsIcon, SunIcon,
} from './icons';

/** Phone topbar: primary actions stay visible; the rest live in a ⋯ menu. */
export function TopbarMenu({ onBack }: { onBack: () => void }) {
  const project = useStore(studio, (s) => s.project);
  const resolvedTheme = useStore(theme, (s) => s.resolved);
  const [open, setOpen] = useState(false);
  const [filmCount, setFilmCount] = useState(0);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!project) {
      setFilmCount(0);
      return;
    }
    void listProjects().then((list) => setFilmCount(list.length));
  }, [project?.id]);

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

  const switchFilm = (delta: -1 | 1) => {
    releaseCamera();
    void openAdjacentProject(delta);
  };

  return (
    <div class="topbar-mobile-actions" ref={root}>
      {project && (
        <>
          {filmCount > 1 && (
            <div class="film-switch" role="group" aria-label="Switch film">
              <button class="icon" aria-label="Previous film" onClick={() => switchFilm(-1)}>
                <ChevronLeftIcon />
              </button>
              <button class="icon" aria-label="Next film" onClick={() => switchFilm(1)}>
                <ChevronRightIcon />
              </button>
            </div>
          )}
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

function ChevronLeftIcon() {
  return (
    <svg class="icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}

function ChevronRightIcon() {
  return (
    <svg class="icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
      <path d="m9 18 6-6-6-6" />
    </svg>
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
