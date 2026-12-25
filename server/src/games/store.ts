import type { ChatMessage, GameRecord } from '../../../shared/types';

export interface GameStore {
  saveGame(game: GameRecord): Promise<void>;
  getGame(id: string): Promise<GameRecord | null>;
  addMessage(message: ChatMessage): Promise<void>;
  listMessages(gameId: string): Promise<ChatMessage[]>;
}

const cloneGame = (game: GameRecord): GameRecord => ({
  ...game,
  history: game.history.map((move) => ({ ...move })),
});

const cloneMessage = (message: ChatMessage): ChatMessage => ({ ...message });

export class InMemoryGameStore implements GameStore {
  private readonly games = new Map<string, GameRecord>();
  private readonly messages = new Map<string, ChatMessage[]>();

  async saveGame(game: GameRecord): Promise<void> {
    this.games.set(game.id, cloneGame(game));
  }

  async getGame(id: string): Promise<GameRecord | null> {
    const game = this.games.get(id);
    return game ? cloneGame(game) : null;
  }

  async addMessage(message: ChatMessage): Promise<void> {
    const messages = this.messages.get(message.gameId) ?? [];
    messages.push(cloneMessage(message));
    this.messages.set(message.gameId, messages);
  }

  async listMessages(gameId: string): Promise<ChatMessage[]> {
    return (this.messages.get(gameId) ?? []).map(cloneMessage);
  }
}
