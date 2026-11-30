import type { AspectPreset } from './aspect';

export interface FrameRef {
  id: string;
  hold: number;
}

export interface Project {
  id: string;
  name: string;
  fps: number;
  /** Framing mask for preview and video export; stored frames stay full size. */
  aspect: AspectPreset;
  width: number | null;
  height: number | null;
  frames: FrameRef[];
  /** Frame shown on the home grid; null (or a frame no longer on the timeline) means the first frame. */
  coverFrameId: string | null;
  /** Free-text notes for the film: shot list, lighting reminders. */
  notes: string;
  /** Short labels for filtering the home grid; normalized (lowercase, unique). */
  tags: string[];
  createdAt: number;
  updatedAt: number;
}

export interface FrameRecord {
  id: string;
  projectId: string;
  image: Blob;
  width: number;
  height: number;
  createdAt: number;
}

export interface ThumbRecord {
  id: string;
  thumb: Blob;
}
