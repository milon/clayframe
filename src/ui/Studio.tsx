import { useEffect, useMemo } from 'preact/hooks';
import { cameraWasEnabled, startCamera } from '../state/camera';
import {
  changeHold, deleteSelected, duplicateSelected, moveSelected, selectEnd, selectStart, selectStep,
} from '../state/edit';
import { capture, redo, undo } from '../state/studio';
import { stepOnionCount, toggleView } from '../state/view';
import { CameraPanel } from './CameraPanel';
import { DropTarget } from './ImportControls';
import { useShortcuts, type Shortcut } from './keys';
import { ProjectPanel } from './ProjectPanel';
import { ShutterBar } from './ShutterBar';
import { Stage } from './Stage';
import { Timeline } from './Timeline';
import { ViewPanel } from './ViewPanel';

export function Studio() {
  useEffect(() => {
    if (cameraWasEnabled()) void startCamera();
  }, []);

  const shortcuts = useMemo<Shortcut[]>(() => [
    { key: ' ', label: 'Capture frame', run: () => void capture() },
    { key: 'ArrowLeft', label: 'Previous frame', run: () => selectStep(-1) },
    { key: 'ArrowRight', label: 'Next frame', run: () => selectStep(1) },
    { key: 'Home', label: 'Insert at the start', run: selectStart },
    { key: 'End', label: 'Go to the last frame', run: selectEnd },
    { key: 'ArrowLeft', mods: ['alt'], label: 'Move frame left', run: () => void moveSelected(-1) },
    { key: 'ArrowRight', mods: ['alt'], label: 'Move frame right', run: () => void moveSelected(1) },
    { key: 'Backspace', label: 'Delete frame', run: () => void deleteSelected() },
    { key: 'Delete', label: 'Delete frame', run: () => void deleteSelected() },
    { key: 'd', label: 'Duplicate frame', run: () => void duplicateSelected() },
    { key: '+', label: 'Longer hold', run: () => void changeHold(1) },
    { key: '=', label: 'Longer hold', run: () => void changeHold(1) },
    { key: '-', label: 'Shorter hold', run: () => void changeHold(-1) },
    { key: 'z', mods: ['mod'], label: 'Undo', run: () => void undo() },
    { key: 'z', mods: ['mod', 'shift'], label: 'Redo', run: () => void redo() },
    { key: 'y', mods: ['mod'], label: 'Redo', run: () => void redo() },
    { key: 'o', label: 'Onion skin on/off', run: () => toggleView('onion') },
    { key: '[', label: 'Fewer onion frames', run: () => stepOnionCount(-1) },
    { key: ']', label: 'More onion frames', run: () => stepOnionCount(1) },
    { key: 'g', label: 'Grid on/off', run: () => toggleView('grid') },
  ], []);
  useShortcuts(shortcuts);

  return (
    <div class="studio">
      <div class="stage-col">
        <Stage />
        <ShutterBar />
      </div>
      <DropTarget hint="Drop images to add them after the selected frame" />
      <aside class="sidebar">
        <ProjectPanel />
        <CameraPanel />
        <ViewPanel />
      </aside>
      <Timeline />
    </div>
  );
}
