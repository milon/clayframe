import { FILTER_LABELS, FRAME_FILTERS, type FrameFilter } from '../model/filter';

/** Compact look picker for the selected frame(s). Looks apply at preview/export; JPEGs stay untouched. */
export function FilterField({
  value,
  onChange,
  mixed = false,
}: {
  value: FrameFilter;
  onChange: (filter: FrameFilter) => void;
  /** Selection has more than one look; none of the pills read as solely active. */
  mixed?: boolean;
}) {
  return (
    <div class="choice-pills filter-pills" role="radiogroup" aria-label="Frame look">
      {FRAME_FILTERS.map((id) => {
        const active = !mixed && id === value;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={active}
            class={`choice-pill${active ? ' active' : ''}`}
            onClick={() => onChange(id)}
          >
            {FILTER_LABELS[id]}
          </button>
        );
      })}
    </div>
  );
}
