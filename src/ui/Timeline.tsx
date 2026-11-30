import { useEffect, useRef, useState } from 'preact/hooks';
import { coverFrameId } from '../model/cover';
import { MAX_HOLD } from '../model/timeline';
import type { FrameRef } from '../model/types';
import { openCard } from '../state/card';
import { changeHold, deleteAt, deleteSelected, duplicateSelected, moveToGap, reverseSelected } from '../state/edit';
import { useImageUrls } from '../state/images';
import { useStore } from '../state/store';
import { select, studio, updateProject, type SelectMode } from '../state/studio';

const DRAG_TYPE = 'application/x-clayframe-frame';

export function Timeline() {
  const frames = useStore(studio, (s) => s.project!.frames);
  const cover = useStore(studio, (s) => coverFrameId(s.project!));
  const selected = useStore(studio, (s) => s.selected);
  const selectedSet = useStore(studio, (s) => s.selectedSet);
  const playing = useStore(studio, (s) => s.playhead);
  const thumbs = useImageUrls(frames.map((f) => f.id), 'thumb');
  const stripRef = useRef<HTMLOListElement>(null);
  const [dropGap, setDropGap] = useState<number | null>(null);

  const focusIndex = playing ?? selected;
  useEffect(() => {
    const strip = stripRef.current;
    const cell = strip?.querySelector<HTMLElement>(`[data-index="${focusIndex}"]`)
      ?? (focusIndex < 0 ? strip?.querySelector<HTMLElement>('.cell-start') : null);
    cell?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [focusIndex, frames.length]);

  const gapFromEvent = (e: DragEvent): number => {
    const cells = [...(stripRef.current?.querySelectorAll<HTMLElement>('.cell[data-index]') ?? [])];
    for (const cell of cells) {
      const r = cell.getBoundingClientRect();
      if (e.clientX < r.left + r.width / 2) return Number(cell.dataset.index);
    }
    return cells.length;
  };

  return (
    <div class="timeline">
      <ol
        class="strip"
        ref={stripRef}
        aria-label="Timeline"
        onDragOver={(e) => {
          if (!e.dataTransfer?.types.includes(DRAG_TYPE)) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
          setDropGap(gapFromEvent(e));
        }}
        onDragLeave={(e) => {
          if (!stripRef.current?.contains(e.relatedTarget as Node)) setDropGap(null);
        }}
        onDrop={(e) => {
          const from = e.dataTransfer?.getData(DRAG_TYPE);
          setDropGap(null);
          if (from === undefined || from === '') return;
          e.preventDefault();
          void moveToGap(Number(from), gapFromEvent(e));
        }}
      >
        <li class={`cell cell-start${selected === -1 ? ' selected' : ''}`}>
          <button class="cell-body" onClick={() => select(-1)} title="Insert at the start (Home)">Start</button>
          {selected === -1 && (
            <div class="cell-tools">
              <button onClick={() => openCard('start')} title="Add a title card at the start" aria-label="Add title card">T</button>
            </div>
          )}
        </li>
        {frames.map((f, i) => (
          <Cell
            key={`${f.id}-${i}`}
            frame={f}
            index={i}
            thumb={thumbs[i]}
            selected={i === selected || selectedSet.includes(i)}
            primary={i === selected}
            multi={selectedSet.length > 1}
            isCover={f.id === cover}
            playing={i === playing}
            dropBefore={dropGap === i}
            dropAfter={dropGap === frames.length && i === frames.length - 1}
          />
        ))}
      </ol>
    </div>
  );
}

interface CellProps {
  frame: FrameRef;
  index: number;
  thumb: string | null;
  selected: boolean;
  /** The frame new captures and pastes go after. */
  primary: boolean;
  /** More than one frame is selected. */
  multi: boolean;
  isCover: boolean;
  playing: boolean;
  dropBefore: boolean;
  dropAfter: boolean;
}

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

function clickMode(e: MouseEvent): SelectMode {
  if (e.shiftKey) return 'range';
  return (isMac ? e.metaKey : e.ctrlKey) ? 'toggle' : 'single';
}

function Cell({ frame, index, thumb, selected, primary, multi, isCover, playing, dropBefore, dropAfter }: CellProps) {
  const cls = ['cell', selected && 'selected', selected && multi && 'multi', primary && 'primary', playing && 'playing', dropBefore && 'drop-before', dropAfter && 'drop-after']
    .filter(Boolean).join(' ');
  return (
    <li
      class={cls}
      data-index={index}
      draggable
      onDragStart={(e) => {
        e.dataTransfer?.setData(DRAG_TYPE, String(index));
        if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
        if (!selected) select(index);
      }}
    >
      <button
        class="cell-body"
        onClick={(e) => select(index, clickMode(e))}
        aria-pressed={selected}
        aria-label={`Frame ${index + 1}${frame.hold > 1 ? `, held for ${frame.hold}` : ''}`}
      >
        {thumb ? <img src={thumb} alt="" draggable={false} /> : <span class="cell-placeholder" />}
        <span class="cell-index">{index + 1}</span>
        {frame.hold > 1 && <span class="cell-hold">×{frame.hold}</span>}
      </button>
      {primary && !multi && (
        <div class="cell-tools">
          <button onClick={() => void changeHold(-1, index)} disabled={frame.hold <= 1} title="Shorter hold (−)" aria-label="Shorter hold">−</button>
          <button onClick={() => void changeHold(1, index)} disabled={frame.hold >= MAX_HOLD} title="Longer hold (+)" aria-label="Longer hold">+</button>
          <button
            onClick={() => void updateProject({ coverFrameId: frame.id })}
            disabled={isCover}
            title={isCover ? 'This frame is the cover' : 'Set as cover'}
            aria-label={isCover ? 'Cover frame' : 'Set as cover'}
          >{isCover ? '★' : '☆'}</button>
          <button onClick={() => openCard('after')} title="Add a title card after this frame" aria-label="Add title card">T</button>
          <button onClick={() => void duplicateSelected(index)} title="Duplicate (D)" aria-label="Duplicate frame">⧉</button>
          <button class="danger" onClick={() => void deleteAt(index)} title="Delete (Backspace)" aria-label="Delete frame">✕</button>
        </div>
      )}
      {primary && multi && (
        <div class="cell-tools">
          <button onClick={() => void changeHold(-1)} title="Shorter hold for selection" aria-label="Shorter hold">−</button>
          <button onClick={() => void changeHold(1)} title="Longer hold for selection" aria-label="Longer hold">+</button>
          <button onClick={() => void reverseSelected()} title="Reverse selection" aria-label="Reverse selection">⇄</button>
          <button class="danger" onClick={() => void deleteSelected()} title="Delete selection" aria-label="Delete selection">✕</button>
        </div>
      )}
    </li>
  );
}
