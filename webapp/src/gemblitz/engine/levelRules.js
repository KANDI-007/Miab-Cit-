/**
 * Règles victoire / défaite par niveau (branché sur Gem Blitz).
 * Jelly / ingredients : MVP = même condition que score (objectif score atteint).
 */

import { LEVEL_TYPES } from './levelDefinitions.js';

/**
 * @param {import('./levelDefinitions.js').LevelDefinition} level
 * @param {{ score: number, movesLeft: number, timeLeft: number, hasTimer: boolean }} state
 */
export function checkLevelWin(level, { score }) {
  if (!level) return false;
  if (score < level.target) return false;

  switch (level.type) {
    case LEVEL_TYPES.SCORE:
    case LEVEL_TYPES.TIMED:
      return true;
    case LEVEL_TYPES.JELLY:
      /* Futur : jellyCleared >= level.jellyTarget */
      return true;
    case LEVEL_TYPES.INGREDIENTS:
      /* Futur : ingredientsCollected >= level.ingredientsTarget */
      return true;
    default:
      return true;
  }
}

/**
 * Défaite par manque de coups (après dernier swap / cascade).
 */
export function checkLoseNoMoves(level, score, movesLeft) {
  if (movesLeft > 0) return false;
  return !checkLevelWin(level, { score });
}

/**
 * Défaite par temps.
 */
export function checkLoseTimeout(level, score, timeLeft, hasTimer) {
  if (!hasTimer) return false;
  if (timeLeft > 0) return false;
  return !checkLevelWin(level, { score });
}
