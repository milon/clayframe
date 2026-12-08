import { useEffect } from 'preact/hooks';
import { dismissTour, setTourStep, startTour, tour, tourUnseen } from '../state/tour';
import { useStore } from '../state/store';
import { studio } from '../state/studio';
import { CheckIcon, ChevronRightIcon, XIcon } from './icons';

export interface TourStep {
  id: string;
  /** Short label in the step nav and eyebrow. */
  label: string;
  title: string;
  body: string;
  bullets: string[];
  /** Optional keyboard hint shown under the bullets. */
  shortcut?: string;
  /** CSS illustration variant for the left pane. */
  visual: 'welcome' | 'camera' | 'onion' | 'timeline' | 'looks' | 'play' | 'interval' | 'audio' | 'export' | 'done';
}

export const TOUR_STEPS: TourStep[] = [
  {
    id: 'welcome',
    label: 'Welcome',
    title: 'Make stop-motion movies in your browser',
    body: 'Snap a pose, move it a little, snap again. Clayframe keeps every film on this device — nothing is uploaded, and once loaded it works offline.',
    bullets: [
      'Shoot with a webcam, or import a folder of stills',
      'Onion skin helps you line up the next pose',
      'Export a video, animated GIF, or a zip backup',
    ],
    visual: 'welcome',
  },
  {
    id: 'camera',
    label: 'Camera',
    title: 'Start the camera, then tap the shutter',
    body: 'The stage shows the live view. The big round button captures a frame — Space does the same from the keyboard.',
    bullets: [
      'Pick a camera in the Camera panel if you have more than one',
      'Lock focus and exposure when your camera allows it',
      'New shots land after the selected timeline frame',
    ],
    shortcut: 'Space capture',
    visual: 'camera',
  },
  {
    id: 'onion',
    label: 'Onion skin',
    title: 'Ghost the last shot so you can line up the next',
    body: 'Onion skin stacks earlier frames under the live view. Nudge your subject until it matches, then capture.',
    bullets: [
      'Toggle it with O, or from the View panel',
      'Add more ghost frames when the motion is big',
      'Turn opacity down if the live view feels crowded',
    ],
    shortcut: 'O onion',
    visual: 'onion',
  },
  {
    id: 'timeline',
    label: 'Timeline',
    title: 'Your film lives along the bottom',
    body: 'Each cell is a shot. Select one to insert after it, drag to reorder, and use the tools for hold, cover, duplicate or delete.',
    bullets: [
      'Hold (+) keeps a pose on screen longer',
      'Star sets the cover thumbnail on the home grid',
      'Shift-click or ⌘/Ctrl-click to edit a range',
    ],
    shortcut: 'D duplicate · ⌫ delete',
    visual: 'timeline',
  },
  {
    id: 'looks',
    label: 'Looks',
    title: 'Try a look without rewriting the JPEG',
    body: 'Mono, Sepia, Warm, Cool and friends sit above the timeline. Stored frames stay untouched — the look applies in preview and export.',
    bullets: [
      'Pick a frame, then choose a look',
      'Looks travel with zip import and export',
      'None clears the look on the selection',
    ],
    visual: 'looks',
  },
  {
    id: 'play',
    label: 'Playback',
    title: 'Play the film at its frame rate',
    body: 'Play runs the whole timeline. Last plays only the recent frames leading up to your insertion point — the useful check while you are animating.',
    bullets: [
      'Loop keeps the film repeating',
      'P or Enter toggles play and stop',
      'L plays the last stretch of frames',
    ],
    shortcut: 'P play · L last',
    visual: 'play',
  },
  {
    id: 'interval',
    label: 'Interval',
    title: 'Shoot on a timer when your hands are busy',
    body: 'Interval captures every few seconds while the camera is on — handy for timelapse or clay that needs both hands.',
    bullets: [
      'Pick 1s, 2s, 5s and friends in the Interval panel',
      'A countdown badge sits on the stage',
      'Press I to start or stop',
    ],
    shortcut: 'I interval',
    visual: 'interval',
  },
  {
    id: 'audio',
    label: 'Audio',
    title: 'Lay a soundtrack under the film',
    body: 'Add one audio bed in the Film panel. Scrub where the film should start in the track, and loop a short clip to fill a longer movie.',
    bullets: [
      'Volume and loop live next to the scrubber',
      'Sound plays in sync with playback',
      'MP4 export carries audio when the browser can encode AAC',
    ],
    visual: 'audio',
  },
  {
    id: 'export',
    label: 'Export',
    title: 'Take the film with you',
    body: 'Export opens from the top bar. Pick MP4, WebM, GIF, WebP, a zip of frames, or (in Chromium) a folder — then download or share.',
    bullets: [
      'Zip round-trips holds, looks, audio and notes',
      'Video export crops to the aspect mask',
      'Watermark is optional in Settings',
    ],
    visual: 'export',
  },
  {
    id: 'done',
    label: 'You’re set',
    title: 'Go make something',
    body: 'That is the loop: camera, capture, onion, play, export. Open this tour again anytime from About.',
    bullets: [
      'Simple studio in Settings hides advanced tools for kids',
      'Press ? for every keyboard shortcut',
      'Films stay in this browser until you export a backup',
    ],
    visual: 'done',
  },
];

/** Full-screen product tour, styled after a guided walkthrough with a visual pane and step copy. */
export function Tour() {
  const project = useStore(studio, (s) => s.project);
  const { open, step } = useStore(tour, (s) => s);

  // First time a film is opened, offer the walkthrough once.
  useEffect(() => {
    if (project && tourUnseen()) startTour();
  }, [project?.id]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      // Let focused buttons handle Enter/Space themselves so we don't double-advance.
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'BUTTON' || tag === 'A') return;
      if (e.key === 'Escape') {
        e.preventDefault();
        dismissTour();
      } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
        e.preventDefault();
        if (step >= TOUR_STEPS.length - 1) dismissTour();
        else setTourStep(step + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setTourStep(step - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, step]);

  if (!open) return null;

  const current = TOUR_STEPS[Math.min(step, TOUR_STEPS.length - 1)];
  const last = step >= TOUR_STEPS.length - 1;
  const first = step <= 0;

  return (
    <div
      class="tour"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tour-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) dismissTour();
      }}
    >
      <div class="tour-card">
        <nav class="tour-rail" aria-label="Tour steps">
          {TOUR_STEPS.map((s, i) => (
            <button
              key={s.id}
              type="button"
              class={i === step ? 'active' : i < step ? 'done' : ''}
              aria-current={i === step ? 'step' : undefined}
              onClick={() => setTourStep(i)}
            >
              <span class="tour-rail-num">{i + 1}</span>
              <span class="tour-rail-label">{s.label}</span>
            </button>
          ))}
        </nav>

        <div class="tour-body">
          <div class={`tour-visual tour-visual-${current.visual}`} aria-hidden="true">
            <TourVisual kind={current.visual} />
          </div>

          <div class="tour-copy">
            <p class="tour-eyebrow">
              <span>{current.label}</span>
              <span class="muted">{step + 1} / {TOUR_STEPS.length}</span>
            </p>
            <h2 id="tour-title">{current.title}</h2>
            <p class="tour-lead">{current.body}</p>
            <ul class="tour-bullets">
              {current.bullets.map((b) => <li key={b}>{b}</li>)}
            </ul>
            {current.shortcut && <p class="tour-shortcut muted">{current.shortcut}</p>}

            <div class="tour-progress" aria-hidden="true">
              {TOUR_STEPS.map((s, i) => (
                <span key={s.id} class={i <= step ? 'on' : ''} />
              ))}
            </div>

            <div class="tour-actions row">
              <button type="button" onClick={dismissTour}>
                <XIcon />
                Skip tour
              </button>
              <span class="spacer" />
              {!first && (
                <button type="button" onClick={() => setTourStep(step - 1)}>
                  Back
                </button>
              )}
              {last ? (
                <button type="button" class="primary" onClick={dismissTour}>
                  <CheckIcon />
                  Got it
                </button>
              ) : (
                <button type="button" class="primary" onClick={() => setTourStep(step + 1)}>
                  {first ? 'Show me' : 'Next'}
                  <ChevronRightIcon />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TourVisual({ kind }: { kind: TourStep['visual'] }) {
  switch (kind) {
    case 'welcome':
      return (
        <div class="tv-welcome">
          <div class="tv-stage">
            <div class="tv-blob tv-blob-a" />
            <div class="tv-blob tv-blob-b" />
            <span class="tv-badge">Clayframe</span>
          </div>
        </div>
      );
    case 'camera':
      return (
        <div class="tv-camera">
          <div class="tv-stage tv-live">
            <div class="tv-subject" />
            <span class="tv-badge">Live</span>
          </div>
          <div class="tv-shutter" />
        </div>
      );
    case 'onion':
      return (
        <div class="tv-onion">
          <div class="tv-ghost tv-ghost-2" />
          <div class="tv-ghost tv-ghost-1" />
          <div class="tv-stage tv-live">
            <div class="tv-subject" />
          </div>
        </div>
      );
    case 'timeline':
      return (
        <div class="tv-timeline">
          {[1, 2, 3, 4, 5].map((n) => (
            <div key={n} class={`tv-cell${n === 3 ? ' selected' : ''}`}>
              <span>{n}</span>
              {n === 2 && <em>×2</em>}
            </div>
          ))}
        </div>
      );
    case 'looks':
      return (
        <div class="tv-looks">
          <div class="tv-stage tv-look-preview" />
          <div class="tv-look-pills">
            {['None', 'Mono', 'Warm', 'Vivid'].map((l, i) => (
              <span key={l} class={i === 2 ? 'on' : ''}>{l}</span>
            ))}
          </div>
        </div>
      );
    case 'play':
      return (
        <div class="tv-play">
          <div class="tv-stage">
            <div class="tv-subject tv-move" />
          </div>
          <div class="tv-play-bar">
            <span class="on">Play</span>
            <span>Last</span>
            <span>Loop</span>
          </div>
        </div>
      );
    case 'interval':
      return (
        <div class="tv-interval">
          <div class="tv-stage tv-live">
            <div class="tv-subject" />
            <span class="tv-badge tv-countdown">● Next shot in 3s</span>
          </div>
        </div>
      );
    case 'audio':
      return (
        <div class="tv-audio">
          <div class="tv-wave">
            <span /><span /><span /><span /><span /><span /><span /><span />
          </div>
          <div class="tv-scrub">
            <i style={{ left: '28%' }} />
            <b style={{ left: '28%', width: '45%' }} />
          </div>
          <span class="tv-badge">Start 0:12</span>
        </div>
      );
    case 'export':
      return (
        <div class="tv-export">
          <div class="tv-export-card">
            <strong>Export</strong>
            <span>MP4 · GIF · Zip</span>
            <em>Export</em>
          </div>
        </div>
      );
    case 'done':
      return (
        <div class="tv-done">
          <div class="tv-stage">
            <div class="tv-blob tv-blob-a" />
            <div class="tv-blob tv-blob-b" />
            <span class="tv-badge">Ready</span>
          </div>
        </div>
      );
  }
}
