import { useEffect, useRef } from 'preact/hooks';
import { camera } from '../state/camera';
import { useStore } from '../state/store';

export function Stage() {
  const stream = useStore(camera, (s) => s.stream);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (video && video.srcObject !== stream) video.srcObject = stream;
  }, [stream]);

  return (
    <div class="stage-wrap">
      <div class="stage">
        <video ref={videoRef} autoPlay muted playsInline hidden={!stream} />
        {!stream && <div class="stage-empty">Start the camera to shoot.</div>}
      </div>
    </div>
  );
}
