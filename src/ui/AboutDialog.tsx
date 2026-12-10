import { useEffect, useRef, useState } from 'preact/hooks';
import { version } from '../../package.json';
import { linkedInShareUrl, SHARE_TEXT, SHARE_TITLE, SITE_URL, xShareUrl } from '../model/share';
import { needsIosInstallHint, promptInstall, pwa } from '../state/pwa';
import { useStore } from '../state/store';
import { toggleAbout, ui } from '../state/ui';
import { startTour } from '../state/tour';
import { CheckIcon, CopyIcon, GitHubIcon, InstallIcon, LinkedInIcon, ShareIcon, XLogoIcon } from './icons';
import { SiteFooter } from './SiteFooter';

const REPO = 'https://github.com/milon/clayframe';

function openShare(url: string): void {
  window.open(url, '_blank', 'noopener,noreferrer');
}

export function AboutDialog() {
  const open = useStore(ui, (s) => s.about);
  const canInstall = useStore(pwa, (s) => s.canInstall);
  const standalone = useStore(pwa, (s) => s.standalone);
  const ref = useRef<HTMLDialogElement>(null);
  const iosHint = needsIosInstallHint();
  const [copied, setCopied] = useState(false);
  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(id);
  }, [copied]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(SITE_URL);
      setCopied(true);
    } catch {
      // Clipboard can be blocked (insecure context, permissions); fall back to a prompt.
      window.prompt('Copy this link', SITE_URL);
    }
  };

  const nativeShare = async () => {
    try {
      await navigator.share({ title: SHARE_TITLE, text: SHARE_TEXT, url: SITE_URL });
    } catch {
      // Dismissing the system share sheet rejects; nothing to do.
    }
  };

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
        Make stop-motion movies in your browser — snap a pose, move it a little, snap again.
      </p>
      <p class="muted">
        Films stay on this device. Nothing is uploaded. Export a zip or video when you want a
        backup or a finished file.
      </p>
      <p class="muted">Version {version} · Created by Nuruzzamn Milon</p>
      <SiteFooter />
      <p>
        <a class="about-link" href={REPO} target="_blank" rel="noopener noreferrer">
          <GitHubIcon />
          Source on GitHub
        </a>
      </p>
      <fieldset>
        <legend>Share</legend>
        <div class="row share-actions">
          {canNativeShare && (
            <button type="button" onClick={() => void nativeShare()}>
              <ShareIcon />
              Share…
            </button>
          )}
          <button type="button" onClick={() => openShare(xShareUrl())}>
            <XLogoIcon />
            Post on X
          </button>
          <button type="button" onClick={() => openShare(linkedInShareUrl())}>
            <LinkedInIcon />
            LinkedIn
          </button>
          <button type="button" onClick={() => void copyLink()}>
            {copied ? <CheckIcon /> : <CopyIcon />}
            {copied ? 'Copied' : 'Copy link'}
          </button>
        </div>
      </fieldset>
      {!standalone && (
        <fieldset>
          <legend>Install</legend>
          {canInstall ? (
            <button type="button" class="primary" onClick={() => void promptInstall()}>
              <InstallIcon />
              Install Clayframe
            </button>
          ) : iosHint ? (
            <p class="muted">On iPhone: Share → Add to Home Screen.</p>
          ) : (
            <p class="muted">Install from the browser menu when the option appears, after you’ve used the site a bit.</p>
          )}
        </fieldset>
      )}
      <div class="row dialog-actions">
        <button
          type="button"
          onClick={() => {
            toggleAbout(false);
            startTour();
          }}
        >
          Take the tour
        </button>
        <button class="primary" onClick={() => toggleAbout(false)}>
          <CheckIcon />
          Close
        </button>
      </div>
    </dialog>
  );
}
