import type { NoiseLayerKey, NoiseLevels } from './types';

export const LAYER_BALANCE: Record<NoiseLayerKey, number> = {
  brown: 0.45,
  pink: 0.45,
  rain: 0.35,
  ocean: 0.7,
  hearth: 0.4,
  forest: 0.42,
  stream: 0.38,
  drone: 0.32,
};

export const RAIN = {
  BODY_LOWPASS_HZ: 1400,
  BODY_HIGHPASS_HZ: 400,
  DRIFT_RATE_HZ: 0.07,
  DRIFT_DEPTH: 0.25,
  DROPLETS_PER_SEC: 7,
  DROPLET_HZ: 2400,
  DROPLET_LEN_S: 0.02,
  THUNDER_MIN_GAP_S: 22,
  THUNDER_MAX_GAP_S: 55,
  THUNDER_CENTER_HZ: 60,
  THUNDER_PEAK: 0.9,
  THUNDER_SWELL_S: 2.5,
  THUNDER_DECAY_S: 7,
} as const;

export const OCEAN = {
  PERIOD_S: 12,
  LOWPASS_HZ: 800,
  HIGHPASS_HZ: 120,
  SWELL: 0.55,
  BASE: 0.45,
} as const;

export const HEARTH = {
  BANDPASS_HZ: 190,
  BANDPASS_Q: 0.6,
  GUST_RATE_HZ: 0.05,
  GUST_DEPTH: 0.3,
} as const;

export const WARMTH_LOWPASS_HZ = 400;

export interface BuiltLayerGroup {
  bus: GainNode;
  sources: (AudioScheduledSourceNode | number)[];
}

/**
 * Builds the two hard-panned binaural sines through a shared warmth low-pass
 * (400 Hz) so the tones feel velvety rather than piercing.
 */
export function buildBinauralVoices(
  ctx: BaseAudioContext,
  carrierHz: number,
  beatHz: number
) {
  const warmth = ctx.createBiquadFilter();
  warmth.type = 'lowpass';
  warmth.frequency.value = WARMTH_LOWPASS_HZ;
  warmth.Q.value = 0.5;

  const mkVoice = (pan: number) => {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = pan < 0 ? carrierHz : carrierHz + beatHz;
    const panner = ctx.createStereoPanner();
    panner.pan.value = pan;
    const voice = ctx.createGain();
    voice.gain.value = 0.5;
    osc.connect(voice).connect(panner).connect(warmth);
    osc.start();
    return { osc, panner, voice };
  };

  const left = mkVoice(-1);
  const right = mkVoice(1);
  return { warmth, left, right };
}

/** Deep rumbling brown-noise bed. */
export function buildBrownLayer(ctx: BaseAudioContext, level: number): BuiltLayerGroup {
  const bus = ctx.createGain();
  bus.gain.value = level;

  const src = loopedNoise(ctx, 'brown', 6);
  const balance = ctx.createGain();
  balance.gain.value = LAYER_BALANCE.brown;
  src.connect(balance).connect(bus);
  src.start();

  return { bus, sources: [src] };
}

/** Soft balanced pink-noise static. */
export function buildPinkLayer(ctx: BaseAudioContext, level: number): BuiltLayerGroup {
  const bus = ctx.createGain();
  bus.gain.value = level;

  const src = loopedNoise(ctx, 'pink', 6);
  const balance = ctx.createGain();
  balance.gain.value = LAYER_BALANCE.pink;
  src.connect(balance).connect(bus);
  src.start();

  return { bus, sources: [src] };
}

/**
 * Heavy rain: band-limited pink-noise body with slow organic drift,
 * high-frequency droplet transients, and scheduled distant thunder rumbles.
 */
export function buildRainLayers(
  ctx: BaseAudioContext,
  level: number,
  mode: 'live' | 'offline' = 'live',
  durationSeconds = 0
): BuiltLayerGroup {
  const bus = ctx.createGain();
  bus.gain.value = level;
  const sources: (AudioScheduledSourceNode | number)[] = [];

  const bodySrc = loopedNoise(ctx, 'pink', 6);
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = RAIN.BODY_HIGHPASS_HZ;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = RAIN.BODY_LOWPASS_HZ;
  const bodyGain = ctx.createGain();
  bodyGain.gain.value = LAYER_BALANCE.rain;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = RAIN.DRIFT_RATE_HZ;
  const lfoDepth = ctx.createGain();
  lfoDepth.gain.value = LAYER_BALANCE.rain * RAIN.DRIFT_DEPTH;
  lfo.connect(lfoDepth).connect(bodyGain.gain);
  lfo.start();
  bodySrc.connect(hp).connect(lp).connect(bodyGain).connect(bus);
  bodySrc.start();
  sources.push(bodySrc, lfo);

  // Droplet transients: short band-passed pings sharing one tiny buffer.
  const dropletBuf = createNoiseBuffer(ctx, 'pink', RAIN.DROPLET_LEN_S + 0.02);
  const dropGain = ctx.createGain();
  dropGain.gain.value = 0.12;
  dropGain.connect(bus);

  const spawnDroplet = (at: number) => {
    const ping = ctx.createBufferSource();
    ping.buffer = dropletBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = RAIN.DROPLET_HZ * (0.8 + Math.random() * 0.5);
    bp.Q.value = 9;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(1, at + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, at + RAIN.DROPLET_LEN_S);
    ping.connect(bp).connect(env).connect(dropGain);
    ping.start(at);
    ping.stop(at + RAIN.DROPLET_LEN_S + 0.05);
  };

  if (mode === 'offline') {
    for (let t = 0.4; t < durationSeconds; t += 1 / RAIN.DROPLETS_PER_SEC) {
      spawnDroplet(t + (Math.random() - 0.5) * 0.12);
    }
  } else {
    const spawn = () => {
      spawnDroplet(ctx.currentTime);
      sources.push(
        window.setTimeout(spawn, 1000 / RAIN.DROPLETS_PER_SEC + (Math.random() - 0.5) * 180)
      );
    };
    sources.push(window.setTimeout(spawn, 400));
  }

  // Distant thunder: 40–80 Hz shaped noise swells every 22–55 s.
  const thunderGain = ctx.createGain();
  thunderGain.gain.value = 0.8;
  thunderGain.connect(bus);

  const spawnThunder = (at: number) => {
    const rumble = loopedNoise(ctx, 'brown', 4);
    const lpT = ctx.createBiquadFilter();
    lpT.type = 'lowpass';
    lpT.frequency.value = RAIN.THUNDER_CENTER_HZ * (0.8 + Math.random() * 0.6);
    lpT.Q.value = 1.2;
    const env = ctx.createGain();
    const peak = RAIN.THUNDER_PEAK * (0.5 + Math.random() * 0.5);
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(peak, at + RAIN.THUNDER_SWELL_S);
    env.gain.exponentialRampToValueAtTime(0.0001, at + RAIN.THUNDER_SWELL_S + RAIN.THUNDER_DECAY_S);
    rumble.connect(lpT).connect(env).connect(thunderGain);
    rumble.start(at);
    rumble.stop(at + RAIN.THUNDER_SWELL_S + RAIN.THUNDER_DECAY_S + 0.1);
  };

  if (mode === 'offline') {
    for (let t = 6 + Math.random() * 10; t < durationSeconds; ) {
      spawnThunder(t);
      t += RAIN.THUNDER_MIN_GAP_S + Math.random() * (RAIN.THUNDER_MAX_GAP_S - RAIN.THUNDER_MIN_GAP_S);
    }
  } else {
    const schedule = () => {
      spawnThunder(ctx.currentTime);
      const gap =
        RAIN.THUNDER_MIN_GAP_S + Math.random() * (RAIN.THUNDER_MAX_GAP_S - RAIN.THUNDER_MIN_GAP_S);
      sources.push(window.setTimeout(schedule, gap * 1000));
    };
    sources.push(window.setTimeout(schedule, (6 + Math.random() * 10) * 1000));
  }

  return { bus, sources };
}

/**
 * Ocean waves: 12-second breathing tide. A slow LFO swells a low-passed
 * noise bed, mirroring the 4-7-8-inspired rise and recede.
 */
export function buildOceanLayer(ctx: BaseAudioContext, level: number): BuiltLayerGroup {
  const bus = ctx.createGain();
  bus.gain.value = level;

  const src = loopedNoise(ctx, 'pink', 6);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = OCEAN.LOWPASS_HZ;
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = OCEAN.HIGHPASS_HZ;

  const gain = ctx.createGain();
  gain.gain.value = LAYER_BALANCE.ocean * OCEAN.BASE;

  // LFO at 1/12 Hz -> one full tide (swell + recede) every 12 s.
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 1 / OCEAN.PERIOD_S;
  const depth = ctx.createGain();
  depth.gain.value = LAYER_BALANCE.ocean * OCEAN.SWELL * 0.65;
  lfo.connect(depth).connect(gain.gain);
  lfo.start();

  src.connect(hp).connect(lp).connect(gain).connect(bus);
  src.start();
  return { bus, sources: [src, lfo] };
}

/** Warm hearth / wind: bandpass airflow with a slow gust drift. */
export function buildHearthLayer(ctx: BaseAudioContext, level: number): BuiltLayerGroup {
  const bus = ctx.createGain();
  bus.gain.value = level;

  const src = loopedNoise(ctx, 'brown', 6);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = HEARTH.BANDPASS_HZ;
  bp.Q.value = HEARTH.BANDPASS_Q;
  const gain = ctx.createGain();
  gain.gain.value = LAYER_BALANCE.hearth;

  const lfo = ctx.createOscillator();
  lfo.frequency.value = HEARTH.GUST_RATE_HZ;
  const depth = ctx.createGain();
  depth.gain.value = LAYER_BALANCE.hearth * HEARTH.GUST_DEPTH;
  lfo.connect(depth).connect(gain.gain);
  lfo.start();

  src.connect(bp).connect(gain).connect(bus);
  src.start();
  return { bus, sources: [src, lfo] };
}

/**
 * Night forest: soft nocturnal breeze through leaves with gentle, sparse
 * distant cricket chirps for deep sleep ambiance.
 */
export function buildForestLayer(
  ctx: BaseAudioContext,
  level: number,
  mode: 'live' | 'offline' = 'live',
  durationSeconds = 0
): BuiltLayerGroup {
  const bus = ctx.createGain();
  bus.gain.value = level;
  const sources: (AudioScheduledSourceNode | number)[] = [];

  const breeze = loopedNoise(ctx, 'pink', 6);
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 180;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 580;

  const breezeGain = ctx.createGain();
  breezeGain.gain.value = LAYER_BALANCE.forest;

  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.04;
  const lfoDepth = ctx.createGain();
  lfoDepth.gain.value = LAYER_BALANCE.forest * 0.25;
  lfo.connect(lfoDepth).connect(breezeGain.gain);
  lfo.start();

  breeze.connect(hp).connect(lp).connect(breezeGain).connect(bus);
  breeze.start();
  sources.push(breeze, lfo);

  // Soft distant cricket chirps (3–4 short pulses at ~4.3 kHz).
  const chirpGain = ctx.createGain();
  chirpGain.gain.value = 0.035;
  chirpGain.connect(bus);

  const spawnChirp = (at: number) => {
    const pulses = 3 + Math.floor(Math.random() * 2);
    const freq = 4150 + Math.random() * 450;
    for (let i = 0; i < pulses; i++) {
      const t = at + i * 0.048;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(1, t + 0.008);
      env.gain.exponentialRampToValueAtTime(0.001, t + 0.032);
      osc.connect(env).connect(chirpGain);
      osc.start(t);
      osc.stop(t + 0.035);
    }
  };

  if (mode === 'offline') {
    for (let t = 1.5 + Math.random() * 3; t < durationSeconds; ) {
      spawnChirp(t);
      t += 3 + Math.random() * 5.5;
    }
  } else {
    const schedule = () => {
      spawnChirp(ctx.currentTime);
      sources.push(window.setTimeout(schedule, (3 + Math.random() * 5.5) * 1000));
    };
    sources.push(window.setTimeout(schedule, (1.5 + Math.random() * 2.5) * 1000));
  }

  return { bus, sources };
}

/**
 * Mountain stream: dual-band flowing water with gentle bubbling filter
 * modulation — ideal for both sleep masking and calm focus.
 */
export function buildStreamLayer(ctx: BaseAudioContext, level: number): BuiltLayerGroup {
  const bus = ctx.createGain();
  bus.gain.value = level;

  // Low water bed
  const bedSrc = loopedNoise(ctx, 'pink', 6);
  const bedBp = ctx.createBiquadFilter();
  bedBp.type = 'bandpass';
  bedBp.frequency.value = 620;
  bedBp.Q.value = 0.7;
  const bedGain = ctx.createGain();
  bedGain.gain.value = LAYER_BALANCE.stream * 0.7;
  bedSrc.connect(bedBp).connect(bedGain).connect(bus);
  bedSrc.start();

  // Bubbling upper shimmer
  const shimmerSrc = loopedNoise(ctx, 'pink', 6);
  const shimmerBp = ctx.createBiquadFilter();
  shimmerBp.type = 'bandpass';
  shimmerBp.frequency.value = 1750;
  shimmerBp.Q.value = 1.8;

  const freqLfo = ctx.createOscillator();
  freqLfo.frequency.value = 0.23;
  const freqDepth = ctx.createGain();
  freqDepth.gain.value = 340;
  freqLfo.connect(freqDepth).connect(shimmerBp.frequency);
  freqLfo.start();

  const shimmerGain = ctx.createGain();
  shimmerGain.gain.value = LAYER_BALANCE.stream * 0.35;
  const ampLfo = ctx.createOscillator();
  ampLfo.frequency.value = 0.37;
  const ampDepth = ctx.createGain();
  ampDepth.gain.value = LAYER_BALANCE.stream * 0.1;
  ampLfo.connect(ampDepth).connect(shimmerGain.gain);
  ampLfo.start();

  shimmerSrc.connect(shimmerBp).connect(shimmerGain).connect(bus);
  shimmerSrc.start();

  return { bus, sources: [bedSrc, shimmerSrc, freqLfo, ampLfo] };
}

/**
 * Deep warm drone: detuned sub-harmonic C2/G2 pad through a soft 180 Hz
 * low-pass filter with slow breathing modulation.
 */
export function buildDroneLayer(ctx: BaseAudioContext, level: number): BuiltLayerGroup {
  const bus = ctx.createGain();
  bus.gain.value = level;

  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 180;
  lp.Q.value = 0.6;

  const padGain = ctx.createGain();
  padGain.gain.value = LAYER_BALANCE.drone;

  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.05;
  const lfoDepth = ctx.createGain();
  lfoDepth.gain.value = LAYER_BALANCE.drone * 0.2;
  lfo.connect(lfoDepth).connect(padGain.gain);
  lfo.start();

  const osc1 = ctx.createOscillator();
  osc1.type = 'sine';
  osc1.frequency.value = 65.41; // C2

  const osc2 = ctx.createOscillator();
  osc2.type = 'sine';
  osc2.frequency.value = 65.71; // gentle 0.3 Hz shimmer

  const osc3 = ctx.createOscillator();
  osc3.type = 'triangle';
  osc3.frequency.value = 98.0; // G2 fifth
  const fifthGain = ctx.createGain();
  fifthGain.gain.value = 0.28;

  osc1.connect(lp);
  osc2.connect(lp);
  osc3.connect(fifthGain).connect(lp);
  lp.connect(padGain).connect(bus);

  osc1.start();
  osc2.start();
  osc3.start();

  return { bus, sources: [osc1, osc2, osc3, lfo] };
}

export function buildLayerByKey(
  key: NoiseLayerKey,
  ctx: BaseAudioContext,
  level: number,
  mode: 'live' | 'offline' = 'live',
  durationSeconds = 0
): BuiltLayerGroup {
  switch (key) {
    case 'brown':
      return buildBrownLayer(ctx, level);
    case 'pink':
      return buildPinkLayer(ctx, level);
    case 'rain':
      return buildRainLayers(ctx, level, mode, durationSeconds);
    case 'ocean':
      return buildOceanLayer(ctx, level);
    case 'hearth':
      return buildHearthLayer(ctx, level);
    case 'forest':
      return buildForestLayer(ctx, level, mode, durationSeconds);
    case 'stream':
      return buildStreamLayer(ctx, level);
    case 'drone':
      return buildDroneLayer(ctx, level);
  }
}

export function stopLayerGroup(group: BuiltLayerGroup | null) {
  if (!group) return;
  for (const s of group.sources) {
    if (typeof s === 'number') {
      window.clearTimeout(s);
    } else {
      try {
        s.stop();
      } catch {
        /* already stopped */
      }
    }
  }
  group.bus.disconnect();
}

function loopedNoise(
  ctx: BaseAudioContext,
  kind: 'brown' | 'pink',
  seconds: number
): AudioBufferSourceNode {
  const src = ctx.createBufferSource();
  src.buffer = createNoiseBuffer(ctx, kind, seconds);
  src.loop = true;
  return src;
}

export function createNoiseBuffer(
  ctx: BaseAudioContext,
  kind: 'brown' | 'pink',
  seconds = 6
): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const fade = Math.floor(sampleRate * 0.05);
  const length = Math.floor(sampleRate * seconds);
  const raw = ctx.createBuffer(2, length + fade, sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const data = raw.getChannelData(ch);
    let lastBrown = 0;
    let b0 = 0,
      b1 = 0,
      b2 = 0,
      b3 = 0,
      b4 = 0,
      b5 = 0,
      b6 = 0;

    for (let i = 0; i < length + fade; i++) {
      const white = Math.random() * 2 - 1;

      if (kind === 'brown') {
        // Paul Kellet's brown-noise integrator.
        lastBrown = (lastBrown + 0.02 * white) / 1.02;
        data[i] = lastBrown * 3.5;
      } else {
        // Paul Kellet's economical pink-noise filter.
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
        b6 = white * 0.115926;
      }
    }
  }

  // Crossfade the tail into the head so the loop seam is inaudible.
  const buffer = ctx.createBuffer(2, length, sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const s = raw.getChannelData(ch);
    const out = buffer.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      if (i < fade) {
        const t = i / fade;
        out[i] = s[length + i] * (1 - t) + s[i] * t;
      } else {
        out[i] = s[i];
      }
    }
  }

  return buffer;
}

export type { NoiseLayerKey, NoiseLevels };
