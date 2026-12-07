import { useEffect, useRef } from 'react';

export type TimerState = {
  /** Total timer seconds; 0 = Infinite */
  totalSeconds: number;
  secondsLeft: number;
  isFading: boolean;
};

export const FADE_WINDOW_S = 3 * 60;

/**
 * Drives the sleep timer. `onTick` fires every second with secondsLeft;
 * `onComplete` fires once when the countdown reaches zero.
 */
export function useSleepTimer(
  isPlaying: boolean,
  totalSeconds: number,
  onTick: (secondsLeft: number, isFading: boolean) => void,
  onComplete: () => void
) {
  const leftRef = useRef(totalSeconds);
  const doneRef = useRef(false);
  const tickRef = useRef(onTick);
  const completeRef = useRef(onComplete);
  tickRef.current = onTick;
  completeRef.current = onComplete;

  useEffect(() => {
    leftRef.current = totalSeconds;
    doneRef.current = false;
    tickRef.current(totalSeconds, false);
  }, [totalSeconds]);

  useEffect(() => {
    if (!isPlaying || totalSeconds === 0) return;
    const id = window.setInterval(() => {
      if (doneRef.current) return;
      leftRef.current = Math.max(0, leftRef.current - 1);
      const left = leftRef.current;
      const fading = left <= FADE_WINDOW_S;
      tickRef.current(left, fading);
      if (left === 0) {
        doneRef.current = true;
        completeRef.current();
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPlaying, totalSeconds]);
}

export function formatRemaining(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
