import { useEffect, useState } from 'preact/hooks';
import { releaseCamera } from './state/camera';
import { useStore } from './state/store';
import { closeProject, lastProjectId, openAdjacentProject, openProject, studio } from './state/studio';
import { exporter, openExport } from './state/exporter';
import { importer } from './state/importer';
import { toggleTheme, theme } from './state/theme';
import { toggleAbout, toggleHelp, toggleSettings, ui } from './state/ui';
import { listProjects } from './storage/db';
import { AboutDialog } from './ui/AboutDialog';
import { CardDialog } from './ui/CardDialog';
import { ExportDialog } from './ui/ExportDialog';
import {
  AboutIcon, ExportIcon, FilmsIcon, KeyboardIcon, MoonIcon, SettingsIcon, SunIcon,
} from './ui/icons';
import { ImportStatus } from './ui/ImportControls';
import { ProjectList } from './ui/ProjectList';
import { Onboarding } from './ui/Onboarding';
import { OfflineBadge, PwaToast } from './ui/PwaStatus';
import { SettingsDialog } from './ui/SettingsDialog';
import { Studio } from './ui/Studio';
import { TopbarMenu } from './ui/TopbarMenu';

export function App() {
  const project = useStore(studio, (s) => s.project);
  const [ready, setReady] = useState(false);
  const [filmCount, setFilmCount] = useState(0);
  const announcement = useStore(ui, (s) => s.announcement);
  const exporting = useStore(exporter, (s) => s.running);
  const importing = useStore(importer, (s) => s.running);
  const resolvedTheme = useStore(theme, (s) => s.resolved);

  useEffect(() => {
    if (!project) {
      setFilmCount(0);
      return;
    }
    void listProjects().then((list) => setFilmCount(list.length));
  }, [project?.id]);

  useEffect(() => {
    if (!exporting && !importing) return;
    const guard = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', guard);
    return () => window.removeEventListener('beforeunload', guard);
  }, [exporting, importing]);

  useEffect(() => {
    const last = lastProjectId();
    void (last ? openProject(last) : Promise.resolve(false)).finally(() => setReady(true));
  }, []);

  const back = () => {
    releaseCamera();
    closeProject();
  };

  return (
    <main class="app">
      <header class="topbar">
        <div class="brand-lockup">
          <img
            class="brand-mark"
            src={resolvedTheme === 'light' ? '/mark-light.svg' : '/mark-dark.svg'}
            width={28}
            height={28}
            alt=""
          />
          <h1 class="brand">Clayframe</h1>
        </div>
        {project && (
          <>
            <span class="muted">/</span>
            <span class="film-name">{project.name}</span>
            {filmCount > 1 && (
              <div class="film-switch topbar-desktop-actions" role="group" aria-label="Switch film">
                <button
                  class="icon"
                  aria-label="Previous film"
                  data-tooltip="Previous film"
                  onClick={() => { releaseCamera(); void openAdjacentProject(-1); }}
                >
                  <ChevronLeftIcon />
                </button>
                <button
                  class="icon"
                  aria-label="Next film"
                  data-tooltip="Next film"
                  onClick={() => { releaseCamera(); void openAdjacentProject(1); }}
                >
                  <ChevronRightIcon />
                </button>
              </div>
            )}
          </>
        )}
        <span class="spacer" />
        <OfflineBadge />
        <div class="topbar-desktop-actions">
          <button
            class="icon"
            aria-pressed={resolvedTheme === 'dark'}
            aria-label={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            data-tooltip={resolvedTheme === 'dark' ? 'Light mode' : 'Dark mode'}
            onClick={toggleTheme}
          >
            {resolvedTheme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </button>
          <button
            class="icon"
            aria-label="Settings"
            data-tooltip="Settings"
            onClick={() => toggleSettings(true)}
          >
            <SettingsIcon />
          </button>
          <button
            class="icon"
            aria-label="About"
            data-tooltip="About"
            onClick={() => toggleAbout(true)}
          >
            <AboutIcon />
          </button>
          {project && (
            <>
              <button
                class="icon"
                aria-label="Keyboard shortcuts"
                data-tooltip="Keyboard shortcuts (?)"
                onClick={() => toggleHelp(true)}
              >
                <KeyboardIcon />
              </button>
              <button
                class="icon primary"
                disabled={project.frames.length === 0}
                aria-label="Export"
                data-tooltip="Export…"
                onClick={() => openExport()}
              >
                <ExportIcon />
              </button>
              <button
                class="icon"
                aria-label="All films"
                data-tooltip="All films"
                onClick={back}
              >
                <FilmsIcon />
              </button>
            </>
          )}
        </div>
        <TopbarMenu onBack={back} />
      </header>
      {ready && (project ? <Studio key={project.id} /> : <ProjectList />)}
      {ready && project && <Onboarding />}
      <ImportStatus />
      <ExportDialog />
      <CardDialog />
      <PwaToast />
      <SettingsDialog />
      <AboutDialog />
      <p class="sr-only" aria-live="polite" aria-atomic="true">{announcement}</p>
    </main>
  );
}

function ChevronLeftIcon() {
  return (
    <svg class="icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}

function ChevronRightIcon() {
  return (
    <svg class="icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}
