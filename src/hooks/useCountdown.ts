import { useEffect, useState } from 'react';

const pad = (n: number) => String(n).padStart(2, '0');

/** Returns a live "HH:MM:SS" countdown to `target`, or null if there is none. Calls `onElapsed` once it hits zero. */
export function useCountdown(target: string | null, onElapsed?: () => void) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  const remaining = target ? new Date(target).getTime() - now : null;
  const elapsed = remaining !== null && remaining <= 0;

  useEffect(() => {
    if (elapsed && onElapsed) {
      // Give the server a moment to finish resolving before reloading.
      const timeout = window.setTimeout(onElapsed, 15_000);
      return () => window.clearTimeout(timeout);
    }
    return undefined;
  }, [elapsed, onElapsed]);

  if (remaining === null) {
    return null;
  }
  if (remaining <= 0) {
    return 'resolving…';
  }
  const seconds = Math.floor(remaining / 1000);
  return `${pad(Math.floor(seconds / 3600))}:${pad(Math.floor((seconds % 3600) / 60))}:${pad(seconds % 60)}`;
}
