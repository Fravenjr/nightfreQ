import { buildBinauralVoices, buildLayerByKey } from './layers';
import type { NoiseLayerKey } from './types';
import type { MixState } from '@/lib/mix';

/**
 * Renders the exact current mix offline (binaural pair through the warmth
 * filter + every active ambient layer, including scheduled droplets, thunder,
 * and forest crickets) and returns a 16-bit PCM WAV Blob.
 */
export async function renderMixToWav(mix: MixState, seconds: number): Promise<Blob> {
  const sampleRate = 44100;
  const ctx = new OfflineAudioContext(2, sampleRate * seconds, sampleRate);

  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  // Long, gentle entry — this file is played at bedtime, so no timer fade.
  master.gain.setValueAtTime(0, 0);
  master.gain.linearRampToValueAtTime(1, 3);

  const { warmth, right } = buildBinauralVoices(ctx, mix.carrierHz, mix.beatHz);
  const beatGain = ctx.createGain();
  beatGain.gain.value = mix.binauralVolume;
  warmth.connect(beatGain).connect(master);

  if (mix.rampFromHz !== undefined && mix.rampSeconds && mix.rampSeconds > 0) {
    const rampS = Math.min(mix.rampSeconds, seconds);
    right.osc.frequency.setValueAtTime(mix.carrierHz + mix.rampFromHz, 0);
    right.osc.frequency.linearRampToValueAtTime(
      mix.carrierHz + mix.beatHz,
      rampS
    );
  }

  for (const key of Object.keys(mix.noise) as NoiseLayerKey[]) {
    const level = mix.noise[key];
    if (level > 0) {
      const group = buildLayerByKey(key, ctx, level, 'offline', seconds);
      group.bus.connect(master);
    }
  }

  const rendered = await ctx.startRendering();
  return encodeWav(rendered);
}

function encodeWav(buffer: AudioBuffer): Blob {
  const numCh = buffer.numberOfChannels;
  const len = buffer.length;
  const bytesPerSample = 2;
  const dataSize = len * numCh * bytesPerSample;
  const ab = new ArrayBuffer(44 + dataSize);
  const view = new DataView(ab);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numCh, true);
  view.setUint32(24, buffer.sampleRate, true);
  view.setUint32(28, buffer.sampleRate * numCh * bytesPerSample, true);
  view.setUint16(32, numCh * bytesPerSample, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels: Float32Array[] = [];
  for (let ch = 0; ch < numCh; ch++) channels.push(buffer.getChannelData(ch));

  let offset = 44;
  for (let i = 0; i < len; i++) {
    for (let ch = 0; ch < numCh; ch++) {
      const s = Math.max(-1, Math.min(1, channels[ch][i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([ab], { type: 'audio/wav' });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
