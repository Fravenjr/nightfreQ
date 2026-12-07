import { Timer, Infinity as InfinityIcon } from 'lucide-react';
import { formatRemaining } from '@/hooks/useSleepTimer';
import { TIMER_OPTIONS, type TimerOption } from '@/lib/mix';

interface Props {
  selected: TimerOption;
  isPlaying: boolean;
  secondsLeft: number;
  isFading: boolean;
  onSelect: (o: TimerOption) => void;
}

export default function TimerBar({
  selected,
  isPlaying,
  secondsLeft,
  isFading,
  onSelect,
}: Props) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-4 gap-2">
        {TIMER_OPTIONS.map((o) => {
          const active = selected.seconds === o.seconds;
          return (
            <button
              key={o.label}
              onClick={() => onSelect(o)}
              className={`flex flex-col items-center gap-0.5 rounded-lg border py-2.5 text-xs backdrop-blur-md transition-all duration-300 ${
                active
                  ? 'border-solar-500/60 bg-solar-600/15 text-amber-50/90'
                  : 'border-solar-500/15 bg-amber-950/15 text-amber-100/50 hover:border-solar-500/35'
              }`}
            >
              {o.seconds === 0 ? (
                <InfinityIcon className="h-4 w-4" />
              ) : (
                <Timer className="h-4 w-4" />
              )}
              <span>{o.label}</span>
            </button>
          );
        })}
      </div>
      {isPlaying && selected.seconds > 0 && (
        <div className="text-center text-xs tabular-nums text-amber-100/50">
          {isFading ? (
            <span className="text-solar-400/90">Winding down…</span>
          ) : (
            `${formatRemaining(secondsLeft)} remaining`
          )}
        </div>
      )}
    </div>
  );
}
