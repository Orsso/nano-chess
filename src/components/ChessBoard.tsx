import { useMemo, useState } from 'react';
import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js';
import type { GameResponse, PlayerColor } from '../../shared/types';

interface ChessBoardProps {
  game: GameResponse;
  disabled: boolean;
  orientation: PlayerColor;
  onOrientationChange: (orientation: PlayerColor) => void;
  onMove: (move: string) => Promise<void>;
}

const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const pieceGlyphs: Record<PieceSymbol, string> = {
  p: '♟',
  n: '♞',
  b: '♝',
  r: '♜',
  q: '♛',
  k: '♚',
};
const pieceNames: Record<PieceSymbol, string> = {
  p: 'pion',
  n: 'cavalier',
  b: 'fou',
  r: 'tour',
  q: 'dame',
  k: 'roi',
};

export function ChessBoard({ game, disabled, orientation, onOrientationChange, onMove }: ChessBoardProps) {
  const chess = useMemo(() => new Chess(game.fen), [game.fen]);
  const [selected, setSelected] = useState<Square | null>(null);
  const [promotion, setPromotion] = useState<{ from: Square; to: Square } | null>(null);
  const playerColor = game.playerColor === 'white' ? 'w' : 'b';
  const canPlay = !disabled && game.status === 'active' && chess.turn() === playerColor;
  const selectedMoves: Move[] = selected ? chess.moves({ square: selected, verbose: true }) : [];
  const lastMove = game.history.at(-1);
  const orderedFiles = orientation === 'white' ? files : [...files].reverse();
  const ranks = orientation === 'white' ? [8, 7, 6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8];
  const squares = ranks.flatMap((rank) => orderedFiles.map((file) => `${file}${rank}` as Square));

  const handleSquare = (square: Square) => {
    if (!canPlay) {
      return;
    }
    const piece = chess.get(square);
    if (selected) {
      const candidates = selectedMoves.filter((move) => move.to === square);
      if (candidates.length > 0) {
        if (candidates.some((move) => move.promotion)) {
          setPromotion({ from: selected, to: square });
          return;
        }
        setSelected(null);
        void onMove(`${selected}${square}`);
        return;
      }
      if (piece?.color === playerColor) {
        setSelected(square);
        return;
      }
      setSelected(null);
      return;
    }
    if (piece?.color === playerColor) {
      setSelected(square);
    }
  };

  const choosePromotion = (piece: PieceSymbol) => {
    if (!promotion) {
      return;
    }
    const move = `${promotion.from}${promotion.to}${piece}`;
    setPromotion(null);
    setSelected(null);
    void onMove(move);
  };

  return (
    <div className="board-shell">
      <div className="board-toolbar">
        <span className="board-orientation">{orientation === 'white' ? 'Blancs en bas' : 'Noirs en bas'}</span>
        <button
          type="button"
          className="icon-button"
          onClick={() => onOrientationChange(orientation === 'white' ? 'black' : 'white')}
          aria-label="Retourner le plateau"
          title="Retourner le plateau"
        >
          ⇄
        </button>
      </div>
      <div className="chess-board" role="grid" aria-label="Plateau d’échecs">
        {squares.map((square) => {
          const piece = chess.get(square);
          const file = square[0];
          const rank = square[1];
          const isLight = (file.charCodeAt(0) - 97 + Number(rank)) % 2 === 0;
          const isSelected = selected === square;
          const isLegalTarget = selectedMoves.some((move) => move.to === square);
          const isLastMove = lastMove?.from === square || lastMove?.to === square;
          const isCheck = chess.inCheck() && piece?.type === 'k' && piece.color === chess.turn();
          const label = piece
            ? `${square}, ${piece.color === 'w' ? 'blanc' : 'noir'} ${pieceNames[piece.type]}`
            : square;
          return (
            <button
              key={square}
              type="button"
              role="gridcell"
              className={`board-square ${isLight ? 'light' : 'dark'} ${isSelected ? 'selected' : ''} ${isLegalTarget ? 'legal-target' : ''} ${isLastMove ? 'last-move' : ''} ${isCheck ? 'check' : ''}`}
              onClick={() => handleSquare(square)}
              aria-label={label}
              aria-pressed={isSelected}
              disabled={!canPlay}
            >
              {piece && <span className={`chess-piece ${piece.color === 'w' ? 'white' : 'black'}`}>{pieceGlyphs[piece.type]}</span>}
              {isLegalTarget && <span className="legal-dot" aria-hidden="true" />}
              {file === orderedFiles[0] && <span className="rank-coordinate">{rank}</span>}
              {rank === String(ranks[ranks.length - 1]) && <span className="file-coordinate">{file}</span>}
            </button>
          );
        })}
      </div>
      {promotion && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="promotion-title">
          <div className="promotion-dialog">
            <p className="eyebrow">Coup spécial</p>
            <h2 id="promotion-title">Choisir la promotion</h2>
            <div className="promotion-options">
              {(['q', 'r', 'b', 'n'] as PieceSymbol[]).map((piece) => (
                <button key={piece} type="button" onClick={() => choosePromotion(piece)} aria-label={pieceNames[piece]}>
                  <span className={`chess-piece ${playerColor === 'w' ? 'white' : 'black'}`}>{pieceGlyphs[piece]}</span>
                  <small>{pieceNames[piece]}</small>
                </button>
              ))}
            </div>
            <button type="button" className="text-button" onClick={() => setPromotion(null)}>Annuler</button>
          </div>
        </div>
      )}
    </div>
  );
}
