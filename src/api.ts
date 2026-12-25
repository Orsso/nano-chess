import type { AgentInfo, GameResponse, PlayerColor } from '../shared/types';

export interface CreateGameRequest {
  agentId?: string;
  playerColor?: PlayerColor | 'random';
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: { 'content-type': 'application/json' },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: string } | null;
    throw new Error(body?.error ?? `Erreur HTTP ${response.status}`);
  }
  return (await response.json()) as T;
}

export const api = {
  listAgents: () => request<AgentInfo[]>('/agents'),
  createGame: (input: CreateGameRequest) => request<GameResponse>('/games', {
    method: 'POST',
    body: JSON.stringify(input),
  }),
  getGame: (id: string) => request<GameResponse>(`/games/${id}`),
  playMove: (id: string, move: string) => request<GameResponse>(`/games/${id}/moves`, {
    method: 'POST',
    body: JSON.stringify({ move }),
  }),
  sendMessage: (id: string, content: string) => request<GameResponse>(`/games/${id}/messages`, {
    method: 'POST',
    body: JSON.stringify({ content }),
  }),
};
