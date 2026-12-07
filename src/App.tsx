import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Sparkles } from 'lucide-react';
import HeadphoneBadge from '@/components/HeadphoneBadge';
import PresetGrid from '@/components/PresetGrid';
import { AmbientSliders, FrequencySlider, VolumeSlider } from '@/components/Sliders';
import SolarOrb from '@/components/SolarOrb';
import TimerBar from '@/components/TimerBar';
import WavExport from '@/components/WavExport';
import { useAudioEngine } from '@/hooks/useAudioEngine';
import { FADE_WINDOW_S, useSleepTimer } from '@/hooks/useSleepTimer';
import { PRESETS, CUSTOM, type Preset } from '@/lib/presets';
import {
  deleteCustomPreset,
  loadCustomPresets,
  saveCustomPreset,
  type CustomPreset,
} from '@/lib/customPresets';
import type { MixState, NoiseLevels, TimerOption } from '@/lib/mix';

type ActiveSource =
  | { kind: 'preset'; preset: Preset }
  | { kind: 'custom'; preset: CustomPreset };

export default function App() {
  const engine = useAudioEngine();
  const [activeSource, setActiveSource] = useState<ActiveSource>({
    kind: 'preset',
    preset: PRESETS[0],
  });
  const [binauralVolume, setBinauralVolume] = useState(0.6);
  const [noise, setNoiseState] = useState<NoiseLevels>(PRESETS[0].noise);
  const [timer, setTimer] = useState<TimerOption>({
    label: '30 min',
    seconds: 30 * 60,
  });
  const [secondsLeft, setSecondsLeft] = useState(30 * 60);
  const [isFading, setIsFading] = useState(false);
  const [customPresets, setCustomPresets] = useState<CustomPreset[]>(loadCustomPresets);
  const [saveName, setSaveName] = useState('');
  const [showSave, setShowSave] = useState(false);

  const usingCustomSliders = activeSource.kind === 'custom';
  const [carrierHz, setCarrierHz] = useState(174);
  const [beatHz, setBeatHz] = useState(5);

  const totalSeconds = timer.seconds;

  const mix: MixState = useMemo(() => {
    const ramp =
      activeSource.kind === 'preset' && activeSource.preset.ramp && totalSeconds > 0
        ? {
            rampFromHz: activeSource.preset.ramp.fromHz,
            rampSeconds: totalSeconds,
          }
        : {};
    return {
      carrierHz: usingCustomSliders ? carrierHz : activeSource.preset.carrierHz,
      beatHz: usingCustomSliders ? beatHz : activeSource.preset.beatHz,
      ...ramp,
      binauralVolume,
      noise,
    };
  }, [activeSource, carrierHz, beatHz, binauralVolume, noise, totalSeconds, usingCustomSliders]);

  const applyMix = useCallback(
    (m: MixState) => {
      engine.setBinaural(m.carrierHz, m.beatHz);
      engine.setBinauralVolume(m.binauralVolume);
      engine.setNoise(m.noise);
    },
    [engine]
  );

  // Keep the engine in sync while paused so the next play uses current values.
  useEffect(() => {
    if (!engine.isPlaying) applyMix(mix);
  }, [engine.isPlaying, applyMix, mix]);

  const handleTogglePlay = () => {
    if (engine.isPlaying) {
      engine.pause();
      return;
    }
    applyMix(mix);
    void engine.play();
    if (
      activeSource.kind === 'preset' &&
      activeSource.preset.ramp &&
      totalSeconds > 0
    ) {
      engine.setBeatRamp(
        activeSource.preset.ramp.fromHz,
        activeSource.preset.beatHz,
        secondsLeft > 0 ? secondsLeft : totalSeconds
      );
    }
  };

  const handleSelectPreset = (p: Preset) => {
    setActiveSource({ kind: 'preset', preset: p });
    setNoiseState(p.noise);
    if (engine.isPlaying) {
      engine.setBinaural(p.carrierHz, p.beatHz);
      engine.setNoise(p.noise);
      if (p.ramp && totalSeconds > 0) {
        engine.setBeatRamp(p.ramp.fromHz, p.beatHz, totalSeconds);
      }
    }
  };

  const handleSelectCustom = (p: CustomPreset) => {
    setActiveSource({ kind: 'custom', preset: p });
    setCarrierHz(p.carrierHz);
    setBeatHz(p.beatHz);
    setBinauralVolume(p.binauralVolume);
    setNoiseState(p.noise);
    if (engine.isPlaying) {
      engine.setBinaural(p.carrierHz, p.beatHz);
      engine.setBinauralVolume(p.binauralVolume);
      engine.setNoise(p.noise);
    }
  };

  const handleNoiseChange = (next: NoiseLevels) => {
    setNoiseState(next);
    engine.setNoise(next);
  };

  const handleSelectTimer = (o: TimerOption) => {
    setTimer(o);
    setSecondsLeft(o.seconds);
    setIsFading(false);
    if (o.seconds === 0 && engine.isPlaying) engine.setMasterVolume(1);
  };

  useSleepTimer(
    engine.isPlaying,
    totalSeconds,
    (left, fading) => {
      setSecondsLeft(left);
      setIsFading(fading);
      if (fading) {
        const frac = Math.max(0, left / FADE_WINDOW_S);
        engine.setMasterVolume(frac, 1);
      }
    },
    () => {
      void engine.suspend();
    }
  );

  const handleSavePreset = () => {
    const name = saveName.trim() || `Preset ${customPresets.length + 1}`;
    const next = saveCustomPreset({
      id: `${Date.now()}`,
      name,
      carrierHz,
      beatHz,
      binauralVolume,
      noise,
    });
    setCustomPresets(next);
    setSaveName('');
    setShowSave(false);
  };

  const activeLabel = activeSource.preset.name;
  const activeCarrier = usingCustomSliders ? carrierHz : activeSource.preset.carrierHz;
  const activeBeat = usingCustomSliders ? beatHz : activeSource.preset.beatHz;

  useEffect(() => {
    if (engine.isPlaying && usingCustomSliders) {
      engine.setBinaural(carrierHz, beatHz);
    }
  }, [carrierHz, beatHz, engine, engine.isPlaying, usingCustomSliders]);

  return (
    <div className="min-h-screen bg-horizon-bg px-5 pb-16 pt-10 sm:pt-14">
      <div className="mx-auto flex max-w-sm flex-col items-center gap-6">
        {/* Header */}
        <header className="flex w-full items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-solar-600/20">
              <Sparkles className="h-4 w-4 text-solar-400" />
            </div>
            <span className="text-sm font-semibold tracking-wide text-amber-50/90">
              NightFreq
            </span>
          </div>
          <span className="text-[11px] uppercase tracking-widest text-amber-100/35">
            Sleep &amp; Focus
          </span>
        </header>

        <HeadphoneBadge />

        {/* Now playing */}
        <p className="text-xs text-amber-100/40">
          {activeLabel}
          {usingCustomSliders ? ' · Custom' : ''} · {activeCarrier} Hz / {activeBeat} Hz
        </p>

        <SolarOrb
          isPlaying={engine.isPlaying}
          isFading={isFading}
          onToggle={handleTogglePlay}
        />

        {/* Timer */}
        <section className="w-full">
          <TimerBar
            selected={timer}
            isPlaying={engine.isPlaying}
            secondsLeft={secondsLeft}
            isFading={isFading}
            onSelect={handleSelectTimer}
          />
        </section>

        {/* Presets */}
        <section className="w-full">
          <h2 className="pb-2 text-[11px] uppercase tracking-widest text-amber-100/30">
            Presets
          </h2>
          <PresetGrid
            presets={PRESETS}
            customPresets={customPresets}
            activeId={activeSource.preset.id}
            onSelectPreset={handleSelectPreset}
            onSelectCustom={handleSelectCustom}
            onDeleteCustom={(id) => setCustomPresets(deleteCustomPreset(id))}
          />
        </section>

        {/* Ambient sound layers */}
        <section className="glass-card w-full space-y-5 p-5">
          <h2 className="text-[11px] uppercase tracking-widest text-amber-100/30">
            Ambient Layers
          </h2>
          <AmbientSliders noise={noise} onChange={handleNoiseChange} />
        </section>

        {/* Binaural controls */}
        <section className="glass-card w-full space-y-5 p-5">
          <h2 className="text-[11px] uppercase tracking-widest text-amber-100/30">
            Binaural
          </h2>
          <VolumeSlider
            label="Binaural Tone"
            value={binauralVolume}
            onChange={(v) => {
              setBinauralVolume(v);
              engine.setBinauralVolume(v);
            }}
          />
          {usingCustomSliders ? (
            <div className="space-y-5">
              <FrequencySlider
                label="Carrier Frequency"
                value={carrierHz}
                min={CUSTOM.carrierMin}
                max={CUSTOM.carrierMax}
                unit="Hz"
                onChange={setCarrierHz}
              />
              <FrequencySlider
                label="Beat Frequency"
                value={beatHz}
                min={CUSTOM.beatMin}
                max={CUSTOM.beatMax}
                unit="Hz"
                onChange={setBeatHz}
              />
            </div>
          ) : (
            <button
              onClick={() => {
                setActiveSource({
                  kind: 'custom',
                  preset: {
                    id: 'custom-live',
                    name: 'Custom',
                    carrierHz,
                    beatHz,
                    binauralVolume,
                    noise,
                  },
                });
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-solar-500/40 py-3 text-sm text-solar-300/90 transition-colors hover:bg-solar-600/10"
            >
              <Plus className="h-4 w-4" /> Use custom frequencies
            </button>
          )}
        </section>

        {/* Save custom preset */}
        {usingCustomSliders && (
          <section className="w-full">
            {showSave ? (
              <div className="glass-card flex gap-2 p-3">
                <input
                  value={saveName}
                  onChange={(e) => setSaveName(e.target.value)}
                  placeholder="Preset name"
                  maxLength={24}
                  className="min-w-0 flex-1 rounded-lg border border-solar-500/20 bg-amber-950/25 px-3 py-2 text-sm text-amber-50/90 placeholder:text-amber-100/25 focus:border-solar-500/50 focus:outline-none"
                />
                <button
                  onClick={handleSavePreset}
                  className="rounded-lg bg-solar-500 px-4 py-2 text-sm font-medium text-horizon-bg hover:bg-solar-400"
                >
                  Save
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowSave(true)}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-solar-500/15 bg-amber-950/15 py-3 text-sm text-amber-50/70 backdrop-blur-md transition-colors hover:border-solar-500/35"
              >
                <Plus className="h-4 w-4" /> Save current mix as preset
              </button>
            )}
          </section>
        )}

        {/* Offline WAV export */}
        <section className="w-full">
          <WavExport mix={mix} />
        </section>

        <p className="text-center text-[11px] leading-relaxed text-amber-100/25">
          All sound is synthesized locally in your browser.
        </p>
      </div>
    </div>
  );
}
