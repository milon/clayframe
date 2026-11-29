import { durationSeconds } from '../model/timeline';
import { useStore } from '../state/store';
import { studio, updateProject } from '../state/studio';
import { ImportButtons } from './ImportControls';
import { FPS_PRESETS } from './ProjectList';

export function ProjectPanel() {
  const project = useStore(studio, (s) => s.project!);
  const persisted = useStore(studio, (s) => s.persisted);

  return (
    <section class="panel">
      <h2>Film</h2>
      <label class="field">
        <span>Name</span>
        <input
          type="text"
          value={project.name}
          onChange={(e) => void updateProject({ name: (e.currentTarget as HTMLInputElement).value.trim() || 'Untitled' })}
        />
      </label>
      <label class="field">
        <span>Frames per second</span>
        <select value={project.fps} onChange={(e) => void updateProject({ fps: Number((e.currentTarget as HTMLSelectElement).value) })}>
          {[...new Set([...FPS_PRESETS, project.fps])].sort((a, b) => a - b).map((n) => (
            <option key={n} value={n}>{n} fps</option>
          ))}
        </select>
      </label>
      <p class="muted">
        {project.frames.length} frames · {durationSeconds(project.frames, project.fps).toFixed(1)} s
        {project.width && ` · ${project.width}×${project.height}`}
      </p>
      <ImportButtons folderLabel="Add folder…" />
      {persisted === false && project.frames.length > 0 && (
        <p class="notice warn">The browser may clear this film when disk space runs low. Export a zip now and then as a backup.</p>
      )}
    </section>
  );
}
