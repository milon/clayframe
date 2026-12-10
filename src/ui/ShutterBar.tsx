import { useEffect, useState } from 'preact/hooks';
import { camera } from '../state/camera';
import { history } from '../state/history';
import { useStore } from '../state/store';
import { capture, redo, studio, undo } from '../state/studio';
import { RedoIcon, UndoIcon } from './icons';
import { formatKey } from './keys';
import { PlaybackControls } from './PlaybackControls';

function useHistoryState() {
  const read = () => ({ undo: history.canUndo(), redo: history.canRedo() });
  const [state, setState] = useState(read);
  useEffect(() => history.subscribe(() => setState(read())), []);
  return state;
}

export function ShutterBar() {
  const live = useStore(camera, (s) => s.status === 'on');
  const capturing = useStore(studio, (s) => s.capturing);
  const count = useStore(studio, (s) => s.project?.frames.length ?? 0);
  const error = useStore(studio, (s) => s.error);
  const can = useHistoryState();

  return (
    <div class="shutter-bar">
      <div class="row shutter-left">
        <button
          type="button"
          disabled={!can.undo}
          onClick={() => void undo()}
          title={`Undo (${formatKey({ key: 'z', mods: ['mod'] })})`}
          aria-label="Undo"
        >
          <UndoIcon />
          <span class="btn-label">Undo</span>
        </button>
        <button
          type="button"
          disabled={!can.redo}
          onClick={() => void redo()}
          title={`Redo (${formatKey({ key: 'z', mods: ['mod', 'shift'] })})`}
          aria-label="Redo"
        >
          <RedoIcon />
          <span class="btn-label">Redo</span>
        </button>
      </div>
      <button
        class="shutter"
        disabled={!live || capturing}
        onClick={() => void capture()}
        title="Capture frame (Space)"
        aria-label="Capture frame"
      />
      <div class="row shutter-right">
        <PlaybackControls />
        <span class="muted shutter-count">{count}</span>
      </div>
      {error && <span class="notice error">{error}</span>}
    </div>
  );
}
