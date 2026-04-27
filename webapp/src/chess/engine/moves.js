/**
 * Génération des coups (pseudo-légaux).
 * Les coups qui mettent son propre roi en échec sont filtrés dans rules.js.
 */
import { getPiece } from './board.js';

const DIRECTIONS = Object.freeze({
  R: [[0, 1], [0, -1], [1, 0], [-1, 0]],
  B: [[1, 1], [1, -1], [-1, 1], [-1, -1]],
  Q: [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]],
  N: [[2, 1], [2, -1], [-2, 1], [-2, -1], [1, 2], [1, -2], [-1, 2], [-1, -2]],
  K: [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]],
});

/**
 * Génère les déplacements en ligne (Tour, Fou, Dame).
 */
function slidingMoves(board, row, col, piece, directions) {
  const moves = [];
  const color = piece.color;
  for (const [dr, dc] of directions) {
    let r = row + dr;
    let c = col + dc;
    while (r >= 0 && r < 8 && c >= 0 && c < 8) {
      const target = getPiece(board, r, c);
      if (!target) {
        moves.push({ from: { row, col }, to: { row: r, col: c } });
      } else {
        if (target.color !== color) moves.push({ from: { row, col }, to: { row: r, col: c }, captured: target });
        break;
      }
      r += dr;
      c += dc;
    }
  }
  return moves;
}

/**
 * Génère les déplacements d'une case (Roi) ou en L (Cavalier).
 */
function singleMoves(board, row, col, piece, directions) {
  const moves = [];
  const color = piece.color;
  for (const [dr, dc] of directions) {
    const r = row + dr;
    const c = col + dc;
    if (r < 0 || r > 7 || c < 0 || c > 7) continue;
    const target = getPiece(board, r, c);
    if (!target || target.color !== color) {
      moves.push({ from: { row, col }, to: { row: r, col: c }, captured: target || undefined });
    }
  }
  return moves;
}

/**
 * Coups du pion (sans en passant, géré dans rules).
 */
function pawnMoves(board, row, col, piece) {
  const moves = [];
  const color = piece.color;
  const dir = color === 'w' ? -1 : 1;
  const startRow = color === 'w' ? 6 : 1;

  // Avance 1
  if (!getPiece(board, row + dir, col)) {
    moves.push({ from: { row, col }, to: { row: row + dir, col } });
    // Avance 2 depuis la position initiale
    if (row === startRow && !getPiece(board, row + 2 * dir, col)) {
      moves.push({ from: { row, col }, to: { row: row + 2 * dir, col }, pawnTwo: true });
    }
  }

  // Prise diagonale
  for (const dc of [-1, 1]) {
    const nc = col + dc;
    if (nc < 0 || nc > 7) continue;
    const target = getPiece(board, row + dir, nc);
    if (target && target.color !== color) {
      moves.push({ from: { row, col }, to: { row: row + dir, col: nc }, captured: target });
    }
  }

  return moves;
}

/**
 * Tous les coups pseudo-légaux pour une pièce à (row, col).
 */
export function getPseudoLegalMovesForPiece(board, row, col, flags) {
  const piece = getPiece(board, row, col);
  if (!piece) return [];

  let moves = [];
  switch (piece.type) {
    case 'P':
      moves = pawnMoves(board, row, col, piece);
      break;
    case 'R':
      moves = slidingMoves(board, row, col, piece, DIRECTIONS.R);
      break;
    case 'B':
      moves = slidingMoves(board, row, col, piece, DIRECTIONS.B);
      break;
    case 'Q':
      moves = slidingMoves(board, row, col, piece, DIRECTIONS.Q);
      break;
    case 'N':
      moves = singleMoves(board, row, col, piece, DIRECTIONS.N);
      break;
    case 'K':
      moves = singleMoves(board, row, col, piece, DIRECTIONS.K);
      break;
    default:
      return [];
  }

  return moves;
}

/**
 * Tous les coups pseudo-légaux pour la couleur au trait.
 */
export function getAllPseudoLegalMoves(board, color, flags) {
  const moves = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = getPiece(board, r, c);
      if (piece && piece.color === color) {
        moves.push(...getPseudoLegalMovesForPiece(board, r, c, flags));
      }
    }
  }
  return moves;
}
