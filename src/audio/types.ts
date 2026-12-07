export type NoiseLayerKey =
  | 'brown'
  | 'pink'
  | 'rain'
  | 'ocean'
  | 'hearth'
  | 'forest'
  | 'stream'
  | 'drone';

export type NoiseLevels = Record<NoiseLayerKey, number>;

export const EMPTY_NOISE: NoiseLevels = {
  brown: 0,
  pink: 0,
  rain: 0,
  ocean: 0,
  hearth: 0,
  forest: 0,
  stream: 0,
  drone: 0,
};
