import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { QUALITY_PRESETS, playShutter, settings } from '../state/settings';
import { setTheme, theme, type ThemeChoice } from '../state/theme';
import { useStore } from '../state/store';
import { studio } from '../state/studio';
import { toggleSettings, ui } from '../state/ui';
import { backupAllToFolder } from '../state/backup';
import { ensurePersistent, formatBytes, isPersisted, storageUsage } from '../storage/persist';
import { folderExportSupported } from '../export/folder';
import { AspectField } from './AspectField';
import { FpsField } from './FpsField';
import { CheckIcon, FolderIcon, LockIcon, MoonIcon, SunIcon, SystemIcon } from './icons';

const THEME_OPTIONS: { id: ThemeChoice; label: string; title: string; icon: () => ComponentChildren }[] = [
  { id: 'system', label: 'Auto', title: 'Match device', icon: SystemIcon },
  { id: 'light', label: 'Light', title: 'Light', icon: SunIcon },
  { id: 'dark', label: 'Dark', title: 'Dark', icon: MoonIcon },
];

interface Storage {
  used: number;
  quota: number;
  persisted: boolean | null;
}

export function SettingsDialog() {
  const open = useStore(ui, (s) => s.settings);
  const s = useStore(settings, (x) => x);
  const appearance = useStore(theme, (t) => t.choice);
  const ref = useRef<HTMLDialogElement>(null);
  const [storage, setStorage] = useState<Storage | null>(null);

  const measure = async () => {
    const [usage, persisted] = await Promise.all([storageUsage(), isPersisted()]);
    setStorage(usage ? { ...usage, persisted } : null);
  };

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      void measure();
    }
    if (!open && d.open) d.close();
  }, [open]);

  const keep = async () => {
    const persisted = await ensurePersistent();
    studio.set({ persisted });
    await measure();
  };

  const share = storage && storage.quota > 0 ? storage.used / storage.quota : 0;

  return (
    <dialog
      ref={ref}
      class="dialog"
      aria-labelledby="settings-title"
      onCancel={(e) => {
        e.preventDefault();
        toggleSettings(false);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          toggleSettings(false);
        }
      }}
    >
      <h2 id="settings-title">Settings</h2>

      <fieldset>
        <legend>Appearance</legend>
        <div class="segmented" role="group" aria-label="Appearance">
          {THEME_OPTIONS.map(({ id, label, title, icon: Icon }) => (
            <label key={id} class="segment" title={title}>
              <input
                class="sr-only"
                type="radio"
                name="theme"
                checked={appearance === id}
                onChange={() => setTheme(id)}
              />
              <span class="segment-body">
                <Icon />
                {label}
              </span>
            </label>
          ))}
        </div>
        <label class="check">
          <input
            type="checkbox"
            checked={s.simpleStudio}
            onChange={() => settings.set({ simpleStudio: !s.simpleStudio })}
          />
          Simple studio
        </label>
        <p class="muted">Hides advanced tools. Great for kids.</p>
      </fieldset>

      <fieldset>
        <legend>New films</legend>
        {/* div, not label: shared label would activate the first fps/aspect preset on tap. */}
        <div class="field">
          <span>Frames per second</span>
          <FpsField value={s.defaultFps} onChange={(defaultFps) => settings.set({ defaultFps })} />
        </div>
        <div class="field">
          <span>Aspect ratio</span>
          <AspectField value={s.defaultAspect} onChange={(defaultAspect) => settings.set({ defaultAspect })} />
        </div>
      </fieldset>

      <fieldset>
        <legend>Frames</legend>
        <label class="field">
          <span>JPEG quality for captures and imports</span>
          <select value={s.quality} onChange={(e) => settings.set({ quality: Number((e.currentTarget as HTMLSelectElement).value) })}>
            {[...QUALITY_PRESETS, ...(QUALITY_PRESETS.some((q) => q.value === s.quality) ? [] : [{ value: s.quality, label: 'Custom' }])].map((q) => (
              <option key={q.value} value={q.value}>{q.label} ({Math.round(q.value * 100)}%)</option>
            ))}
          </select>
        </label>
        <label class="check">
          <input
            type="checkbox" checked={s.shutterSound}
            onChange={() => {
              settings.set({ shutterSound: !s.shutterSound });
              playShutter();
            }}
          />
          Shutter sound
        </label>
        <label class="check">
          <input type="checkbox" checked={s.watermark} onChange={() => settings.set({ watermark: !s.watermark })} />
          Clayframe watermark on exports and playback
        </label>
      </fieldset>

      <fieldset>
        <legend>Storage</legend>
        {storage ? (
          <>
            <meter min={0} max={1} low={0.7} high={0.9} optimum={0} value={share} aria-label="Storage used" />
            <p class="muted">
              {formatBytes(storage.used)} used of {formatBytes(storage.quota)} available to this site
            </p>
            {storage.persisted ? (
              <p class="notice ok">Films are kept: the browser will not clear them to free space.</p>
            ) : (
              <div class="notice warn">
                <p>The browser may clear films when the disk runs low.</p>
                <button onClick={() => void keep()}>
                  <LockIcon />
                  Ask to keep them
                </button>
              </div>
            )}
          </>
        ) : (
          <p class="muted">This browser does not report storage use.</p>
        )}
        <p class="muted">Films live only in this browser. Export a zip to back one up.</p>
        {folderExportSupported() && (
          <button type="button" onClick={() => void backupAllToFolder()}>
            <FolderIcon />
            Backup all films to a folder…
          </button>
        )}
      </fieldset>

      <div class="row dialog-actions">
        <button class="primary" onClick={() => toggleSettings(false)}>
          <CheckIcon />
          Done
        </button>
      </div>
    </dialog>
  );
}
