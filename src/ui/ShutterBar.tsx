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
      <div class="row">
        <button disabled={!can.undo} onClick={() => void undo()} title={`Undo (${formatKey({ key: 'z', mods: ['mod'] })})`}>
          <UndoIcon />
          Undo
        </button>
        <button disabled={!can.redo} onClick={() => void redo()} title={`Redo (${formatKey({ key: 'z', mods: ['mod', 'shift'] })})`}>
          <RedoIcon />
          Redo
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
        <span class="muted">{count} {count === 1 ? 'frame' : 'frames'}</span>
      </div>
      {error && <span class="notice error">{error}</span>}
    </div>
  );
}
