import { useEffect } from 'preact/hooks';
import { cameraWasEnabled, startCamera } from '../state/camera';
import { CameraPanel } from './CameraPanel';
import { Stage } from './Stage';
import { ViewPanel } from './ViewPanel';

export function Studio() {
  useEffect(() => {
    if (cameraWasEnabled()) void startCamera();
  }, []);

  return (
    <div class="studio">
      <Stage previous={[]} />
      <aside class="sidebar">
        <CameraPanel />
        <ViewPanel />
      </aside>
    </div>
  );
}
