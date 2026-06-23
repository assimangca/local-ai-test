/**
 * Retro Local Chess Engine
 * A simple yet smart evaluation engine based on Minimax search with Alpha-Beta pruning
 * and position tables to play immediately without external requirements.
 */

import { Chess } from "chess.js";

type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

// Heuristic tables representing favorable square positions for retro pieces
// Higher value is better. Reflected for White vs Black.
const POSITION_TABLES: Record<PieceType, number[]> = {
  p: [
    0,  0,  0,  0,  0,  0,  0,  0,
    50, 50, 50, 50, 50, 50, 50, 50,
    10, 10, 20, 30, 30, 20, 10, 10,
     5,  5, 10, 25, 25, 10,  5,  5,
     0,  0,  0, 20, 20,  0,  0,  0,
     5, -5,-10,  0,  0,-10, -5,  5,
     5, 10, 10,-20,-20, 10, 10,  5,
     0,  0,  0,  0,  0,  0,  0,  0
  ],
  n: [
    -50,-40,-30,-30,-30,-30,-40,-50,
    -40,-20,  0,  0,  0,  0,-20,-40,
    -30,  0, 10, 15, 15, 10,  0,-30,
    -30,  5, 15, 20, 20, 15,  5,-30,
    -30,  0, 15, 20, 20, 15,  0,-30,
    -30,  5, 10, 15, 15, 10,  5,-30,
    -40,-20,  0,  5,  5,  0,-20,-40,
    -50,-40,-30,-30,-30,-30,-40,-50
  ],
  b: [
    -20,-10,-10,-10,-10,-10,-10,-20,
    -10,  0,  0,  0,  0,  0,  0,-10,
    -10,  0,  5, 10, 10,  5,  0,-10,
    -10,  5,  5, 10, 10,  5,  5,-10,
    -10,  0, 10, 10, 10, 10,  0,-10,
    -10, 10, 10, 10, 10, 10, 10,-10,
    -10,  5,  0,  0,  0,  0,  5,-10,
    -20,-10,-10,-10,-10,-10,-10,-20
  ],
  r: [
      0,  0,  0,  0,  0,  0,  0,  0,
      5, 10, 10, 10, 10, 10, 10,  5,
     -5,  0,  0,  0,  0,  0,  0, -5,
     -5,  0,  0,  0,  0,  0,  0, -5,
     -5,  0,  0,  0,  0,  0,  0, -5,
     -5,  0,  0,  0,  0,  0,  0, -5,
     -5,  0,  0,  0,  0,  0,  0, -5,
      0,  0,  0,  5,  5,  0,  0,  0
  ],
  q: [
    -20,-10,-10, -5, -5,-10,-10,-20,
    -10,  0,  0,  0,  0,  0,  0,-10,
    -10,  0,  5,  5,  5,  5,  0,-10,
     -5,  0,  5,  5,  5,  5,  0, -5,
      0,  0,  5,  5,  5,  5,  0, -5,
    -10,  5,  5,  5,  5,  5,  0,-10,
    -10,  0,  5,  0,  0,  5,  0,-10,
    -20,-10,-10, -5, -5,-10,-10,-20
  ],
  k: [
    -30,-40,-40,-50,-50,-40,-40,-30,
    -30,-40,-40,-50,-50,-40,-40,-30,
    -30,-40,-40,-50,-50,-40,-40,-30,
    -30,-40,-40,-50,-50,-40,-40,-30,
    -20,-30,-30,-40,-40,-30,-30,-20,
    -10,-20,-20,-20,-20,-20,-20,-10,
     20, 20,  0,  0,  0,  0, 20, 20,
     20, 30, 10,  0,  0, 10, 30, 20
  ]
};

const PIECE_VALUES: Record<PieceType, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000
};

// Evaluate board from the perspective of White (positive) vs Black (negative)
function evaluateBoard(chess: Chess): number {
  let score = 0;
  const board = chess.board();

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (piece) {
        const type = piece.type;
        const color = piece.color;
        let pValue = PIECE_VALUES[type];

        // Retrieve position factor
        // White is read from bottom-to-top, Black is read top-to-bottom
        const tableIdx = color === 'w' ? (7 - r) * 8 + c : r * 8 + c;
        const posValue = POSITION_TABLES[type][tableIdx] || 0;

        const totalVal = pValue + posValue;

        if (color === 'w') {
          score += totalVal;
        } else {
          score -= totalVal;
        }
      }
    }
  }
  return score;
}

/**
 * Minimax algorithm with alpha-beta pruning
 * @param chess Chess instance
 * @param depth Current recursion depth
 * @param alpha Optimal score the player is guaranteed so far
 * @param beta Optimal score the opponent is guaranteed so far
 * @param isMaximizing True if evaluating for White, False if evaluating for Black
 */
function minimax(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  isMaximizing: boolean
): { score: number; move: string | null } {
  if (depth === 0 || chess.isGameOver()) {
    return { score: evaluateBoard(chess), move: null };
  }

  const moves = chess.moves({ verbose: true });
  if (moves.length === 0) {
    return { score: evaluateBoard(chess), move: null };
  }

  // Sort moves dynamically to improve pruning (captures search first)
  moves.sort((a, b) => {
    const scoreA = a.captured ? PIECE_VALUES[a.captured] : 0;
    const scoreB = b.captured ? PIECE_VALUES[b.captured] : 0;
    return scoreB - scoreA;
  });

  let bestMove: string | null = null;

  if (isMaximizing) {
    let maxEval = -Infinity;
    for (const move of moves) {
      chess.move({ from: move.from, to: move.to, promotion: move.promotion || undefined });
      const evaluation = minimax(chess, depth - 1, alpha, beta, false).score;
      chess.undo();

      const uciMove = move.from + move.to + (move.promotion || "");
      if (evaluation > maxEval) {
        maxEval = evaluation;
        bestMove = uciMove;
      }
      alpha = Math.max(alpha, evaluation);
      if (beta <= alpha) {
        break; // Prune branch
      }
    }
    return { score: maxEval, move: bestMove };
  } else {
    // Minimizing player (Black)
    let minEval = Infinity;
    for (const move of moves) {
      chess.move({ from: move.from, to: move.to, promotion: move.promotion || undefined });
      const evaluation = minimax(chess, depth - 1, alpha, beta, true).score;
      chess.undo();

      const uciMove = move.from + move.to + (move.promotion || "");
      if (evaluation < minEval) {
        minEval = evaluation;
        bestMove = uciMove;
      }
      beta = Math.min(beta, evaluation);
      if (beta <= alpha) {
        break; // Prune branch
      }
    }
    return { score: minEval, move: bestMove };
  }
}

/**
 * Get the best legal move for the current board state
 * @param fen Chess FEN string
 * @param depth Depth of evaluation (3 is recommended for fast & smart moves)
 * @returns An algebraic representation of the computed best move (e.g., 'e7e5')
 */
export function getBestMoveLocal(fen: string, depth: number = 3): string {
  const chess = new Chess(fen);
  const isWhiteTurn = chess.turn() === 'w';
  const result = minimax(chess, depth, -Infinity, Infinity, isWhiteTurn);

  if (result.move) {
    return result.move;
  }

  // Fallback to absolute random if minimax is blocked
  const legalMoves = chess.moves({ verbose: true });
  if (legalMoves.length > 0) {
    const randomIdx = Math.floor(Math.random() * legalMoves.length);
    const m = legalMoves[randomIdx];
    return m.from + m.to + (m.promotion || "");
  }
  return "";
}
