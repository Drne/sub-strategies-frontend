import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ApiError } from '../api/client';
import type { PlayerView } from '../api/types';

const POLL_MS = 60_000;

export function usePlayerState(lobbyId: string, playerId: string) {
  const [view, setView] = useState<PlayerView | null>(null);
  const [error, setError] = useState<{ message: string; status: number } | null>(null);
  const inFlight = useRef(false);

  const refresh = useCallback(async () => {
    if (inFlight.current) {
      return;
    }
    inFlight.current = true;
    try {
      setView(await api.state(lobbyId, playerId));
      setError(null);
    } catch (err) {
      setError({ message: (err as Error).message, status: err instanceof ApiError ? err.status : 0 });
    } finally {
      inFlight.current = false;
    }
  }, [lobbyId, playerId]);

  useEffect(() => {
    setView(null);
    refresh();
    const interval = window.setInterval(refresh, POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        refresh();
      }
    };
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [refresh]);

  return { view, error, refresh };
}
