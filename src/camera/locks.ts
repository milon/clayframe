export type Control = 'focus' | 'exposure' | 'whiteBalance';
export type ControlStatus = 'locked' | 'auto' | 'unsupported';
export type LockStatus = Record<Control, ControlStatus>;

// The image-capture constraint names are not in the TypeScript DOM lib.
type Loose = Record<string, unknown>;

const CONTROLS: Record<Control, { mode: string; value: string }> = {
  focus: { mode: 'focusMode', value: 'focusDistance' },
  exposure: { mode: 'exposureMode', value: 'exposureTime' },
  whiteBalance: { mode: 'whiteBalanceMode', value: 'colorTemperature' },
};

export const CONTROL_LABELS: Record<Control, string> = {
  focus: 'Focus',
  exposure: 'Exposure',
  whiteBalance: 'White balance',
};

export function initialStatus(track: MediaStreamTrack | null): LockStatus {
  const caps = (track?.getCapabilities?.() ?? {}) as Loose;
  const status = {} as LockStatus;
  for (const [control, { mode }] of entries()) {
    const modes = caps[mode] as string[] | undefined;
    status[control] = modes?.includes('manual') ? 'auto' : 'unsupported';
  }
  return status;
}

export async function setLocks(track: MediaStreamTrack, lock: boolean): Promise<LockStatus> {
  const caps = (track.getCapabilities?.() ?? {}) as Loose;
  const settings = track.getSettings() as Loose;
  const status = {} as LockStatus;

  for (const [control, { mode, value }] of entries()) {
    const modes = caps[mode] as string[] | undefined;
    if (!modes?.includes('manual')) {
      status[control] = 'unsupported';
      continue;
    }
    const target = lock ? 'manual' : modes.includes('continuous') ? 'continuous' : modes[0];
    const constraint: Loose = { [mode]: target };
    if (lock && settings[value] !== undefined) constraint[value] = settings[value];
    try {
      // One control at a time, so one refusal doesn't block the others.
      await track.applyConstraints({ advanced: [constraint as MediaTrackConstraintSet] });
      status[control] = lock ? 'locked' : 'auto';
    } catch {
      status[control] = 'unsupported';
    }
  }
  return status;
}

export function lockHint(status: LockStatus): string | null {
  if (status.exposure === 'unsupported' || status.whiteBalance === 'unsupported') {
    return 'This camera adjusts exposure or colour on its own. Use steady lamps, keep away from windows, and avoid walking past the set.';
  }
  if (status.focus === 'unsupported') {
    return 'This camera refocuses on its own. Keep the puppet at the same distance, or tape a fixed-focus lens.';
  }
  return null;
}

function entries() {
  return Object.entries(CONTROLS) as [Control, { mode: string; value: string }][];
}
