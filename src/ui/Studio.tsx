import { useEffect, useMemo } from 'preact/hooks';
import { cameraWasEnabled, startCamera } from '../state/camera';
import { capture } from '../state/studio';
import { stepOnionCount, toggleView } from '../state/view';
import { CameraPanel } from './CameraPanel';
import { DropTarget } from './ImportControls';
import { useShortcuts, type Shortcut } from './keys';
import { ProjectPanel } from './ProjectPanel';
import { ShutterBar } from './ShutterBar';
import { Stage } from './Stage';
import { ViewPanel } from './ViewPanel';

export function Studio() {
  useEffect(() => {
    if (cameraWasEnabled()) void startCamera();
  }, []);

  const shortcuts = useMemo<Shortcut[]>(() => [
    { key: ' ', label: 'Capture frame', run: () => void capture() },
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
    </div>
  );
}
