import { ASPECT_LABELS } from '../model/aspect';
import { openCard } from '../state/card';
import { durationSeconds } from '../model/timeline';
import { useStore } from '../state/store';
import { studio, updateProject } from '../state/studio';
import { AspectField } from './AspectField';
import { AudioField } from './AudioField';
import { FpsField } from './FpsField';
import { ImportButtons } from './ImportControls';
import { NotesField } from './NotesField';
import { TagsField } from './TagsField';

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
        <FpsField value={project.fps} onChange={(fps) => void updateProject({ fps })} />
      </label>
      <label class="field">
        <span>Aspect ratio</span>
        <AspectField value={project.aspect} onChange={(aspect) => void updateProject({ aspect })} />
      </label>
      <div class="field">
        <span>Tags</span>
        <TagsField tags={project.tags} />
      </div>
      <AudioField />
      <label class="field">
        <span>Notes</span>
        <NotesField key={project.id} value={project.notes} />
      </label>
      <p class="muted">
        {project.frames.length} frames · {durationSeconds(project.frames, project.fps).toFixed(1)} s
        {project.width && ` · ${project.width}×${project.height}`}
        {project.aspect !== 'match' && ` · ${ASPECT_LABELS[project.aspect]} mask`}
      </p>
      <ImportButtons folderLabel="Add folder…" />
      <button type="button" onClick={() => openCard()}>Title card…</button>
      {persisted === false && project.frames.length > 0 && (
        <p class="notice warn">The browser may clear this film when disk space runs low. Export a zip now and then as a backup.</p>
      )}
    </section>
  );
}
