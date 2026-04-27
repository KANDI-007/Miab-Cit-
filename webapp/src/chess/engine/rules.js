/**
 * Règles : échec, mat, pat, roque, en passant, promotion.
 * Filtrage des coups légaux (ne pas laisser son roi en échec).
 */
import { cloneBoard, getPiece, setPiece, findKing, createPiece } from './board.js';
import { getAllPseudoLegalMoves, getPseudoLegalMovesForPiece } from './moves.js';

/**
 * Vérifie si la case (row, col) est attaquée par l'adversaire.
 */
function isSquareAttacked(board, row, col, byColor) {
  const opp = byColor === 'w' ? 'b' : 'w';
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = getPiece(board, r, c);
      if (!piece || piece.color !== opp) continue;
      const moves = getPseudoLegalMovesForPiece(board, r, c, {});
      if (moves.some((m) => m.to.row === row && m.to.col === col)) return true;
    }
  }
  return false;
}

/**
 * Le roi de la couleur donnée est-il en échec ?
 */
export function isInCheck(board, color) {
  const king = findKing(board, color);
  if (!king) return false;
  const opp = color === 'w' ? 'b' : 'w';
  return isSquareAttacked(board, king.row, king.col, opp);
}

/**
 * Applique un coup sur une copie du plateau. Retourne le nouveau plateau et infos (promotion, en passant, roque).
 */
export function applyMove(board, move, flags) {
  const next = cloneBoard(board);
  const { from, to, promotion, castling } = move;
  const piece = getPiece(board, from.row, from.col);
  if (!piece) return { board: next, capture: null, enPassantTarget: null };

  next[to.row][to.col] = promotion ? createPiece(promotion, piece.color) : { ...piece };
  next[from.row][from.col] = null;

  let enPassantTarget = null;

  // En passant : le pion adverse est sur la même rangée que notre départ
  if (piece.type === 'P' && move.enPassant) {
    const captureRow = piece.color === 'w' ? to.row + 1 : to.row - 1;
    if (captureRow >= 0 && captureRow < 8) next[captureRow][to.col] = null;
  }

  // Pion avance de 2 : mémoriser pour en passant
  if (piece.type === 'P' && Math.abs(to.row - from.row) === 2) {
    enPassantTarget = { row: (from.row + to.row) / 2, col: from.col };
  }

  // Roque : déplacer la tour
  if (piece.type === 'K' && castling) {
    if (to.col === 6) {
      next[from.row][7] = null;
      next[from.row][5] = createPiece('R', piece.color);
    } else if (to.col === 2) {
      next[from.row][0] = null;
      next[from.row][3] = createPiece('R', piece.color);
    }
  }

  return { board: next, enPassantTarget };
}

/**
 * Génère les coups de roque légaux (si pas en échec, cases libres, non attaquées).
 */
function getCastlingMoves(board, color, flags) {
  const moves = [];
  const row = color === 'w' ? 7 : 0;
  const kingPos = findKing(board, color);
  if (!kingPos || kingPos.row !== row || kingPos.col !== 4) return moves;
  if (isInCheck(board, color)) return moves;

  const kingside = color === 'w' ? flags.castlingK : flags.castlingk;
  const queenside = color === 'w' ? flags.castlingQ : flags.castlingq;

  if (kingside && !getPiece(board, row, 5) && !getPiece(board, row, 6)) {
    if (!isSquareAttacked(board, row, 4, color === 'w' ? 'b' : 'w') &&
        !isSquareAttacked(board, row, 5, color === 'w' ? 'b' : 'w') &&
        !isSquareAttacked(board, row, 6, color === 'w' ? 'b' : 'w')) {
      moves.push({ from: { row, col: 4 }, to: { row, col: 6 }, castling: 'kingside' });
    }
  }
  if (queenside && !getPiece(board, row, 1) && !getPiece(board, row, 2) && !getPiece(board, row, 3)) {
    if (!isSquareAttacked(board, row, 4, color === 'w' ? 'b' : 'w') &&
        !isSquareAttacked(board, row, 3, color === 'w' ? 'b' : 'w')) {
      moves.push({ from: { row, col: 4 }, to: { row, col: 2 }, castling: 'queenside' });
    }
  }
  return moves;
}

/**
 * Génère les prises en passant légales.
 */
function getEnPassantMoves(board, color, flags) {
  const moves = [];
  const ep = flags.enPassantTarget;
  if (!ep) return moves;
  const pawnRow = color === 'w' ? 3 : 4;
  const toRow = ep.row;
  for (const dc of [-1, 1]) {
    const c = ep.col + dc;
    if (c < 0 || c > 7) continue;
    const piece = getPiece(board, pawnRow, c);
    if (piece && piece.type === 'P' && piece.color === color) {
      moves.push({
        from: { row: pawnRow, col: c },
        to: { row: toRow, col: ep.col },
        enPassant: true,
        captured: createPiece('P', color === 'w' ? 'b' : 'w'),
      });
    }
  }
  return moves;
}

/**
 * Filtre les coups pseudo-légaux : garde seulement ceux qui ne laissent pas le roi en échec.
 */
export function getLegalMoves(board, color, flags) {
  const pseudo = getAllPseudoLegalMoves(board, color, flags);
  const castling = getCastlingMoves(board, color, flags);
  const enPassant = getEnPassantMoves(board, color, flags);
  const all = [...pseudo, ...castling, ...enPassant];
  const legal = [];
  for (const move of all) {
    const { board: next } = applyMove(board, move, flags);
    if (!isInCheck(next, color)) legal.push(move);
  }
  return legal;
}

/**
 * Coups légaux pour une pièce à (row, col).
 */
export function getLegalMovesForSquare(board, row, col, flags) {
  const piece = getPiece(board, row, col);
  if (!piece) return [];
  const color = piece.color;
  const allLegal = getLegalMoves(board, color, flags);
  return allLegal.filter((m) => m.from.row === row && m.from.col === col);
}

/**
 * Échec et mat : au trait et aucun coup légal.
 */
export function isCheckmate(board, color) {
  if (!isInCheck(board, color)) return false;
  return getLegalMoves(board, color, createInitialFlags()).length === 0;
}

/**
 * Pat : au trait, pas en échec, aucun coup légal.
 */
export function isStalemate(board, color) {
  if (isInCheck(board, color)) return false;
  return getLegalMoves(board, color, createInitialFlags()).length === 0;
}

export function createInitialFlags() {
  return {
    castlingK: true,
    castlingk: true,
    castlingQ: true,
    castlingq: true,
    enPassantTarget: null,
    halfMoveClock: 0,
  };
}

/**
 * Met à jour les flags après un coup (roque, en passant, demi-coup pour 50 coups).
 */
export function updateFlagsAfterMove(flags, move, board) {
  const next = { ...flags, enPassantTarget: null };
  const piece = getPiece(board, move.from.row, move.from.col);
  if (!piece) return next;

  if (piece.type === 'K') {
    if (piece.color === 'w') next.castlingK = next.castlingQ = false;
    else next.castlingk = next.castlingq = false;
  }
  if (piece.type === 'R') {
    if (piece.color === 'w') {
      if (move.from.col === 0) next.castlingQ = false;
      if (move.from.col === 7) next.castlingK = false;
    } else {
      if (move.from.col === 0) next.castlingq = false;
      if (move.from.col === 7) next.castlingk = false;
    }
  }
  if (piece.type === 'P' && Math.abs(move.to.row - move.from.row) === 2) {
    next.enPassantTarget = { row: (move.from.row + move.to.row) / 2, col: move.from.col };
  }
  next.halfMoveClock = (piece.type === 'P' || move.captured) ? 0 : (flags.halfMoveClock || 0) + 1;
  return next;
}

/**
 * Règle des 50 coups (simplifié : 50 demi-coups sans prise ni coup de pion).
 */
export function isFiftyMoveDraw(flags) {
  return (flags.halfMoveClock || 0) >= 50;
}
