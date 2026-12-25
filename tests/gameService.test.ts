import { describe, expect, it } from 'vitest';
import { AgentRegistry } from '../server/src/agents/registry';
import { InMemoryGameStore } from '../server/src/games/store';
import { GameService } from '../server/src/games/gameService';

function setup() {
  const store = new InMemoryGameStore();
  const agents = new AgentRegistry();
  const service = new GameService(store, agents);
  return { service, store };
}

describe('GameService', () => {
  it('crée une partie et enchaîne un coup utilisateur avec la réponse de l’agent', async () => {
    const { service } = setup();
    const game = await service.createGame({ agentId: 'local', playerColor: 'white' });
    expect(game.history).toHaveLength(0);
    expect(game.playerColor).toBe('white');

    const updated = await service.playUserMove(game.id, 'e2e4');

    expect(updated.history).toHaveLength(2);
    expect(updated.history[0].san).toBe('e4');
    expect(updated.history[1].color).toBe('black');
    expect(updated.legalMoves.length).toBeGreaterThan(0);
  });

  it('refuse un coup illégal sans modifier l’historique', async () => {
    const { service } = setup();
    const game = await service.createGame({ agentId: 'local', playerColor: 'white' });

    await expect(service.playUserMove(game.id, 'e2e5')).rejects.toThrow('Ce coup n’est pas légal.');
    expect((await service.getGame(game.id)).history).toHaveLength(0);
  });

  it('laisse l’agent ouvrir si les noirs sont choisis', async () => {
    const { service } = setup();
    const game = await service.createGame({ agentId: 'local', playerColor: 'black' });

    expect(game.history).toHaveLength(1);
    expect(game.history[0].color).toBe('white');
  });

  it('persiste les messages utilisateur et agent', async () => {
    const { service } = setup();
    const game = await service.createGame({ agentId: 'local', playerColor: 'white' });

    const updated = await service.chat(game.id, 'Bonjour');

    expect(updated.messages).toHaveLength(2);
    expect(updated.messages[0].role).toBe('user');
    expect(updated.messages[0].content).toBe('Bonjour');
    expect(updated.messages[1].role).toBe('agent');
  });
});
