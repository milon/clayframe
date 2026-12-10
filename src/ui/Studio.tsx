import type { ComponentType } from 'preact';
import { useEffect, useMemo } from 'preact/hooks';
import { cameraWasEnabled, startCamera } from '../state/camera';
import { copySelection, cutSelection, pasteClipboard } from '../state/clipboard';
import {
  changeHold, deleteSelected, duplicateSelected, extendSelection, moveSelected, selectEnd, selectStart, selectStep,
} from '../state/edit';
import {
  playback, startPlayback, stopPlayback, toggleLoop, togglePlayback, toggleReview,
} from '../state/playback';
import { card } from '../state/card';
import { exporter } from '../state/exporter';
import { stopInterval, toggleInterval } from '../state/interval';
import { settings } from '../state/settings';
import { useStore } from '../state/store';
import { capture, redo, selectAll, undo } from '../state/studio';
import { setMobilePanel, toggleHelp, ui, type MobilePanel } from '../state/ui';
import { stepOnionCount, toggleView } from '../state/view';
import { CameraPanel } from './CameraPanel';
import { DropTarget } from './ImportControls';
import { CameraIcon, CheckIcon, EyeIcon, FilmsIcon, TimerIcon } from './icons';
import { IntervalPanel } from './IntervalPanel';
import { KeyHelp } from './KeyHelp';
import { useShortcuts, type Shortcut } from './keys';
import { ProjectPanel } from './ProjectPanel';
import { ShutterBar } from './ShutterBar';
import { Stage } from './Stage';
import { Timeline } from './Timeline';
import { useWakeLock } from './useWakeLock';
import { ViewPanel } from './ViewPanel';

const MOBILE_TABS: { id: MobilePanel; label: string; icon: ComponentType; advanced?: boolean }[] = [
  { id: 'film', label: 'Film', icon: FilmsIcon },
  { id: 'camera', label: 'Camera', icon: CameraIcon },
  { id: 'interval', label: 'Interval', icon: TimerIcon, advanced: true },
  { id: 'view', label: 'View', icon: EyeIcon },
];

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
    // Shift variants come first: a plain arrow also matches while Shift is held.
    { key: 'ArrowLeft', mods: ['shift'], label: 'Extend selection left', group: 'Navigate', run: () => extendSelection(-1) },
    { key: 'ArrowRight', mods: ['shift'], label: 'Extend selection right', group: 'Navigate', run: () => extendSelection(1) },
    { key: ',', label: 'Previous frame', group: 'Navigate', run: () => selectStep(-1) },
    { key: '.', label: 'Next frame', group: 'Navigate', run: () => selectStep(1) },
    { key: 'ArrowLeft', label: 'Previous frame', group: 'Navigate', run: () => selectStep(-1) },
    { key: 'ArrowRight', label: 'Next frame', group: 'Navigate', run: () => selectStep(1) },
    { key: 'Home', label: 'Insert at the start', group: 'Navigate', run: selectStart },
    { key: 'End', label: 'Go to the last frame', group: 'Navigate', run: selectEnd },
    { key: 'ArrowLeft', mods: ['alt'], label: 'Move frame left', group: 'Edit', run: () => void moveSelected(-1) },
    { key: 'ArrowRight', mods: ['alt'], label: 'Move frame right', group: 'Edit', run: () => void moveSelected(1) },
    { key: 'a', mods: ['mod'], label: 'Select all frames', group: 'Edit', run: selectAll },
    { key: 'c', mods: ['mod'], label: 'Copy frames', group: 'Edit', run: copySelection },
    { key: 'x', mods: ['mod'], label: 'Cut frames', group: 'Edit', run: () => void cutSelection() },
    { key: 'v', mods: ['mod'], label: 'Paste after the selection', group: 'Edit', run: () => void pasteClipboard() },
    { key: 'Backspace', label: 'Delete selected frames', group: 'Edit', run: () => void deleteSelected() },
    { key: 'Delete', label: 'Delete selected frames', group: 'Edit', run: () => void deleteSelected() },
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
  const helpOpen = useStore(ui, (s) => s.help || s.settings || s.about);
  const exportOpen = useStore(exporter, (s) => s.open);
  const cardOpen = useStore(card, (s) => s.open);
  const mobilePanel = useStore(ui, (s) => s.mobilePanel);
  const simple = useStore(settings, (s) => s.simpleStudio);
  const tabs = MOBILE_TABS.filter((t) => !t.advanced || !simple);
  useShortcuts(shortcuts, !helpOpen && !exportOpen && !cardOpen && !mobilePanel);

  useEffect(() => {
    if (simple && mobilePanel === 'interval') setMobilePanel(null);
  }, [simple, mobilePanel]);

  return (
    <div class="studio">
      <div class="stage-col">
        <Stage />
        <ShutterBar />
      </div>
      <DropTarget hint="Drop images to add them after the selected frame" />
      <aside class="sidebar desktop-sidebar">
        <ProjectPanel />
        <CameraPanel />
        <IntervalPanel />
        <ViewPanel />
      </aside>
      <Timeline />
      <nav class="mobile-tabs" aria-label="Studio panels">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            class={mobilePanel === id ? 'active' : ''}
            aria-pressed={mobilePanel === id}
            onClick={() => setMobilePanel(mobilePanel === id ? null : id)}
          >
            <Icon />
            {label}
          </button>
        ))}
      </nav>
      {mobilePanel && (
        <div class="mobile-sheet" role="dialog" aria-label={tabs.find((t) => t.id === mobilePanel)?.label}>
          <div class="mobile-sheet-backdrop" onClick={() => setMobilePanel(null)} />
          <div class="mobile-sheet-body">
            <div class="row mobile-sheet-head">
              <strong>{tabs.find((t) => t.id === mobilePanel)?.label}</strong>
              <button type="button" onClick={() => setMobilePanel(null)}>
                <CheckIcon />
                Done
              </button>
            </div>
            {mobilePanel === 'film' && <ProjectPanel />}
            {mobilePanel === 'camera' && <CameraPanel />}
            {mobilePanel === 'interval' && <IntervalPanel />}
            {mobilePanel === 'view' && <ViewPanel />}
          </div>
        </div>
      )}
      <KeyHelp shortcuts={shortcuts} />
    </div>
  );
}
