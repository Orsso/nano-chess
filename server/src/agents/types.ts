export type PlayerColor = 'white' | 'black';

export interface GameContext {
  id: string;
  fen: string;
  pgn: string;
  playerColor: PlayerColor;
  agentColor: PlayerColor;
  legalMoves: string[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'agent';
  content: string;
  createdAt: string;
}

export interface AgentMoveResult {
  move: string;
  message?: string;
}

export interface AgentChatResult {
  message: string;
}

export interface AgentAdapter {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  chooseMove(context: GameContext): Promise<AgentMoveResult>;
  chat(context: GameContext, messages: ChatMessage[]): Promise<AgentChatResult>;
}
