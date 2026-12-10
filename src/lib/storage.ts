export type SavedGame = { lobbyId: string; playerId: string };

const read = <T>(storage: Storage, key: string, fallback: T): T => {
  try {
    const raw = storage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
};

const write = (storage: Storage, key: string, value: unknown) => {
  if (value === null || value === undefined) {
    storage.removeItem(key);
  } else {
    storage.setItem(key, JSON.stringify(value));
  }
};

export const storage = {
  lastGame: () => read<SavedGame | null>(localStorage, 'lastGame', null),
  setLastGame: (game: SavedGame | null) => write(localStorage, 'lastGame', game),

  layers: <T>(fallback: T) => ({ ...fallback, ...read<Partial<T>>(localStorage, 'layers', {}) }),
  setLayers: (layers: unknown) => write(localStorage, 'layers', layers),

  lastReadDay: (game: SavedGame) => read<number>(localStorage, `lastRead:${game.lobbyId}:${game.playerId}`, 0),
  setLastReadDay: (game: SavedGame, day: number) => write(localStorage, `lastRead:${game.lobbyId}:${game.playerId}`, day),

  adminKey: () => read<string>(sessionStorage, 'adminKey', ''),
  setAdminKey: (key: string) => write(sessionStorage, 'adminKey', key || null),
};

export const playerLink = (lobbyId: string, playerId: string) =>
  `${window.location.origin}${window.location.pathname}#/play/${encodeURIComponent(lobbyId)}/${encodeURIComponent(playerId)}`;
