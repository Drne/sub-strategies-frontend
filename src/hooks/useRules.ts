import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { Rules } from '../api/types';

let cached: Promise<Rules> | null = null;

export function useRules() {
  const [rules, setRules] = useState<Rules | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    cached ??= api.rules();
    cached.then(setRules).catch((err: Error) => {
      cached = null;
      setError(err.message);
    });
  }, []);

  return { rules, error };
}
