import { useEffect, useRef } from 'preact/hooks';
import { ASPECT_LABELS } from '../model/aspect';
import { durationSeconds, frameCount } from '../model/timeline';
import { framesCrop } from '../export/manifest';
import { gifWarning } from '../export/gifplan';
import { exportSize, SIZE_LABELS, type SizePreset } from '../export/size';
import {
  audioNote, cancelExport, closeExport, downloadExport, exporter, formatAvailable, runExport, shareExport, type ExportFormat,
} from '../state/exporter';
import { settings } from '../state/settings';
import { useStore } from '../state/store';
import { studio } from '../state/studio';
import { view } from '../state/view';
import { CheckIcon, DownloadIcon, ExportIcon, ShareIcon, XIcon } from './icons';

const FORMATS: { id: ExportFormat; label: string; hint: string }[] = [
  { id: 'mp4', label: 'MP4 video', hint: 'H.264, plays everywhere. Encodes faster than real time.' },
  { id: 'webm', label: 'WebM video', hint: 'Recorded in real time, so it takes as long as the film. Keep this tab in front.' },
  { id: 'gif', label: 'Animated GIF', hint: 'Loops forever, 256 colors, no sound. Best for short clips; try 480p.' },
  { id: 'webp', label: 'Animated WebP', hint: 'Smaller than GIF, loops forever, no sound. Best for short clips; try 480p.' },
  { id: 'zip', label: 'Image sequence (zip)', hint: 'Full-size JPEGs plus project.json. Also a backup you can import later.' },
  { id: 'folder', label: 'Image sequence (folder)', hint: 'The same files written straight into a folder you pick. No unzipping.' },
];

export function ExportDialog() {
  const s = useStore(exporter, (x) => x);
  const project = useStore(studio, (x) => x.project);
  const watermark = useStore(settings, (x) => x.watermark);
  const keyed = useStore(view, (x) => x.chroma);
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (s.open && !d.open) d.showModal();
    if (!s.open && d.open) d.close();
  }, [s.open]);

  if (!project) return null;
  const sized = project.width && project.height
    ? exportSize(project.width, project.height, s.size, project.aspect, project.cropX, project.cropY)
    : null;
  const crop = framesCrop(project);
  const video = s.format === 'mp4' || s.format === 'webm' || s.format === 'gif' || s.format === 'webp';
  const gifLong = s.format === 'gif' || s.format === 'webp' ? gifWarning(frameCount(project.frames)) : null;

  if (s.shareable || s.saved) {
    return (
      <dialog ref={ref} class="dialog" onCancel={(e) => { e.preventDefault(); closeExport(); }}>
        <h2>Export “{project.name}”</h2>
        <p class="notice ok">
          Saved {s.saved ?? s.shareable?.name}.{s.shareable && ' Share it from here or download it again.'}
        </p>
        {s.warning && <p class="notice warn">{s.warning}</p>}
        {s.error && <p class="notice error">{s.error}</p>}
        <div class="row dialog-actions">
          <button onClick={closeExport}>
            <CheckIcon />
            Done
          </button>
          {s.shareable && (
            <button onClick={downloadExport}>
              <DownloadIcon />
              Download
            </button>
          )}
          {s.shareable && (
            <button class="primary" onClick={() => void shareExport()}>
              <ShareIcon />
              Share
            </button>
          )}
        </div>
      </dialog>
    );
  }
  const audioWarning = audioNote(s.format, project.audioId !== null);

  return (
    <dialog
      ref={ref}
      class="dialog"
      onCancel={(e) => {
        e.preventDefault();
        closeExport();
      }}
    >
      <h2>Export “{project.name}”</h2>
      <p class="muted">
        {project.frames.length} frames · {durationSeconds(project.frames, project.fps).toFixed(1)} s at {project.fps} fps
        {project.aspect !== 'match' && ` · ${ASPECT_LABELS[project.aspect]}`}
      </p>

      <fieldset disabled={s.running}>
        <legend>Format</legend>
        {FORMATS.map((f) => {
          const available = formatAvailable(f.id);
          return (
            <label key={f.id} class={`choice${available ? '' : ' unavailable'}`}>
              <input
                type="radio" name="format" disabled={!available}
                checked={s.format === f.id} onChange={() => exporter.set({ format: f.id })}
              />
              <span>
                <strong>{f.label}</strong><br />
                <span class="muted">{available ? f.hint : 'Not supported in this browser.'}</span>
              </span>
            </label>
          );
        })}
      </fieldset>

      {s.format === 'zip' || s.format === 'folder' ? (
        <fieldset disabled={s.running}>
          <legend>Frames</legend>
          <label class="choice">
            <input type="checkbox" checked={s.expandHolds} onChange={() => exporter.set({ expandHolds: !s.expandHolds })} />
            <span>
              <strong>Expand holds</strong><br />
              <span class="muted">
                {s.expandHolds
                  ? 'One numbered file per frame of film, ready for any video editor.'
                  : 'Each shot stored once; project.json keeps order and holds. Best for backups.'}
              </span>
            </span>
          </label>
          <div class="row">
            <label class="check">
              <input type="radio" name="crop" checked={!s.cropFrames || !crop} onChange={() => exporter.set({ cropFrames: false })} />
              Full frames
            </label>
            <label class={`check${crop ? '' : ' unavailable'}`}>
              <input
                type="radio" name="crop" disabled={!crop}
                checked={s.cropFrames && !!crop} onChange={() => exporter.set({ cropFrames: true })}
              />
              Cropped to aspect
            </label>
          </div>
          <p class="muted">
            {s.cropFrames && crop
              ? `JPEGs cut to the ${ASPECT_LABELS[project.aspect]} mask at ${crop.width}×${crop.height}, no scaling.`
              : `Every frame at its full ${project.width}×${project.height} size.`}
            {!crop && ' Frames already match the aspect, so there is nothing to crop.'}
          </p>
        </fieldset>
      ) : (
        <fieldset disabled={s.running}>
          <legend>Size</legend>
          <div class="row">
            {(Object.keys(SIZE_LABELS) as SizePreset[]).map((p) => (
              <label key={p} class="check">
                <input type="radio" name="size" checked={s.size === p} onChange={() => exporter.set({ size: p })} />
                {SIZE_LABELS[p]}
              </label>
            ))}
          </div>
          {sized && (
            <p class="muted">
              {sized.width}×{sized.height}
              {project.aspect !== 'match' && ' (cropped to aspect)'}
            </p>
          )}
          <p class="muted">Watermark: {watermark ? 'on' : 'off'} (change in Settings)</p>
          <p class="muted">Chroma key: {keyed ? 'on, keyed areas export black' : 'off'} (change in View)</p>
        </fieldset>
      )}
      {video && project.aspect !== 'match' && (
        <p class="muted">Video and GIF export crop to the {ASPECT_LABELS[project.aspect]} mask.</p>
      )}

      {gifLong && <p class="notice warn">{gifLong}</p>}
      {audioWarning && <p class="notice warn">{audioWarning}</p>}

      {s.running && <progress max={s.total} value={s.done} />}
      {s.error && <p class="notice error">{s.error}</p>}

      <div class="row dialog-actions">
        {s.running ? (
          <button onClick={cancelExport}>
            <XIcon />
            Cancel
          </button>
        ) : (
          <>
            <button onClick={closeExport}>
              <XIcon />
              Close
            </button>
            <button class="primary" disabled={project.frames.length === 0} onClick={() => void runExport()}>
              <ExportIcon />
              Export
            </button>
          </>
        )}
      </div>
    </dialog>
  );
}
