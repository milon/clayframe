import type { RefObject } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { keyPixels, type ChromaKey } from '../model/chroma';

/** Largest side of the keyed preview; the canvas is scaled up by CSS. */
const MAX_SIDE = 960;

type Source = HTMLVideoElement | HTMLImageElement;

function paint(canvas: HTMLCanvasElement, source: Source, w: number, h: number, key: ChromaKey): void {
  const scale = Math.min(1, MAX_SIDE / Math.max(w, h));
  const cw = Math.max(1, Math.round(w * scale));
  const ch = Math.max(1, Math.round(h * scale));
  if (canvas.width !== cw || canvas.height !== ch) {
    canvas.width = cw;
    canvas.height = ch;
  }
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.clearRect(0, 0, cw, ch);
  ctx.drawImage(source, 0, 0, cw, ch);
  const image = ctx.getImageData(0, 0, cw, ch);
  keyPixels(image.data, key);
  ctx.putImageData(image, 0, 0);
}

/** The live camera with the key color made transparent. Captures still read the camera, not this. */
export function KeyedVideo({ video, chroma, class: cls }: { video: RefObject<HTMLVideoElement | null>; chroma: ChromaKey; class?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const keyRef = useRef(chroma);
  keyRef.current = chroma;

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const canvas = canvasRef.current;
      const v = video.current;
      if (canvas && v && v.videoWidth && v.readyState >= 2) paint(canvas, v, v.videoWidth, v.videoHeight, keyRef.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [video]);

  return <canvas ref={canvasRef} class={cls} aria-hidden="true" />;
}

/** A stored frame with the key color made transparent. */
export function KeyedImage({
  src, chroma, class: cls, alt, style,
}: {
  src: string;
  chroma: ChromaKey;
  class?: string;
  alt: string;
  style?: { filter?: string };
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const img = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    let live = true;
    const draw = () => {
      const canvas = canvasRef.current;
      const el = img.current;
      if (live && canvas && el) paint(canvas, el, el.naturalWidth, el.naturalHeight, chroma);
    };
    if (img.current?.src === src && img.current.complete) {
      draw();
    } else {
      const el = new Image();
      el.onload = draw;
      el.src = src;
      img.current = el;
    }
    return () => { live = false; };
  }, [src, chroma.color, chroma.tolerance]);

  return <canvas ref={canvasRef} class={cls} role="img" aria-label={alt} style={style} />;
}
