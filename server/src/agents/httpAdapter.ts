import type { AgentAdapter } from './types';
import type { AgentChatResult, AgentMoveResult, ChatMessage, GameContext } from '../../../shared/types';

interface HttpAgentConfig {
  baseUrl: string;
  token?: string;
  name?: string;
}

export class HttpAgentAdapter implements AgentAdapter {
  readonly id = 'http';
  readonly name: string;
  readonly description = 'Adaptateur HTTP générique pour un service d’agent externe.';

  constructor(private readonly config: HttpAgentConfig) {
    this.name = config.name ?? 'Agent externe';
  }

  async chooseMove(context: GameContext): Promise<AgentMoveResult> {
    const result = await this.request<AgentMoveResult>('/move', context);
    if (typeof result.move !== 'string' || result.move.length === 0) {
      throw new Error('L’agent externe a retourné un coup invalide.');
    }
    return result;
  }

  async chat(context: GameContext, messages: ChatMessage[]): Promise<AgentChatResult> {
    const result = await this.request<AgentChatResult>('/chat', { context, messages });
    if (typeof result.message !== 'string') {
      throw new Error('L’agent externe a retourné une réponse invalide.');
    }
    return result;
  }

  private async request<T>(path: string, body: unknown): Promise<T> {
    const response = await fetch(`${this.config.baseUrl.replace(/\/$/, '')}${path}`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(this.config.token ? { authorization: `Bearer ${this.config.token}` } : {}),
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) {
      throw new Error(`Le service d’agent a répondu avec le statut ${response.status}.`);
    }
    return (await response.json()) as T;
  }
}
