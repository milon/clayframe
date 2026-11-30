import type { AspectPreset } from './aspect';
import type { FrameFilter } from './filter';

export interface FrameRef {
  id: string;
  hold: number;
  /** Look applied at preview/export; the stored JPEG stays untouched. Omitted means none. */
  filter?: FrameFilter;
}

export interface Project {
  id: string;
  name: string;
  fps: number;
  /** Framing mask for preview and video export; stored frames stay full size. */
  aspect: AspectPreset;
  /** Horizontal position of the aspect crop in leftover width: 0 left … 1 right. */
  cropX: number;
  /** Vertical position of the aspect crop in leftover height: 0 top … 1 bottom. */
  cropY: number;
  width: number | null;
  height: number | null;
  frames: FrameRef[];
  /** Frame shown on the home grid; null (or a frame no longer on the timeline) means the first frame. */
  coverFrameId: string | null;
  /** Free-text notes for the film: shot list, lighting reminders. */
  notes: string;
  /** Short labels for filtering the home grid; normalized (lowercase, unique). */
  tags: string[];
  /** Id of the audio bed in the `audio` store, or null when the film has none. */
  audioId: string | null;
  /** Original file name of the audio bed, for display. */
  audioName: string | null;
  /** Position in the clip, in ms, that plays at frame 0. Negative delays the clip's start. */
  audioOffsetMs: number;
  /** Playback and export gain, 0 to 1. */
  audioVolume: number;
  /** When true, the bed repeats to fill the film if the clip is shorter. */
  audioLoop: boolean;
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

export interface AudioRecord {
  id: string;
  projectId: string;
  blob: Blob;
  mime: string;
}
