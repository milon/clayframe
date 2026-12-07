import { ASPECT_LABELS, cropSlack } from '../model/aspect';
import { openCard } from '../state/card';
import { durationSeconds } from '../model/timeline';
import { settings } from '../state/settings';
import { useStore } from '../state/store';
import { studio, updateProject } from '../state/studio';
import { AspectField } from './AspectField';
import { AudioField } from './AudioField';
import { FpsField } from './FpsField';
import { FilmsIcon, MusicIcon, NotesIcon, TagIcon, TypeIcon } from './icons';
import { ImportButtons } from './ImportControls';
import { NotesField } from './NotesField';
import { PanelSection } from './PanelSection';
import { TagsField } from './TagsField';

export function ProjectPanel() {
  const project = useStore(studio, (s) => s.project!);
  const persisted = useStore(studio, (s) => s.persisted);
  const simple = useStore(settings, (s) => s.simpleStudio);
  const stats = `${project.frames.length} frames · ${durationSeconds(project.frames, project.fps).toFixed(1)} s`;
  const slack = project.width && project.height
    ? cropSlack(project.width, project.height, project.aspect)
    : { x: 0, y: 0 };
  const canPanX = project.aspect !== 'match' && slack.x > 0;
  const canPanY = project.aspect !== 'match' && slack.y > 0;

  return (
    <>
      <PanelSection id="film" title="Film" icon={FilmsIcon} summary={project.name || stats}>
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
        {!simple && (canPanX || canPanY) && (
          <div class="field crop-position">
            <span>Frame section</span>
            <p class="muted">Drag the clear window on the stage, or nudge it here.</p>
            {canPanX && (
              <label class="crop-slider">
                <span>Left</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={project.cropX}
                  aria-label="Horizontal crop position"
                  onInput={(e) => void updateProject({ cropX: Number((e.currentTarget as HTMLInputElement).value) })}
                />
                <span>Right</span>
              </label>
            )}
            {canPanY && (
              <label class="crop-slider">
                <span>Top</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={project.cropY}
                  aria-label="Vertical crop position"
                  onInput={(e) => void updateProject({ cropY: Number((e.currentTarget as HTMLInputElement).value) })}
                />
                <span>Bottom</span>
              </label>
            )}
          </div>
        )}
        <p class="muted panel-stat">
          {stats}
          {project.width && ` · ${project.width}×${project.height}`}
          {project.aspect !== 'match' && ` · ${ASPECT_LABELS[project.aspect]} mask`}
        </p>
        <div class="row panel-actions">
          <ImportButtons folderLabel="Add folder…" />
          <button type="button" onClick={() => openCard()}>
            <TypeIcon />
            Title card…
          </button>
        </div>
        {persisted === false && project.frames.length > 0 && (
          <p class="notice warn">The browser may clear this film when disk space runs low. Export a zip now and then as a backup.</p>
        )}
      </PanelSection>

      <PanelSection
        id="film-audio"
        title="Audio"
        icon={MusicIcon}
        defaultOpen={false}
        summary={project.audioName ?? 'None'}
      >
        <AudioField bare />
      </PanelSection>

      {!simple && (
        <>
          <PanelSection id="film-tags" title="Tags" icon={TagIcon} defaultOpen={false} summary={project.tags.length ? project.tags.join(', ') : 'None'}>
            <TagsField tags={project.tags} />
          </PanelSection>

          <PanelSection id="film-notes" title="Notes" icon={NotesIcon} defaultOpen={false} summary={project.notes.trim() ? 'Has notes' : 'Empty'}>
            <NotesField key={project.id} value={project.notes} />
          </PanelSection>
        </>
      )}
    </>
  );
}
