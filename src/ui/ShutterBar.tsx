import { camera } from '../state/camera';
import { useStore } from '../state/store';
import { capture, studio } from '../state/studio';

export function ShutterBar() {
  const live = useStore(camera, (s) => s.status === 'on');
  const capturing = useStore(studio, (s) => s.capturing);
  const count = useStore(studio, (s) => s.project?.frames.length ?? 0);
  const error = useStore(studio, (s) => s.error);

  return (
    <div class="shutter-bar">
      <button
        class="shutter"
        disabled={!live || capturing}
        onClick={() => void capture()}
        title="Capture frame (Space)"
        aria-label="Capture frame"
      />
      <span class="muted">{count} {count === 1 ? 'frame' : 'frames'}</span>
      {error && <span class="notice error">{error}</span>}
    </div>
  );
}
