/**
 * IA simple : prioriser capture > sortir un pion > avancer le pion le plus avancé.
 */
import { getLegalMoves } from './gameLogic.js';

export function chooseMove(state) {
  const moves = getLegalMoves(state);
  if (moves.length === 0) return null;
  const capture = moves.find((m) => m.capture !== null);
  if (capture) return capture;
  const exit = moves.find((m) => m.from.isHome === true);
  if (exit) return exit;
  const player = state.players[state.currentPlayerIndex];
  let best = moves[0];
  let bestScore = -1;
  for (const m of moves) {
    let score = 0;
    if (m.to.pathIndex != null) score = m.to.pathIndex;
    else if (m.to.homeIndex != null) score = 52 + m.to.homeIndex;
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  return best;
}
