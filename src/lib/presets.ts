import { EMPTY_NOISE, type NoiseLevels } from '@/audio/types';

export type PresetCategory = 'sleep' | 'focus';

export interface Preset {
  id: string;
  name: string;
  category: PresetCategory;
  tagline: string;
  beatHz: number;
  carrierHz: number;
  ramp?: { fromHz: number };
  noise: NoiseLevels;
}

export const PRESETS: Preset[] = [
  // Sleep variations
  {
    id: 'deep-sleep',
    name: 'Deep Sleep',
    category: 'sleep',
    tagline: 'Delta 2 Hz · brown noise bed',
    beatHz: 2,
    carrierHz: 136.1,
    noise: { ...EMPTY_NOISE, brown: 0.55 },
  },
  {
    id: 'rem-drift',
    name: 'Night Forest Drift',
    category: 'sleep',
    tagline: 'Theta 4.5 Hz · crickets & soft rain',
    beatHz: 4.5,
    carrierHz: 174,
    noise: { ...EMPTY_NOISE, forest: 0.55, rain: 0.25 },
  },
  {
    id: 'solar-sunset-drift',
    name: 'Solar Sunset Drift',
    category: 'sleep',
    tagline: '10 → 2.5 Hz ramp · rain & thunder',
    beatHz: 2.5,
    carrierHz: 174,
    ramp: { fromHz: 10 },
    noise: { ...EMPTY_NOISE, rain: 0.6 },
  },
  {
    id: 'midnight-tide',
    name: 'Midnight Tide',
    category: 'sleep',
    tagline: 'Delta 1.5 Hz · ocean waves & warm drone',
    beatHz: 1.5,
    carrierHz: 128,
    noise: { ...EMPTY_NOISE, ocean: 0.55, drone: 0.3 },
  },
  {
    id: 'quiet-mind',
    name: 'Quiet Mind',
    category: 'sleep',
    tagline: 'Theta 5 Hz · ocean tides',
    beatHz: 5,
    carrierHz: 174,
    noise: { ...EMPTY_NOISE, ocean: 0.5 },
  },
  {
    id: 'warm-resonance',
    name: '432Hz Warm Hearth',
    category: 'sleep',
    tagline: 'Theta 6 Hz · hearth & mountain stream',
    beatHz: 6,
    carrierHz: 432,
    noise: { ...EMPTY_NOISE, hearth: 0.5, stream: 0.25 },
  },

  // Focus variations
  {
    id: 'deep-focus',
    name: 'Deep Focus',
    category: 'focus',
    tagline: 'Alpha/Beta 14 Hz · pink noise & stream',
    beatHz: 14,
    carrierHz: 210,
    noise: { ...EMPTY_NOISE, pink: 0.35, stream: 0.4 },
  },
  {
    id: 'calm-study',
    name: 'Calm Study',
    category: 'focus',
    tagline: 'Alpha 10 Hz · soft rain & brown noise',
    beatHz: 10,
    carrierHz: 192,
    noise: { ...EMPTY_NOISE, rain: 0.45, brown: 0.25 },
  },
  {
    id: 'flow-state',
    name: 'Flow State',
    category: 'focus',
    tagline: 'Alpha 8.5 Hz · night forest & warm drone',
    beatHz: 8.5,
    carrierHz: 174,
    noise: { ...EMPTY_NOISE, forest: 0.4, drone: 0.35 },
  },
];

export const CUSTOM = {
  carrierMin: 100,
  carrierMax: 432,
  beatMin: 1,
  beatMax: 15,
};
