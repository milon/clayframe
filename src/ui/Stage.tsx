import { useEffect, useRef } from 'preact/hooks';
import { cropRect } from '../model/aspect';
import { camera } from '../state/camera';
import { useImageUrls } from '../state/images';
import { playback, setPlaybackCanvas } from '../state/playback';
import { useStore } from '../state/store';
import { previousIds, setStageVideo, studio } from '../state/studio';
import { chromaKey, view } from '../state/view';
import { IntervalBadge } from './IntervalPanel';
import { KeyedImage, KeyedVideo } from './KeyedView';
import { Onion } from './Onion';

export function Stage() {
  const stream = useStore(camera, (s) => s.stream);
  const previous = useStore(studio, previousIds);
  const shot = useStore(studio, (s) => s.shot);
  const project = useStore(studio, (s) => s.project!);
  const selected = useStore(studio, (s) => s.selected);
  const { playing, reviewing } = useStore(playback, (s) => s);
  const v = useStore(view, (s) => s);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    setStageVideo(videoRef.current);
    setPlaybackCanvas(canvasRef.current);
    return () => {
      setStageVideo(null);
      setPlaybackCanvas(null);
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (video && video.srcObject !== stream) video.srcObject = stream;
  }, [stream]);

  const live = !!stream && !reviewing && !playing;
  const key = chromaKey(v);
  const stillId = !live && !playing ? project.frames[Math.max(0, selected)]?.id : undefined;
  const [still] = useImageUrls(stillId ? [stillId] : [], 'image');

  const onionIds = v.onion && live ? previous.slice(-v.onionCount) : [];
  const srcW = project.width || 16;
  const srcH = project.height || 9;
  const ratio = srcW / srcH;
  const crop = cropRect(srcW, srcH, project.aspect);
  const showMask = project.aspect !== 'match'
    && crop.width > 0
    && (crop.width < srcW || crop.height < srcH);

  return (
    <div class="stage-wrap">
      <div
        class={`stage${v.mirror ? ' mirrored' : ''}${v.captureFlip ? ' capture-flip' : ''}`}
        style={{
          '--stage-ratio': ratio,
          aspectRatio: ratio,
          '--capture-rot': `${v.captureRotation}deg`,
        }}
      >
        <video ref={videoRef} autoPlay muted playsInline hidden={!live} class={`live-video${key ? ' keyed-source' : ''}`} />
        {key && live && <KeyedVideo video={videoRef} chroma={key} class="live-video" />}
        {stillId && still && !key && <img class="still" src={still} alt={`Frame ${Math.max(0, selected) + 1}`} />}
        {stillId && still && key && (
          <KeyedImage class="still" src={still} chroma={key} alt={`Frame ${Math.max(0, selected) + 1}`} />
        )}
        {!stream && project.frames.length === 0 && (
          <div class="stage-empty">Start the camera to shoot, or add a folder of images.</div>
        )}
        <Onion ids={onionIds} opacity={v.onionOpacity} falloff={v.onionFalloff} difference={v.difference} />
        <canvas ref={canvasRef} class="player" hidden={!playing} />
        {v.grid && !playing && <div class={`grid grid-${v.gridStyle}`} />}
        {v.crosshair && !playing && <div class="crosshair" />}
        {showMask && (
          <div
            class="aspect-mask"
            style={{
              left: `${(crop.x / srcW) * 100}%`,
              top: `${(crop.y / srcH) * 100}%`,
              width: `${(crop.width / srcW) * 100}%`,
              height: `${(crop.height / srcH) * 100}%`,
            }}
          />
        )}
        {shot > 0 && <div key={shot} class="flash" />}
        <IntervalBadge />
        {stream && reviewing && !playing && <span class="stage-badge">Frame {Math.max(0, selected) + 1} · press 0 for live</span>}
      </div>
    </div>
  );
}
