import { CUSTOM } from '@/lib/presets';
import type { NoiseLevels } from '@/audio/types';

export interface MixState {
  carrierHz: number;
  beatHz: number;
  rampFromHz?: number;
  rampSeconds?: number;
  binauralVolume: number;
  noise: NoiseLevels;
}

export interface TimerOption {
  label: string;
  seconds: number; // 0 = infinite
}

export const TIMER_OPTIONS: TimerOption[] = [
  { label: '15 min', seconds: 15 * 60 },
  { label: '30 min', seconds: 30 * 60 },
  { label: '60 min', seconds: 60 * 60 },
  { label: 'Infinite', seconds: 0 },
];

export const CARRIER_LIMITS = { min: CUSTOM.carrierMin, max: CUSTOM.carrierMax };
export const BEAT_LIMITS = { min: CUSTOM.beatMin, max: CUSTOM.beatMax };
