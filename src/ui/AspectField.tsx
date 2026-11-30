import { ASPECT_LABELS, ASPECT_PRESETS, type AspectPreset } from '../model/aspect';

export function AspectField({ value, onChange }: { value: AspectPreset; onChange: (aspect: AspectPreset) => void }) {
  return (
    <select value={value} onChange={(e) => onChange((e.currentTarget as HTMLSelectElement).value as AspectPreset)}>
      {ASPECT_PRESETS.map((id) => (
        <option key={id} value={id}>{ASPECT_LABELS[id]}</option>
      ))}
    </select>
  );
}
