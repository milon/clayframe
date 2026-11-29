export interface FrameRef {
  id: string;
  hold: number;
}

export interface Project {
  id: string;
  name: string;
  fps: number;
  width: number | null;
  height: number | null;
  frames: FrameRef[];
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
