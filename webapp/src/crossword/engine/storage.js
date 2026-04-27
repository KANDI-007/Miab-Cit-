/**
 * Sauvegarde / chargement de la progression dans localStorage.
 */
const STORAGE_KEY = 'macite-crossword-state';

/**
 * Sauvegarde l'état du jeu (userGrid, timer, selectedCell, etc.).
 */
export function saveState(puzzleId, state) {
  try {
    const payload = {
      puzzleId,
      userGrid: state.userGrid,
      timer: state.timer,
      startTime: state.startTime,
      hintsUsed: state.hintsUsed ?? 0,
      revealedCells: state.revealedCells ?? [],
      savedAt: Date.now(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * Charge l'état sauvegardé pour un puzzle donné. Retourne null si rien ou puzzle différent.
 */
export function loadState(puzzleId) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (data.puzzleId !== puzzleId) return null;
    return {
      userGrid: data.userGrid,
      timer: data.timer ?? 0,
      startTime: data.startTime ? new Date(data.startTime) : null,
      hintsUsed: data.hintsUsed ?? 0,
      revealedCells: Array.isArray(data.revealedCells) ? data.revealedCells : [],
    };
  } catch (e) {
    return null;
  }
}

/**
 * Efface la sauvegarde (nouvelle partie).
 */
export function clearState() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    return true;
  } catch (e) {
    return false;
  }
}
