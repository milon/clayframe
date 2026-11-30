import { ASPECT_PRESETS, type AspectPreset } from '../model/aspect';

/** Short chip label and ratio caption for the aspect picker. */
const CHIPS: Record<AspectPreset, { name: string; ratio: string }> = {
  youtube: { name: 'YouTube', ratio: '16:9' },
  facebook: { name: 'Facebook', ratio: '16:9' },
  instagram: { name: 'Instagram', ratio: '1:1' },
  reels: { name: 'Reels', ratio: '9:16' },
  tiktok: { name: 'TikTok', ratio: '9:16' },
  cinema: { name: 'Cinema', ratio: '2.39:1' },
  classic: { name: 'Classic', ratio: '4:3' },
  ultrawide: { name: 'Ultrawide', ratio: '19:9' },
  match: { name: 'Match frames', ratio: 'as shot' },
};

export function AspectField({ value, onChange }: { value: AspectPreset; onChange: (aspect: AspectPreset) => void }) {
  return (
    <div class="choice-grid" role="radiogroup" aria-label="Aspect ratio">
      {ASPECT_PRESETS.map((id) => {
        const chip = CHIPS[id];
        const active = id === value;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={active}
            class={`choice-chip${active ? ' active' : ''}`}
            onClick={() => onChange(id)}
          >
            <span class="choice-chip-name">{chip.name}</span>
            <span class="choice-chip-meta">{chip.ratio}</span>
          </button>
        );
      })}
    </div>
  );
}
