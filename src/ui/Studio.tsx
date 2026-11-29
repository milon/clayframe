import { useEffect } from 'preact/hooks';
import { cameraWasEnabled, startCamera } from '../state/camera';
import { CameraPanel } from './CameraPanel';
import { Stage } from './Stage';

export function Studio() {
  useEffect(() => {
    if (cameraWasEnabled()) void startCamera();
  }, []);

  return (
    <div class="studio">
      <Stage />
      <aside class="sidebar">
        <CameraPanel />
      </aside>
    </div>
  );
}
