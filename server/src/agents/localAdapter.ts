import type { AgentAdapter } from './types';
import type { AgentChatResult, AgentMoveResult, ChatMessage, GameContext } from '../../../shared/types';

export class LocalAgentAdapter implements AgentAdapter {
  readonly id = 'local';
  readonly name = 'Agent local';
  readonly description = 'Adversaire de démonstration, sans service externe.';

  async chooseMove(context: GameContext): Promise<AgentMoveResult> {
    if (context.legalMoves.length === 0) {
      throw new Error('Aucun coup légal n’est disponible.');
    }
    const index = this.hash(context.fen) % context.legalMoves.length;
    return { move: context.legalMoves[index] };
  }

  async chat(_context: GameContext, messages: ChatMessage[]): Promise<AgentChatResult> {
    const lastMessage = messages.at(-1)?.content ?? '';
    return {
      message: `J’ai bien reçu : « ${lastMessage} ». Je joue avec les coups légaux fournis par le plateau.`,
    };
  }

  private hash(value: string): number {
    return [...value].reduce((total, character) => (total * 31 + character.charCodeAt(0)) >>> 0, 7);
  }
}
