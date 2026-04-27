/**
 * Notation algébrique (courte) pour l'historique des coups.
 */
const FILES = 'abcdefgh';
const RANKS = '87654321';

export function squareToNotation(row, col) {
  return FILES[col] + RANKS[row];
}

export function moveToAlgebraic(move, board) {
  const piece = board[move.from.row][move.from.col];
  if (!piece) return '?';
  const file = FILES[move.from.col];
  const rank = RANKS[move.from.row];
  const to = squareToNotation(move.to.row, move.to.col);
  const cap = move.captured ? 'x' : '';
  const pieceLetter = piece.type === 'P' ? '' : piece.type;
  if (piece.type === 'K' && move.castling === 'kingside') return 'O-O';
  if (piece.type === 'K' && move.castling === 'queenside') return 'O-O-O';
  if (piece.type === 'P') {
    if (move.captured) return file + 'x' + to + (move.promotion ? '=' + move.promotion : '');
    return to + (move.promotion ? '=' + move.promotion : '');
  }
  return pieceLetter + (move.captured ? file + 'x' : '') + to;
}
