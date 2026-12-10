import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api/client';
import type { DayPlan, PlayerView } from '../api/types';
import { isIncomplete } from '../lib/plan';

export type SaveStatus = 'saved' | 'pending' | 'saving' | 'incomplete' | 'error';

const SAVE_DELAY_MS = 800;

/** Local editable copy of the queue that autosaves once the backend accepts it. */
export function useQueueDraft(view: PlayerView | null, lobbyId: string, playerId: string) {
  const [draft, setDraftState] = useState<DayPlan[]>([]);
  const [status, setStatus] = useState<SaveStatus>('saved');
  const [error, setError] = useState<string | null>(null);
  const version = useRef(0);
  const syncedDay = useRef<number | null>(null);

  // Adopt the server's queue when there are no local edits, or when a new day has resolved,
  // since unsaved edits written against the previous day no longer line up.
  useEffect(() => {
    if (!view) {
      return;
    }
    const newDay = syncedDay.current !== view.day;
    if (status === 'saved' || newDay) {
      syncedDay.current = view.day;
      version.current += 1;
      setDraftState(view.you.queue);
      setStatus('saved');
      setError(null);
    }
  }, [view]);

  const setDraft = useCallback((queue: DayPlan[]) => {
    version.current += 1;
    setDraftState(queue);
    setStatus('pending');
    setError(null);
  }, []);

  useEffect(() => {
    if (status !== 'pending' || !view) {
      return undefined;
    }
    const timeout = window.setTimeout(async () => {
      if (isIncomplete(view, draft)) {
        setStatus('incomplete');
        return;
      }
      const saving = version.current;
      setStatus('saving');
      try {
        await api.saveQueue(lobbyId, playerId, draft);
        if (version.current === saving) {
          setStatus('saved');
        }
      } catch (err) {
        if (version.current === saving) {
          setStatus('error');
          setError((err as Error).message);
        }
      }
    }, SAVE_DELAY_MS);
    return () => window.clearTimeout(timeout);
  }, [status, draft, view, lobbyId, playerId]);

  return { draft, setDraft, status, error };
}
