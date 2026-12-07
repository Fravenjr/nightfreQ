import type { NoiseLayerKey, NoiseLevels } from '@/audio/types';

interface SliderProps {
  label: string;
  value: number; // 0..1
  onChange: (v: number) => void;
}

export function VolumeSlider({ label, value, onChange }: SliderProps) {
  return (
    <div>
      <div className="flex items-center justify-between pb-2">
        <span className="text-sm text-amber-50/80">{label}</span>
        <span className="text-xs tabular-nums text-amber-100/40">
          {Math.round(value * 100)}%
        </span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={Math.round(value * 100)}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        className="nf-range"
        aria-label={`${label} volume`}
      />
    </div>
  );
}

interface FreqSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  onChange: (v: number) => void;
}

export function FrequencySlider({
  label,
  value,
  min,
  max,
  unit,
  onChange,
}: FreqSliderProps) {
  return (
    <div>
      <div className="flex items-center justify-between pb-2">
        <span className="text-sm text-amber-50/80">{label}</span>
        <span className="text-xs tabular-nums text-amber-100/40">
          {value} {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={unit === 'Hz' && max <= 20 ? 0.5 : 1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="nf-range"
        aria-label={label}
      />
    </div>
  );
}

const LAYER_LABELS: { key: NoiseLayerKey; label: string }[] = [
  { key: 'brown', label: 'Brown Noise' },
  { key: 'pink', label: 'Pink Noise' },
  { key: 'rain', label: 'Rain & Thunder' },
  { key: 'ocean', label: 'Ocean Tides' },
  { key: 'forest', label: 'Night Forest' },
  { key: 'stream', label: 'Mountain Stream' },
  { key: 'hearth', label: 'Hearth & Wind' },
  { key: 'drone', label: 'Deep Warm Drone' },
];

interface AmbientSlidersProps {
  noise: NoiseLevels;
  onChange: (next: NoiseLevels) => void;
}

export function AmbientSliders({ noise, onChange }: AmbientSlidersProps) {
  return (
    <div className="space-y-4">
      {LAYER_LABELS.map(({ key, label }) => (
        <VolumeSlider
          key={key}
          label={label}
          value={noise[key]}
          onChange={(v) => onChange({ ...noise, [key]: v })}
        />
      ))}
    </div>
  );
}
