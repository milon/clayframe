import { useEffect, useRef } from 'preact/hooks';
import { camera } from '../state/camera';
import { useStore } from '../state/store';
import { previousIds, setStageVideo, studio } from '../state/studio';
import { view } from '../state/view';
import { Onion } from './Onion';

export function Stage() {
  const stream = useStore(camera, (s) => s.stream);
  const previous = useStore(studio, previousIds);
  const shot = useStore(studio, (s) => s.shot);
  const project = useStore(studio, (s) => s.project!);
  const v = useStore(view, (s) => s);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    setStageVideo(videoRef.current);
    return () => setStageVideo(null);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (video && video.srcObject !== stream) video.srcObject = stream;
  }, [stream]);

  const onionIds = v.onion && stream ? previous.slice(-v.onionCount) : [];
  const ratio = project.width && project.height ? project.width / project.height : 16 / 9;

  return (
    <div class="stage-wrap">
      <div class={`stage${v.mirror ? ' mirrored' : ''}`} style={{ '--stage-ratio': ratio, aspectRatio: ratio }}>
        <video ref={videoRef} autoPlay muted playsInline hidden={!stream} />
        {!stream && <div class="stage-empty">Start the camera to shoot.</div>}
        <Onion ids={onionIds} opacity={v.onionOpacity} difference={v.difference} />
        {v.grid && <div class="grid" />}
        {shot > 0 && <div key={shot} class="flash" />}
      </div>
    </div>
  );
}
