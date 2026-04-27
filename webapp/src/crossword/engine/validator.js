/**
 * Vérification des réponses : lettre par lettre.
 */
export function checkGrid(solutionGrid, userGrid) {
  const result = {};
  for (let r = 0; r < solutionGrid.length; r++) {
    for (let c = 0; c < solutionGrid[r].length; c++) {
      if (solutionGrid[r][c] === '#') continue;
      const sol = (solutionGrid[r][c] || '').toString().toUpperCase();
      const user = (userGrid[r] && userGrid[r][c] != null ? userGrid[r][c] : '').toString().toUpperCase();
      if (user === '') continue;
      result[`${r},${c}`] = sol === user ? 'correct' : 'incorrect';
    }
  }
  return result;
}

export function isGridComplete(solutionGrid, userGrid) {
  for (let r = 0; r < solutionGrid.length; r++) {
    for (let c = 0; c < solutionGrid[r].length; c++) {
      if (solutionGrid[r][c] === '#') continue;
      const sol = (solutionGrid[r][c] || '').toString().toUpperCase();
      const user = (userGrid[r] && userGrid[r][c] != null ? userGrid[r][c] : '').toString().toUpperCase();
      if (sol !== user) return false;
    }
  }
  return true;
}

export function countWhiteCells(solutionGrid) {
  let n = 0;
  for (let r = 0; r < solutionGrid.length; r++) {
    for (let c = 0; c < solutionGrid[r].length; c++) {
      if (solutionGrid[r][c] !== '#') n++;
    }
  }
  return n;
}

export function countFilledCells(userGrid) {
  if (!userGrid || !userGrid.length) return 0;
  let n = 0;
  for (let r = 0; r < userGrid.length; r++) {
    for (let c = 0; c < (userGrid[r] || []).length; c++) {
      const v = (userGrid[r][c] || '').toString().trim();
      if (v !== '') n++;
    }
  }
  return n;
}
