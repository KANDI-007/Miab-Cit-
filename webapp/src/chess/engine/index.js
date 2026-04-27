/**
 * Point d'entrée du moteur d'échecs.
 * Exporte la logique pure (sans React).
 */
export {
  createInitialBoard,
  cloneBoard,
  getPiece,
  setPiece,
  findKing,
  createPiece,
  PIECES,
  COLORS,
} from './board.js';

export {
  getPseudoLegalMovesForPiece,
  getAllPseudoLegalMoves,
} from './moves.js';

export {
  isInCheck,
  isCheckmate,
  isStalemate,
  getLegalMoves,
  getLegalMovesForSquare,
  applyMove,
  createInitialFlags,
  updateFlagsAfterMove,
  isFiftyMoveDraw,
} from './rules.js';
