import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { GameStore } from './store';
import type { ChatMessage, GameRecord, GameStatus, MoveRecord, PlayerColor } from '../../../shared/types';

interface GameRow {
  id: string;
  fen: string;
  pgn: string;
  history: MoveRecord[];
  status: GameStatus;
  player_color: PlayerColor;
  agent_color: PlayerColor;
  agent_id: string;
  created_at: string;
  updated_at: string;
}

interface MessageRow {
  id: number | string;
  game_id: string;
  role: 'user' | 'agent';
  content: string;
  created_at: string;
}

export class SupabaseGameStore implements GameStore {
  private readonly client: SupabaseClient;

  constructor(url: string, apiKey: string) {
    this.client = createClient(url, apiKey, {
      auth: { persistSession: false },
    });
  }

  async saveGame(game: GameRecord): Promise<void> {
    const { error } = await this.client.from('games').upsert({
      id: game.id,
      fen: game.fen,
      pgn: game.pgn,
      history: game.history,
      status: game.status,
      player_color: game.playerColor,
      agent_color: game.agentColor,
      agent_id: game.agentId,
      created_at: game.createdAt,
      updated_at: game.updatedAt,
    });
    if (error) {
      throw new Error(`Supabase games: ${error.message}`);
    }
  }

  async getGame(id: string): Promise<GameRecord | null> {
    const { data, error } = await this.client
      .from('games')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error) {
      throw new Error(`Supabase games: ${error.message}`);
    }
    return data ? this.toGame(data as GameRow) : null;
  }

  async addMessage(message: ChatMessage): Promise<void> {
    const { error } = await this.client.from('messages').insert({
      game_id: message.gameId,
      role: message.role,
      content: message.content,
      created_at: message.createdAt,
    });
    if (error) {
      throw new Error(`Supabase messages: ${error.message}`);
    }
  }

  async listMessages(gameId: string): Promise<ChatMessage[]> {
    const { data, error } = await this.client
      .from('messages')
      .select('*')
      .eq('game_id', gameId)
      .order('created_at', { ascending: true });
    if (error) {
      throw new Error(`Supabase messages: ${error.message}`);
    }
    return ((data ?? []) as MessageRow[]).map((row) => ({
      id: String(row.id),
      gameId: row.game_id,
      role: row.role,
      content: row.content,
      createdAt: row.created_at,
    }));
  }

  private toGame(row: GameRow): GameRecord {
    return {
      id: row.id,
      fen: row.fen,
      pgn: row.pgn,
      history: Array.isArray(row.history) ? row.history : [],
      status: row.status,
      playerColor: row.player_color,
      agentColor: row.agent_color,
      agentId: row.agent_id,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}
