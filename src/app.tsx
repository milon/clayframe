import { useEffect, useState } from 'preact/hooks';
import { releaseCamera } from './state/camera';
import { useStore } from './state/store';
import { closeProject, lastProjectId, openProject, studio } from './state/studio';
import { exporter, openExport } from './state/exporter';
import { importer } from './state/importer';
import { toggleTheme, theme } from './state/theme';
import { toggleAbout, toggleHelp, toggleSettings, ui } from './state/ui';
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
  const announcement = useStore(ui, (s) => s.announcement);
  const exporting = useStore(exporter, (s) => s.running);
  const importing = useStore(importer, (s) => s.running);
  const resolvedTheme = useStore(theme, (s) => s.resolved);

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
            <span>{project.name}</span>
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
