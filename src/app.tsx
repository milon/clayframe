import { useEffect, useState } from 'preact/hooks';
import { releaseCamera } from './state/camera';
import { useStore } from './state/store';
import { closeProject, lastProjectId, openProject, studio } from './state/studio';
import { openExport } from './state/exporter';
import { toggleHelp, toggleSettings } from './state/ui';
import { ExportDialog } from './ui/ExportDialog';
import { ImportStatus } from './ui/ImportControls';
import { ProjectList } from './ui/ProjectList';
import { OfflineBadge, PwaToast } from './ui/PwaStatus';
import { SettingsDialog } from './ui/SettingsDialog';
import { Studio } from './ui/Studio';

export function App() {
  const project = useStore(studio, (s) => s.project);
  const [ready, setReady] = useState(false);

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
        <h1 class="brand">Clayframe</h1>
        {project && (
          <>
            <span class="muted">/</span>
            <span>{project.name}</span>
          </>
        )}
        <span class="spacer" />
        <OfflineBadge />
        <button title="Settings" onClick={() => toggleSettings(true)}>Settings</button>
        {project && (
          <>
            <button title="Keyboard shortcuts (?)" aria-label="Keyboard shortcuts" onClick={() => toggleHelp(true)}>Keys</button>
            <button class="primary" disabled={project.frames.length === 0} onClick={() => openExport()}>Export…</button>
            <button onClick={back}>All films</button>
          </>
        )}
      </header>
      {ready && (project ? <Studio key={project.id} /> : <ProjectList />)}
      <ImportStatus />
      <ExportDialog />
      <PwaToast />
      <SettingsDialog />
    </main>
  );
}
