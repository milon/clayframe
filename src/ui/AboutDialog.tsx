import { useEffect, useRef } from 'preact/hooks';
import { version } from '../../package.json';
import { useStore } from '../state/store';
import { toggleAbout, ui } from '../state/ui';
import { GitHubIcon } from './icons';

const REPO = 'https://github.com/milon/clayframe';

export function AboutDialog() {
  const open = useStore(ui, (s) => s.about);
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      class="dialog"
      aria-labelledby="about-title"
      onCancel={(e) => {
        e.preventDefault();
        toggleAbout(false);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          toggleAbout(false);
        }
      }}
      onClick={(e) => {
        if (e.target === ref.current) toggleAbout(false);
      }}
    >
      <h2 id="about-title">About Clayframe</h2>
      <p>
        Offline stop-motion studio in the browser. Shoot with a webcam and onion skinning,
        or turn a folder of images into an animation.
      </p>
      <p class="muted">
        Films stay on this device in IndexedDB. Nothing is uploaded. Export a zip or video when
        you want a backup or a finished file.
      </p>
      <p class="muted">Version {version} · Created by Nuruzzamn Milon</p>
      <p>
        <a class="about-link" href={REPO} target="_blank" rel="noopener noreferrer">
          <GitHubIcon />
          Source on GitHub
        </a>
      </p>
      <div class="row dialog-actions">
        <button class="primary" onClick={() => toggleAbout(false)}>Close</button>
      </div>
    </dialog>
  );
}
