/**
 * Représentation du plateau d'échecs.
 * board[row][col] : row 0 = rang 8 (noirs), row 7 = rang 1 (blancs)
 * col 0 = a, col 7 = h
 * Aucune mutation directe : toutes les fonctions retournent de nouvelles structures.
 */

const PIECES = Object.freeze({
  K: 'K', Q: 'Q', R: 'R', B: 'B', N: 'N', P: 'P',
});

const COLORS = Object.freeze({ w: 'w', b: 'b' });

/**
 * Crée une pièce.
 * @param {string} type - K, Q, R, B, N, P
 * @param {string} color - 'w' | 'b'
 */
export function createPiece(type, color) {
  return { type, color };
}

/**
 * Plateau initial (position de départ).
 */
export function createInitialBoard() {
  const backRank = (color) => [
    createPiece('R', color),
    createPiece('N', color),
    createPiece('B', color),
    createPiece('Q', color),
    createPiece('K', color),
    createPiece('B', color),
    createPiece('N', color),
    createPiece('R', color),
  ];
  const pawns = (color) => Array(8).fill(null).map(() => createPiece('P', color));
  return [
    backRank('b'),
    pawns('b'),
    ...Array(4).fill(null).map(() => Array(8).fill(null)),
    pawns('w'),
    backRank('w'),
  ];
}

/**
 * Copie profonde du plateau.
 */
export function cloneBoard(board) {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

/**
 * Retourne la pièce à (row, col) ou null.
 */
export function getPiece(board, row, col) {
  if (row < 0 || row > 7 || col < 0 || col > 7) return null;
  return board[row][col];
}

/**
 * Nouveau plateau avec une pièce placée à (row, col). Ne modifie pas l'original.
 */
export function setPiece(board, row, col, piece) {
  const next = cloneBoard(board);
  next[row][col] = piece ? { ...piece } : null;
  return next;
}

/**
 * Trouve la position du roi d'une couleur.
 */
export function findKing(board, color) {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = getPiece(board, r, c);
      if (p && p.type === 'K' && p.color === color) return { row: r, col: c };
    }
  }
  return null;
}

export { PIECES, COLORS };
