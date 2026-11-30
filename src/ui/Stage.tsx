import { useEffect, useRef, useState } from 'preact/hooks';
import { cropRect, cropSlack, normalizeCropAnchor } from '../model/aspect';
import { filterCss, normalizeFilter } from '../model/filter';
import { camera } from '../state/camera';
import { useImageUrls } from '../state/images';
import { playback, setPlaybackCanvas } from '../state/playback';
import { useStore } from '../state/store';
import { previousIds, setStageVideo, studio, updateProject } from '../state/studio';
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
  const stageRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    cropX: number;
    cropY: number;
  } | null>(null);
  const [liveCrop, setLiveCrop] = useState<{ cropX: number; cropY: number } | null>(null);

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
  const stillFrame = !live && !playing ? project.frames[Math.max(0, selected)] : undefined;
  const stillId = stillFrame?.id;
  const stillFilter = normalizeFilter(stillFrame?.filter);
  const stillStyle = stillFilter !== 'none' ? { filter: filterCss(stillFilter) } : undefined;
  const [still] = useImageUrls(stillId ? [stillId] : [], 'image');

  const onionIds = v.onion && live ? previous.slice(-v.onionCount) : [];
  const srcW = project.width || 16;
  const srcH = project.height || 9;
  const ratio = srcW / srcH;
  const cropX = liveCrop?.cropX ?? project.cropX;
  const cropY = liveCrop?.cropY ?? project.cropY;
  const crop = cropRect(srcW, srcH, project.aspect, cropX, cropY);
  const slack = cropSlack(srcW, srcH, project.aspect);
  const showMask = project.aspect !== 'match'
    && crop.width > 0
    && (crop.width < srcW || crop.height < srcH);
  const canPan = showMask && !playing && (slack.x > 0 || slack.y > 0);

  const endDrag = (e: PointerEvent) => {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    drag.current = null;
    try { (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId); } catch { /* already released */ }
    const next = liveCrop;
    setLiveCrop(null);
    if (next && (next.cropX !== project.cropX || next.cropY !== project.cropY)) {
      void updateProject(next);
    }
  };

  return (
    <div class="stage-wrap">
      <div
        ref={stageRef}
        class={`stage${v.mirror ? ' mirrored' : ''}${v.captureFlip ? ' capture-flip' : ''}`}
        style={{
          '--stage-ratio': ratio,
          aspectRatio: ratio,
          '--capture-rot': `${v.captureRotation}deg`,
        }}
      >
        <video ref={videoRef} autoPlay muted playsInline hidden={!live} class={`live-video${key ? ' keyed-source' : ''}`} />
        {key && live && <KeyedVideo video={videoRef} chroma={key} class="live-video" />}
        {stillId && still && !key && (
          <img class="still" src={still} alt={`Frame ${Math.max(0, selected) + 1}`} style={stillStyle} />
        )}
        {stillId && still && key && (
          <KeyedImage class="still" src={still} chroma={key} alt={`Frame ${Math.max(0, selected) + 1}`} style={stillStyle} />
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
            class={`aspect-mask${canPan ? ' pannable' : ''}${liveCrop ? ' dragging' : ''}`}
            style={{
              left: `${(crop.x / srcW) * 100}%`,
              top: `${(crop.y / srcH) * 100}%`,
              width: `${(crop.width / srcW) * 100}%`,
              height: `${(crop.height / srcH) * 100}%`,
            }}
            title={canPan ? 'Drag to choose which part of the frame is kept' : undefined}
            onPointerDown={(e) => {
              if (!canPan || e.button !== 0) return;
              e.preventDefault();
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              drag.current = {
                pointerId: e.pointerId,
                startX: e.clientX,
                startY: e.clientY,
                cropX: project.cropX,
                cropY: project.cropY,
              };
              setLiveCrop({ cropX: project.cropX, cropY: project.cropY });
            }}
            onPointerMove={(e) => {
              const d = drag.current;
              if (!d || d.pointerId !== e.pointerId) return;
              const stage = stageRef.current;
              if (!stage) return;
              const rect = stage.getBoundingClientRect();
              if (rect.width <= 0 || rect.height <= 0) return;
              let dx = e.clientX - d.startX;
              let dy = e.clientY - d.startY;
              if (v.mirror || v.captureFlip) dx = -dx;
              const scaleX = srcW / rect.width;
              const scaleY = srcH / rect.height;
              setLiveCrop({
                cropX: slack.x > 0 ? normalizeCropAnchor(d.cropX + (dx * scaleX) / slack.x) : 0.5,
                cropY: slack.y > 0 ? normalizeCropAnchor(d.cropY + (dy * scaleY) / slack.y) : 0.5,
              });
            }}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
          />
        )}
        {shot > 0 && <div key={shot} class="flash" />}
        <IntervalBadge />
        {stream && reviewing && !playing && <span class="stage-badge">Frame {Math.max(0, selected) + 1} · press 0 for live</span>}
      </div>
    </div>
  );
}
