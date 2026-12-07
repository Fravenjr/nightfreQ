import { useState } from 'react';
import { Check } from 'lucide-react';
import type { Preset, PresetCategory } from '@/lib/presets';
import type { CustomPreset } from '@/lib/customPresets';

interface Props {
  presets: Preset[];
  customPresets: CustomPreset[];
  activeId: string | null;
  onSelectPreset: (p: Preset) => void;
  onSelectCustom: (p: CustomPreset) => void;
  onDeleteCustom: (id: string) => void;
}

type Filter = 'all' | PresetCategory;

export default function PresetGrid({
  presets,
  customPresets,
  activeId,
  onSelectPreset,
  onSelectCustom,
  onDeleteCustom,
}: Props) {
  const [filter, setFilter] = useState<Filter>('all');

  const visible =
    filter === 'all' ? presets : presets.filter((p) => p.category === filter);

  return (
    <div className="space-y-3">
      <div className="flex gap-1.5">
        {(['all', 'sleep', 'focus'] as const).map((tab) => {
          const active = filter === tab;
          return (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`rounded-full px-3 py-1 text-[11px] font-medium capitalize transition-colors ${
                active
                  ? 'bg-solar-500/20 text-solar-300 border border-solar-500/40'
                  : 'border border-solar-500/10 text-amber-100/40 hover:text-amber-100/70'
              }`}
            >
              {tab}
            </button>
          );
        })}
      </div>

      <div className="space-y-2">
        {visible.map((p) => {
          const active = activeId === p.id;
          return (
            <button
              key={p.id}
              onClick={() => onSelectPreset(p)}
              className={`flex w-full items-center justify-between rounded-xl border px-4 py-3.5 text-left transition-all duration-300 ${
                active
                  ? 'border-solar-500/60 bg-solar-600/15'
                  : 'border-solar-500/15 bg-amber-950/15 hover:border-solar-500/35'
              } backdrop-blur-md`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-amber-50/90">{p.name}</span>
                  <span className="rounded bg-solar-500/10 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-solar-300/70">
                    {p.category}
                  </span>
                </div>
                <div className="text-xs text-amber-100/40">{p.tagline}</div>
              </div>
              {active && <Check className="h-4 w-4 shrink-0 text-solar-400" />}
            </button>
          );
        })}
      </div>

      {customPresets.length > 0 && (
        <div className="pt-2">
          <div className="px-1 pb-2 text-[11px] uppercase tracking-widest text-amber-100/30">
            My Presets
          </div>
          <div className="space-y-2">
            {customPresets.map((p) => {
              const active = activeId === p.id;
              return (
                <div
                  key={p.id}
                  className={`flex w-full items-center justify-between rounded-xl border px-4 py-3.5 backdrop-blur-md transition-all duration-300 ${
                    active
                      ? 'border-solar-500/60 bg-solar-600/15'
                      : 'border-solar-500/15 bg-amber-950/15'
                  }`}
                >
                  <button onClick={() => onSelectCustom(p)} className="flex-1 text-left">
                    <div className="text-sm font-medium text-amber-50/90">{p.name}</div>
                    <div className="text-xs text-amber-100/40">
                      {p.carrierHz} Hz carrier · {p.beatHz} Hz beat
                    </div>
                  </button>
                  <button
                    onClick={() => onDeleteCustom(p.id)}
                    aria-label={`Delete ${p.name}`}
                    className="ml-3 text-xs text-amber-100/30 hover:text-red-400/80"
                  >
                    Delete
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
