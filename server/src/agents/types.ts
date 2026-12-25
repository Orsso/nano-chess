import type { AgentChatResult, AgentMoveResult, ChatMessage, GameContext } from '../../../shared/types';

export interface AgentAdapter {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  chooseMove(context: GameContext): Promise<AgentMoveResult>;
  chat(context: GameContext, messages: ChatMessage[]): Promise<AgentChatResult>;
}
