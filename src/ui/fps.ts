export const FPS_PRESETS = [6, 8, 12, 15, 24];
export const FPS_MIN = 5;
export const FPS_MAX = 30;

/** A whole frame rate inside the range the controls offer. */
export function clampFps(n: number): number {
  if (!Number.isFinite(n)) return 12;
  return Math.max(FPS_MIN, Math.min(FPS_MAX, Math.round(n)));
}
