import { Moon } from 'lucide-react';

interface Props {
  isPlaying: boolean;
  isFading: boolean;
  onToggle: () => void;
}

export default function SolarOrb({ isPlaying, isFading, onToggle }: Props) {
  return (
    <div className="relative flex items-center justify-center py-10">
      {/* Solar horizon glow behind the orb */}
      <div
        aria-hidden
        className="pointer-events-none absolute h-80 w-80 rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(245,158,11,0.22) 0%, rgba(194,65,12,0.12) 45%, rgba(7,5,4,0) 70%)',
        }}
      />

      {/* Breathing sunbeam rings — 4s inhale, 7s hold, 8s exhale */}
      {isPlaying && (
        <>
          <div
            aria-hidden
            className="pointer-events-none absolute h-44 w-44 rounded-full border border-solar-400/30"
            style={breathe('0s')}
          />
          <div
            aria-hidden
            className="pointer-events-none absolute h-44 w-44 rounded-full border border-solar-500/20"
            style={breathe('1.6s')}
          />
          <div
            aria-hidden
            className="pointer-events-none absolute h-44 w-44 rounded-full border border-solar-600/15"
            style={breathe('3.2s')}
          />
        </>
      )}

      <button
        onClick={onToggle}
        aria-label={isPlaying ? 'Pause' : 'Play'}
        className={`relative flex h-40 w-40 items-center justify-center rounded-full border transition-all duration-700 ${
          isPlaying
            ? 'border-solar-400/60 bg-[radial-gradient(circle_at_35%_30%,rgba(253,230,138,0.35),rgba(194,65,12,0.35)_60%,rgba(23,14,8,0.9))] shadow-[0_0_80px_-5px_rgba(245,158,11,0.55)]'
            : 'border-solar-500/25 bg-[radial-gradient(circle_at_35%_30%,rgba(253,230,138,0.16),rgba(194,65,12,0.18)_60%,rgba(23,14,8,0.9))] shadow-[0_0_50px_-15px_rgba(245,158,11,0.3)] hover:border-solar-400/45'
        } ${isFading ? 'opacity-60' : ''}`}
      >
        {isPlaying ? (
          <PauseSolid className="h-12 w-12 text-amber-50/90 drop-shadow-[0_0_10px_rgba(245,158,11,0.6)]" />
        ) : (
          <Moon className="h-12 w-12 text-solar-300 drop-shadow-[0_0_10px_rgba(245,158,11,0.5)]" />
        )}
      </button>
    </div>
  );
}

const DUR = 19; // 4 + 7 + 8

function breathe(delay: string): React.CSSProperties {
  return {
    animation: `ringBreathe ${DUR}s ease-in-out ${delay} infinite`,
    opacity: 0,
  };
}

function PauseSolid({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <rect x="7" y="5" width="3.5" height="14" rx="1.2" />
      <rect x="13.5" y="5" width="3.5" height="14" rx="1.2" />
    </svg>
  );
}
