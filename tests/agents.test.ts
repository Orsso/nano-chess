import { describe, expect, it, vi } from 'vitest';
import { HttpAgentAdapter } from '../server/src/agents/httpAdapter';
import { LocalAgentAdapter } from '../server/src/agents/localAdapter';
import type { GameContext } from '../shared/types';

const context: GameContext = {
  id: 'game-1',
  fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  pgn: '',
  playerColor: 'black',
  agentColor: 'white',
  legalMoves: ['e2e4', 'd2d4'],
};

describe('agent adapters', () => {
  it('retourne un coup légal avec l’adaptateur local', async () => {
    const adapter = new LocalAgentAdapter();
    const result = await adapter.chooseMove(context);
    expect(context.legalMoves).toContain(result.move);
  });

  it('appelle le service HTTP avec le jeton configuré', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ move: 'e2e4' }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const adapter = new HttpAgentAdapter({ baseUrl: 'https://agent.example', token: 'secret' });

    await expect(adapter.chooseMove(context)).resolves.toEqual({ move: 'e2e4' });
    expect(fetchMock).toHaveBeenCalledWith('https://agent.example/move', expect.objectContaining({
      method: 'POST',
      headers: expect.objectContaining({ authorization: 'Bearer secret' }),
    }));
    vi.unstubAllGlobals();
  });
});
