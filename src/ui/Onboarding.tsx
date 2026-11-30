import { useState } from 'preact/hooks';
import { useStore } from '../state/store';
import { studio } from '../state/studio';
import { CheckIcon, ChevronRightIcon, XIcon } from './icons';

const KEY = 'clayframe.onboarded';
const TIPS = [
  'Start the camera, then tap the shutter or press Space to capture.',
  'Onion skin shows the last frame so you can line up the next pose.',
  'Use Last to play recent frames and check the motion.',
];

export function Onboarding() {
  const project = useStore(studio, (s) => s.project);
  const [step, setStep] = useState(() => (localStorage.getItem(KEY) ? -1 : 0));

  if (!project || step < 0 || step >= TIPS.length) return null;

  const dismiss = () => {
    localStorage.setItem(KEY, '1');
    setStep(-1);
  };

  return (
    <div class="onboard toast toast-left" role="status">
      <p>{TIPS[step]}</p>
      <div class="row">
        {step < TIPS.length - 1 ? (
          <button class="primary" type="button" onClick={() => setStep(step + 1)}>
            <ChevronRightIcon />
            Next
          </button>
        ) : (
          <button class="primary" type="button" onClick={dismiss}>
            <CheckIcon />
            Got it
          </button>
        )}
        <button type="button" onClick={dismiss}>
          <XIcon />
          Skip
        </button>
      </div>
    </div>
  );
}
