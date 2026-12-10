import { useEffect, useRef, useState } from 'preact/hooks';
import type { AspectPreset } from '../model/aspect';
import { coverFrameId } from '../model/cover';
import { allTags, filterByTags, pruneSelected } from '../model/tags';
import { durationSeconds } from '../model/timeline';
import type { Project } from '../model/types';
import { createProject, deleteProject, duplicateProject, listProjects, saveProject } from '../storage/db';
import { useImageUrls } from '../state/images';
import { settings } from '../state/settings';
import { openProject } from '../state/studio';
import { AspectField } from './AspectField';
import { FpsField } from './FpsField';
import { CheckIcon, CopyIcon, PencilIcon, PlusIcon, TrashIcon, XIcon } from './icons';
import { DropTarget, ImportButtons } from './ImportControls';
import { SiteFooter } from './SiteFooter';

function phoneShell(): boolean {
  return document.documentElement.dataset.layout === 'phone'
    || window.matchMedia('(max-width: 720px)').matches;
}

export function ProjectList() {
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [name, setName] = useState('');
  const [fps, setFps] = useState(() => settings.get().defaultFps);
  const [aspect, setAspect] = useState<AspectPreset>(() => settings.get().defaultAspect);
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  const reload = () => void listProjects().then((list) => {
    setProjects(list);
    setSelectedTags((sel) => pruneSelected(sel, allTags(list)));
  });
  useEffect(reload, []);

  const tags = allTags(projects ?? []);
  const visible = filterByTags(projects ?? [], selectedTags);
  const empty = projects !== null && projects.length === 0;
  const sheetOpen = createOpen || empty;

  const create = async (e: Event) => {
    e.preventDefault();
    const p = await createProject(name.trim() || 'Untitled', fps, aspect);
    setCreateOpen(false);
    await openProject(p.id);
  };

  const openCreate = () => {
    if (phoneShell()) setCreateOpen(true);
    else document.getElementById('new-film')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
      <div class={`projects${empty ? ' is-empty' : ''}`}>
        <section class="project-grid" aria-label="Your films">
          <div class="project-grid-head">
            <h2>Your films</h2>
            {!empty && (
              <button type="button" class="project-new-link" onClick={openCreate}>
                <PlusIcon />
                New film
              </button>
            )}
          </div>
          {tags.length > 0 && (
            <div class="tag-filter" role="group" aria-label="Filter films by tag">
              {tags.map((t) => (
                <button
                  key={t}
                  type="button"
                  class={selectedTags.includes(t) ? 'tag active' : 'tag'}
                  aria-pressed={selectedTags.includes(t)}
                  onClick={() => setSelectedTags((sel) => (sel.includes(t) ? sel.filter((x) => x !== t) : [...sel, t]))}
                >
                  {t}
                </button>
              ))}
              {selectedTags.length > 0 && (
                <button type="button" class="tag clear" onClick={() => setSelectedTags([])}>
                  <XIcon />
                  Clear
                </button>
              )}
            </div>
          )}
          {projects === null && <p class="muted">Loading…</p>}
          {empty && <p class="muted project-empty-hint">No films yet — make one and start shooting!</p>}
          {projects && projects.length > 0 && visible.length === 0 && <p class="muted">No films match those tags.</p>}
          <div class="project-cards">
            {visible.map((p) => <ProjectCard key={p.id} project={p} onChange={reload} />)}
          </div>
        </section>

        {!empty && (
          <div class="new-film-dock">
            <button type="button" class="primary" onClick={openCreate}>
              <PlusIcon />
              New film
            </button>
          </div>
        )}

        {createOpen && !empty && (
          <button
            type="button"
            class="new-film-backdrop"
            aria-label="Close new film"
            onClick={() => setCreateOpen(false)}
          />
        )}

        <form
          id="new-film"
          class={`new-project panel${sheetOpen ? ' is-open' : ''}`}
          onSubmit={create}
        >
          <div class="new-project-head">
            <h2>New film</h2>
            {!empty && (
              <button type="button" class="new-project-close" onClick={() => setCreateOpen(false)}>
                <CheckIcon />
                Done
              </button>
            )}
          </div>
          <label class="field">
            <span>Name</span>
            <input type="text" value={name} placeholder="Untitled" onInput={(e) => setName((e.currentTarget as HTMLInputElement).value)} />
          </label>
          {/* div, not label: pills + number input must not share a label (taps jump to the first preset). */}
          <div class="field">
            <span>Frames per second</span>
            <FpsField value={fps} onChange={setFps} />
          </div>
          <div class="field">
            <span>Aspect ratio</span>
            <AspectField value={aspect} onChange={setAspect} />
          </div>

          <h2>From images</h2>
          <p class="muted">Pick a folder of stills, or drop one on this window. Files are ordered by name, so frame_2 comes before frame_10. A zip exported from Clayframe comes back as the same film.</p>
          <ImportButtons />

          <div class="row new-project-actions">
            <button class="primary" type="submit">
              <PlusIcon />
              Create
            </button>
          </div>
        </form>
        <SiteFooter />
      </div>
      <DropTarget hint="Drop a folder to make a film from it" />
    </>
  );
}

function ProjectCard({ project, onChange }: { project: Project; onChange: () => void }) {
  const cover = coverFrameId(project);
  const [thumb] = useImageUrls(cover ? [cover] : [], 'thumb');
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState(project.name);
  const [duplicating, setDuplicating] = useState(false);
  const nameInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!renaming) return;
    setDraft(project.name);
    const id = requestAnimationFrame(() => {
      nameInput.current?.focus();
      nameInput.current?.select();
    });
    return () => cancelAnimationFrame(id);
  }, [renaming, project.name]);

  const commitRename = async () => {
    const name = draft.trim() || 'Untitled';
    setRenaming(false);
    if (name === project.name) return;
    await saveProject({ ...project, name });
    onChange();
  };

  const duplicate = async () => {
    setDuplicating(true);
    try {
      await duplicateProject(project.id);
    } finally {
      setDuplicating(false);
    }
    onChange();
  };

  const remove = async () => {
    if (!confirm(`Delete "${project.name}" and all ${project.frames.length} frames? This cannot be undone.`)) return;
    await deleteProject(project.id);
    onChange();
  };

  return (
    <article class="project-card">
      <button class="project-open" onClick={() => void openProject(project.id)} aria-label={`Open ${project.name}`}>
        {thumb && <img src={thumb} alt="" />}
        {project.frames.length === 0 && <span class="muted">No frames</span>}
      </button>
      <div class="project-meta">
        {renaming ? (
          <input
            ref={nameInput}
            class="project-rename"
            type="text"
            aria-label="Film name"
            value={draft}
            onInput={(e) => setDraft((e.currentTarget as HTMLInputElement).value)}
            onBlur={() => void commitRename()}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                (e.currentTarget as HTMLInputElement).blur();
              }
              if (e.key === 'Escape') {
                e.preventDefault();
                setDraft(project.name);
                setRenaming(false);
              }
            }}
          />
        ) : (
          <strong>{project.name}</strong>
        )}
        <span class="muted">
          {project.frames.length} frames · {durationSeconds(project.frames, project.fps).toFixed(1)} s · {project.fps} fps
        </span>
        {project.tags.length > 0 && <span class="muted">{project.tags.map((t) => `#${t}`).join(' ')}</span>}
        <span class="muted">Edited {new Date(project.updatedAt).toLocaleString()}</span>
      </div>
      <div class="row">
        <button type="button" disabled={renaming} onClick={() => setRenaming(true)}>
          <PencilIcon />
          Rename
        </button>
        <button type="button" disabled={duplicating || renaming} onClick={() => void duplicate()}>
          <CopyIcon />
          {duplicating ? 'Duplicating…' : 'Duplicate'}
        </button>
        <button type="button" class="danger" disabled={renaming} onClick={() => void remove()}>
          <TrashIcon />
          Delete
        </button>
      </div>
    </article>
  );
}
