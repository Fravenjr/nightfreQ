import { CUSTOM } from './presets';
import { EMPTY_NOISE, type NoiseLevels } from '@/audio/types';

export interface CustomPreset {
  id: string;
  name: string;
  carrierHz: number;
  beatHz: number;
  binauralVolume: number;
  noise: NoiseLevels;
}

const KEY = 'nightfreq.customPresets';

export function loadCustomPresets(): CustomPreset[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (p): p is CustomPreset =>
          p &&
          typeof p.id === 'string' &&
          typeof p.name === 'string' &&
          typeof p.carrierHz === 'number' &&
          p.carrierHz >= CUSTOM.carrierMin &&
          p.carrierHz <= CUSTOM.carrierMax &&
          typeof p.beatHz === 'number' &&
          p.beatHz >= CUSTOM.beatMin &&
          p.beatHz <= CUSTOM.beatMax &&
          typeof p.noise === 'object' &&
          p.noise !== null
      )
      .map((p) => ({
        ...p,
        binauralVolume: typeof p.binauralVolume === 'number' ? p.binauralVolume : 0.6,
        noise: { ...EMPTY_NOISE, ...p.noise },
      }));
  } catch {
    return [];
  }
}

export function saveCustomPreset(p: CustomPreset): CustomPreset[] {
  const all = loadCustomPresets();
  const next = [...all, p].slice(-10);
  localStorage.setItem(KEY, JSON.stringify(next));
  return next;
}

export function deleteCustomPreset(id: string): CustomPreset[] {
  const next = loadCustomPresets().filter((p) => p.id !== id);
  localStorage.setItem(KEY, JSON.stringify(next));
  return next;
}
