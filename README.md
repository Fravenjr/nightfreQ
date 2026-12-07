# NightFreq

**Privacy-first, zero-cost, 100% client-side sleep and focus soundscape synthesizer built on open Web Audio standards.**

NightFreq is a free and open-source (MIT) web application that synthesizes binaural beats and procedural ambient soundscapes in real time inside the user's browser—requiring no backend servers, no user accounts, no audio file downloads, and no recurring subscriptions.

---

## Mission & Public-Good Rationale

Most popular sleep and focus audio applications lock basic soundscapes behind \$10–\$20/month paywalls, require accounts, and collect behavioral telemetry. NightFreq provides a sustainable **digital public good** alternative for students, people with sleep difficulties or attention challenges (such as ADHD), and community/non-profit spaces:

- **Zero infrastructure or licensing cost:** Because every sound is synthesized mathematically via the browser's Web Audio API, NightFreq has zero audio hosting, streaming bandwidth, or music-licensing overhead.
- **Privacy by architecture:** No analytics, no tracking cookies, no external API calls, and no server-side storage. Custom presets are stored strictly locally in `localStorage`.
- **Deterministic DSP (No Generative AI):** All audio is generated through predictable, low-CPU digital signal processing—requiring no cloud GPUs or AI models.
- **Offline-capable export:** Users can render any custom mix offline into a 10-minute 16-bit PCM `.wav` file directly in the browser for flight mode, low-battery playback, or internet-free environments.

---

## Features

- **8 Procedural Ambient Layers** (independently mixable in real time):
  - **Brown Noise** & **Pink Noise** (Paul Kellet filter algorithms with 50 ms crossfaded loop seams)
  - **Rain & Thunder** (band-limited pink noise with slow organic drift, stochastic droplet pings, and distant 40–80 Hz thunder swells)
  - **Ocean Tides** (12-second breathing tidal LFO)
  - **Night Forest** (nocturnal breeze with sparse, soft cricket chirps)
  - **Mountain Stream** (dual-band flowing water with modulated upper shimmer)
  - **Hearth & Wind** (warm band-passed airflow with slow gust modulation)
  - **Deep Warm Drone** (detuned C2/G2 sub-harmonic pad through a 180 Hz low-pass filter)
- **Binaural Beat Engine:**
  - Stereo-panned sine oscillators routed through a shared 400 Hz warmth low-pass filter to prevent ear fatigue.
  - Custom carrier frequency (`100–432 Hz`) and beat frequency (`1–15 Hz`) sliders.
  - **Linear Frequency Ramping:** Gradually transitions beat frequency over the session (e.g., `10 Hz → 2.5 Hz` in *Solar Sunset Drift*).
- **Curated Sleep & Focus Presets + Custom Presets:**
  - 6 Sleep presets (*Deep Sleep*, *Night Forest Drift*, *Solar Sunset Drift*, *Midnight Tide*, *Quiet Mind*, *432Hz Warm Hearth*) and 3 Focus presets (*Deep Focus*, *Calm Study*, *Flow State*).
  - Save up to 10 custom mixes locally in `localStorage`.
- **4-7-8 Breathing Visual Guide & Smart Sleep Timer:**
  - Animated orb synchronized to a 19-second breathing cycle (`4s` inhale, `7s` hold, `8s` exhale).
  - `15 min`, `30 min`, `60 min`, and `Infinite` timer options with a gentle **3-minute linear fade-out** before suspending the `AudioContext`.
- **Offline 10-Minute WAV Renderer:**
  - Uses `OfflineAudioContext` and a built-in RIFF/WAVE encoder to export the exact live mix (including frequency ramps and scheduled transients) as a downloadable 16-bit stereo WAV file.

---

## Architecture

```text
src/
├── audio/
│   ├── types.ts       # NoiseLayerKey & NoiseLevels definitions
│   ├── layers.ts      # Web Audio DSP generators & 50ms crossfaded noise buffers
│   └── wav.ts         # OfflineAudioContext renderer & 16-bit PCM WAV encoder
├── hooks/
│   ├── useAudioEngine.ts  # Lifecycle, lazy layer instantiation, smooth parameter ramps
│   └── useSleepTimer.ts   # Countdown & 3-minute linear fade-out controller
├── components/
│   ├── SolarOrb.tsx       # Play/pause control & 4-7-8 breathing ring animation
│   ├── PresetGrid.tsx     # Sleep/Focus filter tabs, built-in & custom presets
│   ├── Sliders.tsx        # Ambient layer, binaural volume & frequency sliders
│   ├── TimerBar.tsx       # Timer selection & remaining/fading readout
│   ├── WavExport.tsx      # 10-minute offline WAV export button
│   └── HeadphoneBadge.tsx # Stereo headphone recommendation notice
└── lib/
    ├── presets.ts         # Built-in Sleep & Focus preset definitions
    ├── customPresets.ts   # Validated localStorage persistence
    └── mix.ts             # Shared MixState & timer constants
```

---

## Local Development

**Prerequisites:** Node.js 18+ and npm.

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Type-check, lint, and build for production
npm run typecheck
npm run lint
npm run build
```

---

## Deploying to GitHub Pages (Free Static Hosting)

This repository includes a preconfigured GitHub Actions workflow at `.github/workflows/deploy.yml` and relative asset paths (`base: './'` in `vite.config.ts`).

1. Push this project to a GitHub repository on the `main` branch.
2. In your repository, go to **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. Every push to `main` will automatically build and publish the live app at `https://<your-username>.github.io/<your-repo>/`.

---

## Privacy & Security

NightFreq executes 100% locally in the browser and makes zero network requests after initial page load. No personal data is collected, transmitted, or stored externally. See [SECURITY.md](./SECURITY.md) for reporting security issues.

## Contributing

Contributions—especially around Web Audio DSP quality, accessibility (WCAG/screen-reader support), localization, and low-power mobile optimization—are welcome. Please read [CONTRIBUTING.md](./CONTRIBUTING.md) before opening a pull request.

## License

Released under the [MIT License](./LICENSE).
