import { useEffect, useRef } from 'preact/hooks';
import { camera } from '../state/camera';
import { useStore } from '../state/store';
import { view } from '../state/view';
import { Onion } from './Onion';

interface Props {
  /** Frames before the insertion point, nearest last. */
  previous: string[];
}

export function Stage({ previous }: Props) {
  const stream = useStore(camera, (s) => s.stream);
  const v = useStore(view, (s) => s);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (video && video.srcObject !== stream) video.srcObject = stream;
  }, [stream]);

  const onionIds = v.onion && stream ? previous.slice(-v.onionCount) : [];

  return (
    <div class="stage-wrap">
      <div class={`stage${v.mirror ? ' mirrored' : ''}`}>
        <video ref={videoRef} autoPlay muted playsInline hidden={!stream} />
        {!stream && <div class="stage-empty">Start the camera to shoot.</div>}
        <Onion ids={onionIds} opacity={v.onionOpacity} difference={v.difference} />
        {v.grid && <div class="grid" />}
      </div>
    </div>
  );
}
