/**
 * Lecture et numérotation automatique de la grille.
 * Un numéro est attribué si la case est le début d'un mot horizontal OU vertical (≥ 2 lettres).
 * Numérotation séquentielle gauche → droite, haut → bas.
 */

/**
 * Indique si la case (row, col) est noire.
 */
export function isBlackCell(grid, row, col) {
  if (row < 0 || row >= grid.length || col < 0 || col >= grid[0].length) return true;
  const cell = grid[row][col];
  return cell === '#' || cell === null || cell === undefined;
}

/**
 * Longueur du mot horizontal commençant à (row, col).
 */
export function getAcrossWordLength(grid, row, col) {
  const cols = grid[0].length;
  let len = 0;
  while (col + len < cols && !isBlackCell(grid, row, col + len)) len++;
  return len;
}

/**
 * Longueur du mot vertical commençant à (row, col).
 */
export function getDownWordLength(grid, row, col) {
  const rows = grid.length;
  let len = 0;
  while (row + len < rows && !isBlackCell(grid, row + len, col)) len++;
  return len;
}

/**
 * Retourne true si (row, col) est le début d'un mot horizontal (case à gauche = noire ou bord, mot ≥ 2).
 */
export function isStartOfAcrossWord(grid, row, col) {
  if (isBlackCell(grid, row, col)) return false;
  const leftBlack = col === 0 || isBlackCell(grid, row, col - 1);
  const wordLen = getAcrossWordLength(grid, row, col);
  return leftBlack && wordLen >= 2;
}

/**
 * Retourne true si (row, col) est le début d'un mot vertical (case au-dessus = noire ou bord, mot ≥ 2).
 */
export function isStartOfDownWord(grid, row, col) {
  if (isBlackCell(grid, row, col)) return false;
  const topBlack = row === 0 || isBlackCell(grid, row - 1, col);
  const wordLen = getDownWordLength(grid, row, col);
  return topBlack && wordLen >= 2;
}

/**
 * Numérotation : pour chaque case non noire, attribue un numéro si début de mot (across et/ou down).
 * Retourne { numberGrid, numberToCell, acrossWords, downWords }
 * - numberGrid[row][col] = numéro (1-based) ou 0
 * - numberToCell[num] = { row, col }
 * - acrossWords[num] = [{ row, col }, ...] (cases du mot)
 * - downWords[num] = [{ row, col }, ...]
 */
export function numberGrid(grid) {
  const rows = grid.length;
  const cols = grid[0].length;
  const numberGrid = Array(rows).fill(null).map(() => Array(cols).fill(0));
  const numberToCell = {};
  const acrossWords = {};
  const downWords = {};
  let nextNumber = 1;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (isBlackCell(grid, r, c)) continue;
      const startAcross = isStartOfAcrossWord(grid, r, c);
      const startDown = isStartOfDownWord(grid, r, c);
      if (!startAcross && !startDown) continue;
      numberGrid[r][c] = nextNumber;
      numberToCell[nextNumber] = { row: r, col: c };
      if (startAcross) {
        const len = getAcrossWordLength(grid, r, c);
        acrossWords[nextNumber] = Array.from({ length: len }, (_, i) => ({ row: r, col: c + i }));
      }
      if (startDown) {
        const len = getDownWordLength(grid, r, c);
        downWords[nextNumber] = Array.from({ length: len }, (_, i) => ({ row: r + i, col: c }));
      }
      nextNumber++;
    }
  }

  return { numberGrid, numberToCell, acrossWords, downWords };
}

/**
 * Extrait la solution (lettres) d'une grille en tableau 2D de caractères.
 */
export function getSolutionGrid(grid) {
  return grid.map((row) =>
    row.map((cell) => (cell === '#' ? '#' : (cell || '').toString().toUpperCase().slice(0, 1)))
  );
}

/**
 * Retourne le numéro de la case (row, col), ou 0.
 */
export function getCellNumber(numberGrid, row, col) {
  if (row < 0 || row >= numberGrid.length || col < 0 || col >= numberGrid[0].length) return 0;
  return numberGrid[row][col] || 0;
}

/**
 * Trouve le numéro du mot across qui contient (row, col).
 */
export function getAcrossWordNumber(numberGrid, acrossWords, row, col) {
  const num = getCellNumber(numberGrid, row, col);
  if (!num) return null;
  for (const n of Object.keys(acrossWords).map(Number)) {
    if (acrossWords[n].some((p) => p.row === row && p.col === col)) return n;
  }
  return null;
}

/**
 * Trouve le numéro du mot down qui contient (row, col).
 */
export function getDownWordNumber(numberGrid, downWords, row, col) {
  const num = getCellNumber(numberGrid, row, col);
  if (!num) return null;
  for (const n of Object.keys(downWords).map(Number)) {
    if (downWords[n].some((p) => p.row === row && p.col === col)) return n;
  }
  return null;
}
