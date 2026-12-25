import { randomInt, randomUUID } from 'node:crypto';
import { Chess, type Move, type Square } from 'chess.js';
import type {
  AgentChatResult,
  AgentInfo,
  AgentMoveResult,
  ChatMessage,
  GameContext,
  GameRecord,
  GameResponse,
  GameStatus,
  MoveRecord,
  PlayerColor,
} from '../../../shared/types';
import type { AgentRegistry } from '../agents/registry';
import { HttpError } from '../httpError';
import type { GameStore } from './store';

export interface CreateGameInput {
  agentId?: string;
  playerColor?: PlayerColor | 'random';
}

export class GameService {
  constructor(
    private readonly store: GameStore,
    private readonly agents: AgentRegistry,
  ) {}

  async listAgents(): Promise<AgentInfo[]> {
    return this.agents.list().map((agent) => ({
      id: agent.id,
      name: agent.name,
      description: agent.description,
    }));
  }

  async createGame(input: CreateGameInput): Promise<GameResponse> {
    const agent = this.agents.get(input.agentId ?? 'local');
    const playerColor = input.playerColor && input.playerColor !== 'random'
      ? input.playerColor
      : randomInt(0, 2) === 0 ? 'white' : 'black';
    const agentColor = opposite(playerColor);
    const chess = new Chess();
    const now = new Date().toISOString();
    let game: GameRecord = {
      id: randomUUID(),
      fen: chess.fen(),
      pgn: '',
      history: [],
      status: 'active',
      playerColor,
      agentColor,
      agentId: agent.id,
      createdAt: now,
      updatedAt: now,
    };
    await this.store.saveGame(game);
    if (agentColor === 'white') {
      game = await this.makeAgentMove(game);
    }
    return this.toResponse(game);
  }

  async getGame(id: string): Promise<GameResponse> {
    return this.toResponse(await this.requireGame(id));
  }

  async playUserMove(gameId: string, uci: string): Promise<GameResponse> {
    let game = await this.requireGame(gameId);
    if (game.status !== 'active') {
      throw new HttpError(400, 'La partie est terminée.');
    }
    const chess = chessFromGame(game);
    if (chess.turn() !== colorToChess(game.playerColor)) {
      throw new HttpError(400, 'Ce n’est pas votre tour.');
    }
    game = applyUciMove(game, chess, uci, 400);
    await this.store.saveGame(game);
    if (game.status === 'active') {
      game = await this.makeAgentMove(game);
    }
    return this.toResponse(game);
  }

  async chat(gameId: string, content: string): Promise<GameResponse> {
    const game = await this.requireGame(gameId);
    const trimmed = content.trim();
    if (!trimmed) {
      throw new HttpError(400, 'Le message ne peut pas être vide.');
    }
    const userMessage = message(gameId, 'user', trimmed);
    await this.store.addMessage(userMessage);
    const chess = chessFromGame(game);
    const adapter = this.agents.get(game.agentId);
    let result: AgentChatResult;
    try {
      result = await adapter.chat(this.context(game, chess), await this.store.listMessages(gameId));
    } catch (error) {
      throw new HttpError(502, errorMessage(error, 'L’agent externe est indisponible.'));
    }
    await this.store.addMessage(message(gameId, 'agent', result.message));
    return this.toResponse(game);
  }

  private async makeAgentMove(game: GameRecord): Promise<GameRecord> {
    if (game.status !== 'active') {
      return game;
    }
    const chess = chessFromGame(game);
    if (chess.turn() !== colorToChess(game.agentColor)) {
      throw new HttpError(400, 'Ce n’est pas le tour de l’agent.');
    }
    const legalMoves = legalMovesUci(chess);
    const adapter = this.agents.get(game.agentId);
    let result: AgentMoveResult;
    try {
      result = await adapter.chooseMove(this.context(game, chess, legalMoves));
    } catch (error) {
      throw new HttpError(502, errorMessage(error, 'L’agent externe est indisponible.'));
    }
    if (!legalMoves.includes(result.move)) {
      throw new HttpError(502, 'L’agent a retourné un coup illégal.');
    }
    const updated = applyUciMove(game, chess, result.move, 502);
    await this.store.saveGame(updated);
    if (result.message) {
      await this.store.addMessage(message(updated.id, 'agent', result.message));
    }
    return updated;
  }

  private context(game: GameRecord, chess: Chess, legalMoves = legalMovesUci(chess)): GameContext {
    return {
      id: game.id,
      fen: game.fen,
      pgn: game.pgn,
      playerColor: game.playerColor,
      agentColor: game.agentColor,
      legalMoves,
    };
  }

  private async requireGame(id: string): Promise<GameRecord> {
    const game = await this.store.getGame(id);
    if (!game) {
      throw new HttpError(404, 'Partie introuvable.');
    }
    return game;
  }

  private async toResponse(game: GameRecord): Promise<GameResponse> {
    const chess = chessFromGame(game);
    return {
      ...game,
      legalMoves: game.status === 'active' ? legalMovesUci(chess) : [],
      messages: await this.store.listMessages(game.id),
    };
  }
}

function chessFromGame(game: GameRecord): Chess {
  const chess = new Chess();
  for (const move of game.history) {
    chess.move(move.san);
  }
  return chess;
}

function legalMovesUci(chess: Chess): string[] {
  return chess.moves({ verbose: true }).map((move) => uci(move));
}

function applyUciMove(game: GameRecord, chess: Chess, value: string, status: number): GameRecord {
  const match = /^([a-h][1-8])([a-h][1-8])([qrbn])?$/.exec(value);
  if (!match) {
    throw new HttpError(status, 'Format de coup UCI invalide.');
  }
  const from = match[1] as Square;
  const to = match[2] as Square;
  const promotion = match[3];
  const legal = chess.moves({ verbose: true }).find((move) => (
    move.from === from && move.to === to && (move.promotion ?? '') === (promotion ?? '')
  ));
  if (!legal) {
    throw new HttpError(status, 'Ce coup n’est pas légal.');
  }
  const played = chess.move({ from, to, promotion });
  return {
    ...game,
    fen: chess.fen(),
    pgn: chess.pgn(),
    history: [...game.history, toMoveRecord(played)],
    status: gameStatus(chess),
    updatedAt: new Date().toISOString(),
  };
}

function toMoveRecord(move: Move): MoveRecord {
  return {
    san: move.san,
    from: move.from,
    to: move.to,
    color: move.color === 'w' ? 'white' : 'black',
    promotion: move.promotion,
  };
}

function uci(move: Move): string {
  return `${move.from}${move.to}${move.promotion ?? ''}`;
}

function gameStatus(chess: Chess): GameStatus {
  if (chess.isCheckmate()) {
    return 'checkmate';
  }
  if (chess.isStalemate()) {
    return 'stalemate';
  }
  if (chess.isDraw()) {
    return 'draw';
  }
  return 'active';
}

function colorToChess(color: PlayerColor): 'w' | 'b' {
  return color === 'white' ? 'w' : 'b';
}

function opposite(color: PlayerColor): PlayerColor {
  return color === 'white' ? 'black' : 'white';
}

function message(gameId: string, role: 'user' | 'agent', content: string): ChatMessage {
  return {
    id: randomUUID(),
    gameId,
    role,
    content,
    createdAt: new Date().toISOString(),
  };
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}
