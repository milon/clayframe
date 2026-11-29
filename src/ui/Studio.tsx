import { useEffect, useMemo } from 'preact/hooks';
import { cameraWasEnabled, startCamera } from '../state/camera';
import {
  changeHold, deleteSelected, duplicateSelected, moveSelected, selectEnd, selectStart, selectStep,
} from '../state/edit';
import {
  playback, startPlayback, stopPlayback, toggleLoop, togglePlayback, toggleReview,
} from '../state/playback';
import { exporter } from '../state/exporter';
import { stopInterval, toggleInterval } from '../state/interval';
import { useStore } from '../state/store';
import { capture, redo, undo } from '../state/studio';
import { toggleHelp, ui } from '../state/ui';
import { stepOnionCount, toggleView } from '../state/view';
import { CameraPanel } from './CameraPanel';
import { DropTarget } from './ImportControls';
import { IntervalPanel } from './IntervalPanel';
import { KeyHelp } from './KeyHelp';
import { useShortcuts, type Shortcut } from './keys';
import { ProjectPanel } from './ProjectPanel';
import { ShutterBar } from './ShutterBar';
import { Stage } from './Stage';
import { Timeline } from './Timeline';
import { useWakeLock } from './useWakeLock';
import { ViewPanel } from './ViewPanel';

export function Studio() {
  useWakeLock();
  useEffect(() => {
    if (cameraWasEnabled()) void startCamera();
    return () => {
      stopPlayback();
      stopInterval();
    };
  }, []);

  const shortcuts = useMemo<Shortcut[]>(() => [
    {
      key: ' ',
      label: 'Capture frame', group: 'Shoot',
      run: () => {
        if (playback.get().playing) stopPlayback();
        else void capture();
      },
    },
    { key: 'i', label: 'Interval shooting on/off', group: 'Shoot', run: toggleInterval },
    { key: 'p', label: 'Play / stop', group: 'Playback', run: togglePlayback },
    { key: 'Enter', label: 'Play / stop', group: 'Playback', run: togglePlayback },
    { key: 'l', label: 'Play the last frames', group: 'Playback', run: () => startPlayback('last') },
    { key: 'l', mods: ['shift'], label: 'Loop on/off', group: 'Playback', run: toggleLoop },
    { key: '0', label: 'Live / selected frame', group: 'Playback', run: toggleReview },
    { key: ',', label: 'Previous frame', group: 'Navigate', run: () => selectStep(-1) },
    { key: '.', label: 'Next frame', group: 'Navigate', run: () => selectStep(1) },
    { key: 'ArrowLeft', label: 'Previous frame', group: 'Navigate', run: () => selectStep(-1) },
    { key: 'ArrowRight', label: 'Next frame', group: 'Navigate', run: () => selectStep(1) },
    { key: 'Home', label: 'Insert at the start', group: 'Navigate', run: selectStart },
    { key: 'End', label: 'Go to the last frame', group: 'Navigate', run: selectEnd },
    { key: 'ArrowLeft', mods: ['alt'], label: 'Move frame left', group: 'Edit', run: () => void moveSelected(-1) },
    { key: 'ArrowRight', mods: ['alt'], label: 'Move frame right', group: 'Edit', run: () => void moveSelected(1) },
    { key: 'Backspace', label: 'Delete frame', group: 'Edit', run: () => void deleteSelected() },
    { key: 'Delete', label: 'Delete frame', group: 'Edit', run: () => void deleteSelected() },
    { key: 'd', label: 'Duplicate frame', group: 'Edit', run: () => void duplicateSelected() },
    { key: '+', label: 'Longer hold', group: 'Edit', run: () => void changeHold(1) },
    { key: '=', label: 'Longer hold', group: 'Edit', run: () => void changeHold(1) },
    { key: '-', label: 'Shorter hold', group: 'Edit', run: () => void changeHold(-1) },
    { key: 'z', mods: ['mod'], label: 'Undo', group: 'Edit', run: () => void undo() },
    { key: 'z', mods: ['mod', 'shift'], label: 'Redo', group: 'Edit', run: () => void redo() },
    { key: 'y', mods: ['mod'], label: 'Redo', group: 'Edit', run: () => void redo() },
    { key: 'o', label: 'Onion skin on/off', group: 'View', run: () => toggleView('onion') },
    { key: '[', label: 'Fewer onion frames', group: 'View', run: () => stepOnionCount(-1) },
    { key: ']', label: 'More onion frames', group: 'View', run: () => stepOnionCount(1) },
    { key: 'g', label: 'Grid on/off', group: 'View', run: () => toggleView('grid') },
    { key: '?', label: 'Show these shortcuts', group: 'Help', run: () => toggleHelp() },
  ], []);
  const helpOpen = useStore(ui, (s) => s.help || s.settings);
  const exportOpen = useStore(exporter, (s) => s.open);
  useShortcuts(shortcuts, !helpOpen && !exportOpen);

  return (
    <div class="studio">
      <div class="stage-col">
        <Stage />
        <ShutterBar />
      </div>
      <DropTarget hint="Drop images to add them after the selected frame" />
      <aside class="sidebar">
        <ProjectPanel />
        <CameraPanel />
        <IntervalPanel />
        <ViewPanel />
      </aside>
      <Timeline />
      <KeyHelp shortcuts={shortcuts} />
    </div>
  );
}
