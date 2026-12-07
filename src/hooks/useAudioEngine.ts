import { useCallback, useEffect, useRef, useState } from 'react';
import {
  buildBinauralVoices,
  buildLayerByKey,
  stopLayerGroup,
  type BuiltLayerGroup,
} from '@/audio/layers';
import { EMPTY_NOISE, type NoiseLayerKey, type NoiseLevels } from '@/audio/types';
import type { MixState } from '@/lib/mix';

const RAMP_S = 0.5;

const LAYER_KEYS: NoiseLayerKey[] = [
  'brown',
  'pink',
  'rain',
  'ocean',
  'hearth',
  'forest',
  'stream',
  'drone',
];

export function useAudioEngine() {
  const ctxRef = useRef<AudioContext | null>(null);
  const graphRef = useRef<Graph | null>(null);
  const mixRef = useRef<MixState>({
    carrierHz: 136.1,
    beatHz: 2,
    binauralVolume: 0.6,
    noise: { ...EMPTY_NOISE, brown: 0.55 },
  });
  const [isPlaying, setIsPlaying] = useState(false);
  const isPlayingRef = useRef(false);
  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  const ensureGraph = useCallback(() => {
    if (!ctxRef.current) {
      const ctx = new AudioContext();
      ctxRef.current = ctx;
      graphRef.current = buildGraph(ctx, mixRef.current);
    }
    return graphRef.current!;
  }, []);

  const play = useCallback(async () => {
    const g = ensureGraph();
    await g.ctx.resume();
    const now = g.ctx.currentTime;
    rampParam(g.master.gain, 1, now);
    setIsPlaying(true);
  }, [ensureGraph]);

  const pause = useCallback(() => {
    if (!ctxRef.current || !graphRef.current) {
      setIsPlaying(false);
      return;
    }
    const g = graphRef.current;
    const now = g.ctx.currentTime;
    g.master.gain.cancelScheduledValues(now);
    g.master.gain.setValueAtTime(g.master.gain.value, now);
    g.master.gain.linearRampToValueAtTime(0, now + RAMP_S);
    window.setTimeout(() => {
      if (!isPlayingRef.current) void g.ctx.suspend();
    }, RAMP_S * 1000 + 60);
    setIsPlaying(false);
  }, []);

  const setBinaural = useCallback((carrierHz: number, beatHz: number) => {
    mixRef.current = { ...mixRef.current, carrierHz, beatHz };
    if (!ctxRef.current || !graphRef.current) return;
    const { left, right } = graphRef.current;
    const now = ctxRef.current.currentTime;
    rampParam(left.osc.frequency, carrierHz, now);
    rampParam(right.osc.frequency, carrierHz + beatHz, now);
  }, []);

  const setBeatRamp = useCallback((fromHz: number, toHz: number, seconds: number) => {
    if (!ctxRef.current || !graphRef.current) return;
    const { right } = graphRef.current;
    const carrier = mixRef.current.carrierHz;
    const now = ctxRef.current.currentTime;
    right.osc.frequency.cancelScheduledValues(now);
    right.osc.frequency.setValueAtTime(carrier + fromHz, now);
    right.osc.frequency.linearRampToValueAtTime(carrier + toHz, now + seconds);
  }, []);

  const setBinauralVolume = useCallback((v: number) => {
    mixRef.current = { ...mixRef.current, binauralVolume: v };
    if (!ctxRef.current || !graphRef.current) return;
    rampParam(graphRef.current.beatGain.gain, v, ctxRef.current.currentTime);
  }, []);

  const setNoise = useCallback((levels: NoiseLevels) => {
    mixRef.current = { ...mixRef.current, noise: levels };
    if (!ctxRef.current || !graphRef.current) return;
    const g = graphRef.current;
    const now = g.ctx.currentTime;

    for (const key of LAYER_KEYS) {
      const target = levels[key];
      const existing = g.layers[key];
      if (!existing && target > 0) {
        const created = buildLayerByKey(key, g.ctx, 0, 'live', 0);
        created.bus.connect(g.master);
        g.layers[key] = created;
        rampParam(created.bus.gain, target, now);
      } else if (existing) {
        rampParam(existing.bus.gain, target, now);
      }
    }
  }, []);

  /** Master fade used by the sleep timer's smart fade-out. v: 0..1 */
  const setMasterVolume = useCallback((v: number, seconds = RAMP_S) => {
    if (!ctxRef.current || !graphRef.current) return;
    const now = ctxRef.current.currentTime;
    const gain = graphRef.current.master.gain;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value, now);
    gain.linearRampToValueAtTime(v, now + seconds);
  }, []);

  const suspend = useCallback(async () => {
    if (ctxRef.current && ctxRef.current.state === 'running') {
      await ctxRef.current.suspend();
    }
    setIsPlaying(false);
  }, []);

  useEffect(() => {
    return () => {
      if (graphRef.current) {
        const g = graphRef.current;
        for (const key of LAYER_KEYS) {
          stopLayerGroup(g.layers[key]);
        }
        try {
          g.left.osc.stop();
          g.right.osc.stop();
        } catch {
          /* already stopped */
        }
        g.master.disconnect();
      }
      void ctxRef.current?.close();
    };
  }, []);

  return {
    isPlaying,
    play,
    pause,
    setBinaural,
    setBeatRamp,
    setBinauralVolume,
    setNoise,
    setMasterVolume,
    suspend,
  };
}

export interface Graph {
  ctx: AudioContext;
  master: GainNode;
  beatGain: GainNode;
  left: ReturnType<typeof buildBinauralVoices>['left'];
  right: ReturnType<typeof buildBinauralVoices>['right'];
  layers: Record<NoiseLayerKey, BuiltLayerGroup | null>;
}

function buildGraph(ctx: AudioContext, mix: MixState): Graph {
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);

  const { warmth, left, right } = buildBinauralVoices(
    ctx,
    mix.carrierHz,
    mix.beatHz
  );
  const beatGain = ctx.createGain();
  beatGain.gain.value = mix.binauralVolume;
  warmth.connect(beatGain).connect(master);

  const layers = {} as Record<NoiseLayerKey, BuiltLayerGroup | null>;
  for (const key of LAYER_KEYS) {
    const level = mix.noise[key];
    if (level > 0) {
      const group = buildLayerByKey(key, ctx, level, 'live', 0);
      group.bus.connect(master);
      layers[key] = group;
    } else {
      layers[key] = null;
    }
  }

  return { ctx, master, beatGain, left, right, layers };
}

function rampParam(param: AudioParam, target: number, now: number) {
  param.cancelScheduledValues(now);
  param.setValueAtTime(param.value, now);
  param.linearRampToValueAtTime(target, now + RAMP_S);
}
