export async function listCameras(): Promise<MediaDeviceInfo[]> {
  const devices = await navigator.mediaDevices.enumerateDevices();
  return devices.filter((d) => d.kind === 'videoinput');
}

/** Prefer the rear camera on phones when no device was chosen yet. */
function preferEnvironment(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(pointer: coarse)').matches || window.matchMedia('(max-width: 720px)').matches;
}

export async function openCamera(deviceId?: string): Promise<MediaStream> {
  const video: MediaTrackConstraints = {
    width: { ideal: 1920 },
    height: { ideal: 1080 },
  };
  if (deviceId) video.deviceId = { exact: deviceId };
  else if (preferEnvironment()) video.facingMode = { ideal: 'environment' };

  try {
    return await navigator.mediaDevices.getUserMedia({ audio: false, video });
  } catch (err) {
    if (!deviceId && video.facingMode) {
      delete video.facingMode;
      return navigator.mediaDevices.getUserMedia({ audio: false, video });
    }
    throw err;
  }
}

export function closeCamera(stream: MediaStream | null): void {
  stream?.getTracks().forEach((t) => t.stop());
}

export function cameraSupported(): boolean {
  return !!navigator.mediaDevices?.getUserMedia;
}

export function describeCameraError(err: unknown): string {
  const name = err instanceof DOMException ? err.name : '';
  switch (name) {
    case 'NotAllowedError':
      return 'Camera access was blocked. Allow it from the camera icon in the address bar, then try again.';
    case 'NotFoundError':
      return 'No camera was found. Plug one in, or import a folder of images instead.';
    case 'NotReadableError':
      return 'The camera is in use by another app. Close that app, then try again.';
    case 'OverconstrainedError':
      return 'That camera is no longer available.';
    case 'SecurityError':
      return 'The camera needs a secure page (https or localhost).';
    default:
      return err instanceof Error ? err.message : 'The camera could not be started.';
  }
}
