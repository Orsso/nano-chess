export type PlayerColor = 'white' | 'black';
export type GameStatus = 'active' | 'checkmate' | 'stalemate' | 'draw';

export interface MoveRecord {
  san: string;
  from: string;
  to: string;
  color: PlayerColor;
  promotion?: string;
}

export interface GameRecord {
  id: string;
  fen: string;
  pgn: string;
  history: MoveRecord[];
  status: GameStatus;
  playerColor: PlayerColor;
  agentColor: PlayerColor;
  agentId: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  gameId: string;
  role: 'user' | 'agent';
  content: string;
  createdAt: string;
}

export interface GameResponse extends GameRecord {
  legalMoves: string[];
  messages: ChatMessage[];
}

export interface AgentInfo {
  id: string;
  name: string;
  description: string;
}

export interface AgentMoveResult {
  move: string;
  message?: string;
}

export interface AgentChatResult {
  message: string;
}

export interface GameContext {
  id: string;
  fen: string;
  pgn: string;
  playerColor: PlayerColor;
  agentColor: PlayerColor;
  legalMoves: string[];
}
