import { cameraSupported, closeCamera, describeCameraError, listCameras, openCamera } from '../camera/camera';
import { initialStatus, setLocks, type LockStatus } from '../camera/locks';
import { createStore } from './store';

export type CameraStatus = 'off' | 'starting' | 'on' | 'error';

export interface CameraState {
  status: CameraStatus;
  stream: MediaStream | null;
  devices: MediaDeviceInfo[];
  deviceId: string | null;
  width: number | null;
  height: number | null;
  error: string | null;
  locked: boolean;
  locks: LockStatus | null;
}

const DEVICE_KEY = 'clayframe.camera.device';
const ENABLED_KEY = 'clayframe.camera.enabled';

/** The live camera vanished (unplugged), so bring it back when it reappears. */
let disconnected = false;

export const camera = createStore<CameraState>({
  status: 'off',
  stream: null,
  devices: [],
  deviceId: localStorage.getItem(DEVICE_KEY),
  width: null,
  height: null,
  error: null,
  locked: false,
  locks: null,
});

export function videoTrack(): MediaStreamTrack | null {
  return camera.get().stream?.getVideoTracks()[0] ?? null;
}

export async function startCamera(deviceId = camera.get().deviceId ?? undefined): Promise<void> {
  if (!cameraSupported()) {
    camera.set({ status: 'error', error: 'This browser cannot use a camera.' });
    return;
  }
  disconnected = false;
  closeCamera(camera.get().stream);
  camera.set({ status: 'starting', stream: null, error: null, locked: false, locks: null });

  let stream: MediaStream;
  try {
    stream = await openCamera(deviceId);
  } catch (err) {
    if (deviceId && err instanceof DOMException && (err.name === 'OverconstrainedError' || err.name === 'NotFoundError')) {
      localStorage.removeItem(DEVICE_KEY);
      camera.set({ deviceId: null });
      return startCamera(undefined);
    }
    camera.set({ status: 'error', error: describeCameraError(err) });
    return;
  }

  const track = stream.getVideoTracks()[0];
  const settings = track.getSettings();
  track.addEventListener('ended', () => {
    if (camera.get().stream === stream) {
      disconnected = true;
      camera.set({ status: 'error', stream: null, error: 'The camera was disconnected. Plug it back in and it will reconnect.' });
    }
  });

  const id = settings.deviceId ?? deviceId ?? null;
  if (id) localStorage.setItem(DEVICE_KEY, id);
  localStorage.setItem(ENABLED_KEY, '1');

  camera.set({
    status: 'on',
    stream,
    deviceId: id,
    width: settings.width ?? null,
    height: settings.height ?? null,
    error: null,
    locks: initialStatus(track),
  });
  await refreshDevices();
}

export function stopCamera(): void {
  localStorage.removeItem(ENABLED_KEY);
  releaseCamera();
}

/** Turn the camera off without forgetting that the user wants it on next time. */
export function releaseCamera(): void {
  disconnected = false;
  closeCamera(camera.get().stream);
  camera.set({ status: 'off', stream: null, width: null, height: null, error: null, locked: false, locks: null });
}

export async function toggleLocks(): Promise<void> {
  const track = videoTrack();
  if (!track) return;
  const lock = !camera.get().locked;
  const locks = await setLocks(track, lock);
  camera.set({ locked: lock, locks });
}

export async function refreshDevices(): Promise<void> {
  if (!navigator.mediaDevices?.enumerateDevices) return;
  camera.set({ devices: await listCameras() });
}

export function cameraWasEnabled(): boolean {
  return localStorage.getItem(ENABLED_KEY) === '1';
}

if (navigator.mediaDevices) {
  navigator.mediaDevices.addEventListener('devicechange', async () => {
    await refreshDevices();
    const { devices, deviceId } = camera.get();
    if (disconnected && devices.some((d) => !deviceId || d.deviceId === deviceId)) void startCamera();
  });
}
