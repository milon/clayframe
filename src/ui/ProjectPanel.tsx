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
import { PanelSection } from './PanelSection';
import { TagsField } from './TagsField';

export function ProjectPanel() {
  const project = useStore(studio, (s) => s.project!);
  const persisted = useStore(studio, (s) => s.persisted);
  const stats = `${project.frames.length} frames · ${durationSeconds(project.frames, project.fps).toFixed(1)} s`;

  return (
    <>
      <PanelSection id="film" title="Film" summary={project.name || stats}>
        <label class="field">
          <span>Name</span>
          <input
            type="text"
            value={project.name}
            onChange={(e) => void updateProject({ name: (e.currentTarget as HTMLInputElement).value.trim() || 'Untitled' })}
          />
        </label>
        <div class="field">
          <span>Frames per second</span>
          <FpsField value={project.fps} onChange={(fps) => void updateProject({ fps })} />
        </div>
        <div class="field">
          <span>Aspect ratio</span>
          <AspectField value={project.aspect} onChange={(aspect) => void updateProject({ aspect })} />
        </div>
        <p class="muted panel-stat">
          {stats}
          {project.width && ` · ${project.width}×${project.height}`}
          {project.aspect !== 'match' && ` · ${ASPECT_LABELS[project.aspect]} mask`}
        </p>
        <div class="row panel-actions">
          <ImportButtons folderLabel="Add folder…" />
          <button type="button" onClick={() => openCard()}>Title card…</button>
        </div>
        {persisted === false && project.frames.length > 0 && (
          <p class="notice warn">The browser may clear this film when disk space runs low. Export a zip now and then as a backup.</p>
        )}
      </PanelSection>

      <PanelSection
        id="film-audio"
        title="Audio"
        defaultOpen={false}
        summary={project.audioName ?? 'None'}
      >
        <AudioField bare />
      </PanelSection>

      <PanelSection id="film-tags" title="Tags" defaultOpen={false} summary={project.tags.length ? project.tags.join(', ') : 'None'}>
        <TagsField tags={project.tags} />
      </PanelSection>

      <PanelSection id="film-notes" title="Notes" defaultOpen={false} summary={project.notes.trim() ? 'Has notes' : 'Empty'}>
        <NotesField key={project.id} value={project.notes} />
      </PanelSection>
    </>
  );
}
