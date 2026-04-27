import { isBlackCell, getAcrossWordLength, getDownWordLength } from './gridParser.js';

export function getNextCell(grid, row, col, direction) {
  const start = getWordStart(grid, row, col, direction);
  if (direction === 'across') {
    const len = getAcrossWordLength(grid, start.row, start.col);
    const idx = col - start.col;
    if (idx >= 0 && idx < len - 1) return { row, col: col + 1 };
    return null;
  }
  if (direction === 'down') {
    const len = getDownWordLength(grid, start.row, start.col);
    const idx = row - start.row;
    if (idx >= 0 && idx < len - 1) return { row: row + 1, col };
    return null;
  }
  return null;
}

export function getPrevCell(grid, row, col, direction) {
  const start = getWordStart(grid, row, col, direction);
  if (direction === 'across') {
    const idx = col - start.col;
    if (idx > 0) return { row, col: col - 1 };
    return null;
  }
  if (direction === 'down') {
    const idx = row - start.row;
    if (idx > 0) return { row: row - 1, col };
    return null;
  }
  return null;
}

export function getWordStart(grid, row, col, direction) {
  if (direction === 'across') {
    let c = col;
    while (c > 0 && !isBlackCell(grid, row, c - 1)) c--;
    return { row, col: c };
  }
  if (direction === 'down') {
    let r = row;
    while (r > 0 && !isBlackCell(grid, r - 1, col)) r--;
    return { row: r, col };
  }
  return { row, col };
}

export function moveRight(grid, row, col) {
  const cols = grid[0].length;
  for (let c = col + 1; c < cols; c++) {
    if (!isBlackCell(grid, row, c)) return { row, col: c };
  }
  return null;
}

export function moveLeft(grid, row, col) {
  for (let c = col - 1; c >= 0; c--) {
    if (!isBlackCell(grid, row, c)) return { row, col: c };
  }
  return null;
}

export function moveDown(grid, row, col) {
  const rows = grid.length;
  for (let r = row + 1; r < rows; r++) {
    if (!isBlackCell(grid, r, col)) return { row: r, col };
  }
  return null;
}

export function moveUp(grid, row, col) {
  for (let r = row - 1; r >= 0; r--) {
    if (!isBlackCell(grid, r, col)) return { row: r, col };
  }
  return null;
}
