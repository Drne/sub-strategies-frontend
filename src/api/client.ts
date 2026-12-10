import type { AdminLobby, Backup, Bounds, DayPlan, PlayerView, Rules } from './types';

export const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

const describe = (detail: unknown): string => {
  if (typeof detail === 'string') {
    return detail;
  }
  if (Array.isArray(detail)) {
    return detail.map((item) => `${(item.loc ?? []).slice(1).join('.')}: ${item.msg}`).join('; ');
  }
  return 'Request failed';
};

async function request<T>(path: string, init: RequestInit = {}, adminKey?: string): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (adminKey) {
    headers['X-Admin-Key'] = adminKey;
  }
  const response = await fetch(`${API_URL}${path}`, { ...init, headers: { ...headers, ...init.headers } });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new ApiError(describe(body.detail) || response.statusText, response.status);
  }
  return response.status === 204 ? (undefined as T) : response.json();
}

const playerPath = (lobbyId: string, playerId: string) =>
  `/api/lobbies/${encodeURIComponent(lobbyId)}/players/${encodeURIComponent(playerId)}`;

export const api = {
  rules: () => request<Rules>('/api/rules'),
  state: (lobbyId: string, playerId: string) => request<PlayerView>(`${playerPath(lobbyId, playerId)}/state`),
  saveQueue: (lobbyId: string, playerId: string, queue: DayPlan[]) =>
    request<DayPlan[]>(`${playerPath(lobbyId, playerId)}/queue`, { method: 'PUT', body: JSON.stringify({ queue }) }),
};

const lobbyPath = (lobbyId: string) => `/api/lobbies/${encodeURIComponent(lobbyId)}`;

export const adminApi = (key: string) => ({
  createLobby: (id: string, bounds: Bounds) =>
    request<AdminLobby>('/api/lobbies', { method: 'POST', body: JSON.stringify({ id, bounds }) }, key),
  lobby: (lobbyId: string) => request<AdminLobby>(lobbyPath(lobbyId), {}, key),
  addPlayer: (lobbyId: string, name: string) =>
    request<{ player_id: string; name: string }>(
      `${lobbyPath(lobbyId)}/players`,
      { method: 'POST', body: JSON.stringify({ name }) },
      key,
    ),
  removePlayer: (lobbyId: string, playerId: string) =>
    request<void>(`${lobbyPath(lobbyId)}/players/${encodeURIComponent(playerId)}`, { method: 'DELETE' }, key),
  start: (lobbyId: string) => request<AdminLobby>(`${lobbyPath(lobbyId)}/start`, { method: 'POST' }, key),
  resolve: (lobbyId: string) => request<AdminLobby>(`${lobbyPath(lobbyId)}/resolve`, { method: 'POST' }, key),
  backups: (lobbyId: string) => request<Backup[]>(`${lobbyPath(lobbyId)}/backups`, {}, key),
  restore: (lobbyId: string, day: number) =>
    request<AdminLobby>(`${lobbyPath(lobbyId)}/backups/${day}/restore`, { method: 'POST' }, key),
});
