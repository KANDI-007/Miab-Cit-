/**
 * Logique de jeu Ludo : coups légaux, application des coups, captures, victoire.
 * Fonctions pures, pas de mutation.
 */
import {
  COLORS,
  START_PATH_INDEX,
  SAFE_PATH_INDICES,
  pathIndexToPosition,
  homeIndexToPosition,
  isSafePathIndex,
} from './board.js';

/**
 * Calcule le pathIndex effectif pour une couleur (décalage circulaire 0-51).
 */
export function normalizePathIndex(index) {
  return ((index % 52) + 52) % 52;
}

/**
 * Entrée en couloir : pathIndex + dice >= 52 et <= 56 donne homeIndex 0..4.
 */

/**
 * Coups légaux pour un joueur après un lancer de dé.
 * @param {Object} state - { players, currentPlayerIndex, diceValue }
 * @returns {Array} [{ pawnId, from, to, capture }]
 */
export function getLegalMoves(state) {
  const { players, currentPlayerIndex, diceValue } = state;
  if (diceValue === null || diceValue < 1 || diceValue > 6) return [];
  const player = players[currentPlayerIndex];
  if (!player || !player.pawns) return [];
  const color = player.color;
  const moves = [];

  for (const pawn of player.pawns) {
    if (pawn.isFinished) continue;

    if (pawn.isHome) {
      if (diceValue !== 6) continue;
      const startIdx = START_PATH_INDEX[color];
      const pos = pathIndexToPosition(startIdx, color);
      const occupied = isPathOrHomeOccupiedByOther(players, color, startIdx, null, null);
      if (occupied) continue;
      moves.push({
        pawnId: pawn.id,
        from: { isHome: true },
        to: { pathIndex: startIdx, homeIndex: null },
        capture: null,
      });
      continue;
    }

    if (pawn.homeIndex !== undefined && pawn.homeIndex !== null) {
      const nextHome = pawn.homeIndex + diceValue;
      if (nextHome > 4) continue;
      const targetPos = homeIndexToPosition(color, nextHome);
      const occupiedBySame = isHomeStretchOccupiedBySame(players, color, pawn.id, nextHome);
      if (occupiedBySame) continue;
      moves.push({
        pawnId: pawn.id,
        from: { pathIndex: null, homeIndex: pawn.homeIndex },
        to: { pathIndex: null, homeIndex: nextHome },
        capture: null,
      });
      continue;
    }

    const pathIndex = pawn.pathIndex;
    if (pathIndex === undefined || pathIndex === null) continue;

    const startIdx = START_PATH_INDEX[color];
    const stepsFromStart = (pathIndex - startIdx + 52) % 52;
    const nextSteps = stepsFromStart + diceValue;

    if (nextSteps <= 51) {
      const nextPathIndex = (startIdx + nextSteps) % 52;
      const other = getPawnAtPath(players, nextPathIndex, color);
      if (other && other.color === color) continue;
      if (other && other.color !== color && isSafePathIndex(nextPathIndex)) continue;
      moves.push({
        pawnId: pawn.id,
        from: { pathIndex, homeIndex: null },
        to: { pathIndex: nextPathIndex, homeIndex: null },
        capture: other && other.color !== color ? other : null,
      });
      continue;
    }

    if (nextSteps >= 52 && nextSteps <= 56) {
      const stepsIntoHome = nextSteps - 52;
      const occupiedBySame = isHomeStretchOccupiedBySame(players, color, pawn.id, stepsIntoHome);
      if (occupiedBySame) continue;
      moves.push({
        pawnId: pawn.id,
        from: { pathIndex, homeIndex: null },
        to: { pathIndex: null, homeIndex: stepsIntoHome },
        capture: null,
      });
    }
  }

  return moves;
}

function isPathOrHomeOccupiedByOther(players, excludeColor, pathIndex, homeColor, homeIndex) {
  for (const p of players) {
    if (p.color === excludeColor) continue;
    for (const pawn of p.pawns) {
      if (pawn.isFinished) continue;
      if (pawn.isHome) continue;
      if (pawn.pathIndex === pathIndex) return true;
      if (homeColor && p.color === homeColor && pawn.homeIndex === homeIndex) return true;
    }
  }
  return false;
}

function getPawnAtPath(players, pathIndex, excludeColor) {
  for (const p of players) {
    for (const pawn of p.pawns) {
      if (pawn.isHome || pawn.isFinished) continue;
      if (pawn.pathIndex === pathIndex && p.color !== excludeColor) return { ...pawn, color: p.color };
    }
  }
  return null;
}

function isHomeStretchOccupiedBySame(players, color, excludePawnId, homeIndex) {
  const player = players.find((pl) => pl.color === color);
  if (!player) return false;
  return player.pawns.some((pa) => pa.id !== excludePawnId && pa.homeIndex === homeIndex);
}

/**
 * Applique un coup et retourne le nouvel état (sans muter).
 */
export function applyMove(state, move) {
  const { players, currentPlayerIndex, diceValue, eventLog } = state;
  const player = players[currentPlayerIndex];
  const pawn = player.pawns.find((p) => p.id === move.pawnId);
  if (!pawn) return state;

  const newPlayers = players.map((pl) => ({
    ...pl,
    pawns: pl.pawns.map((pa) => {
      if (move.capture && pa.id === move.capture.id) {
        return { ...pa, isHome: true, pathIndex: null, homeIndex: null };
      }
      if (pa.id === move.pawnId) {
        if (move.to.pathIndex !== null) {
          return { ...pa, isHome: false, pathIndex: move.to.pathIndex, homeIndex: null };
        }
        if (move.to.homeIndex !== null) {
          const isFinished = move.to.homeIndex === 4;
          return {
            ...pa,
            isHome: false,
            pathIndex: null,
            homeIndex: move.to.homeIndex,
            isFinished,
          };
        }
      }
      return { ...pa };
    }),
  }));

  let newLog = [...(eventLog || [])];
  if (move.capture) {
    newLog.push(`${player.color} capture ${move.capture.color} !`);
  }
  if (move.from.isHome) {
    newLog.push(`${player.color} sort un pion !`);
  }

  const winner = getWinner(newPlayers);
  const nextPlayerIndex = diceValue === 6 ? currentPlayerIndex : (currentPlayerIndex + 1) % players.length;
  return {
    ...state,
    players: newPlayers,
    currentPlayerIndex: winner !== null ? currentPlayerIndex : nextPlayerIndex,
    diceValue: null,
    diceRolled: false,
    movablePawns: [],
    gameStatus: winner !== null ? 'finished' : state.gameStatus,
    winner,
    eventLog: newLog,
  };
}

/**
 * Vérifie si le joueur actuel a gagné (4 pions terminés).
 */
export function getWinner(players) {
  for (const p of players) {
    const finished = p.pawns.filter((pa) => pa.isFinished).length;
    if (finished === 4) return p.id;
  }
  return null;
}

/**
 * Crée l'état initial du jeu.
 * @param {number} numPlayers
 * @param {string[]} [colors]
 * @param {{ aiPlayerIndex?: number }} [options] - aiPlayerIndex = indice du joueur IA (ex: 1 pour le 2e joueur)
 */
export function createInitialState(numPlayers = 4, colors = COLORS.slice(0, numPlayers), options = {}) {
  const aiIndex = options.aiPlayerIndex ?? -1;
  const players = colors.map((color, i) => ({
    id: `player-${i}`,
    color,
    name: ['Rouge', 'Bleu', 'Jaune', 'Vert'][i],
    isAI: i === aiIndex,
    pawns: [
      { id: `${color}-0`, isHome: true, pathIndex: null, homeIndex: null, isFinished: false },
      { id: `${color}-1`, isHome: true, pathIndex: null, homeIndex: null, isFinished: false },
      { id: `${color}-2`, isHome: true, pathIndex: null, homeIndex: null, isFinished: false },
      { id: `${color}-3`, isHome: true, pathIndex: null, homeIndex: null, isFinished: false },
    ],
  }));
  return {
    players,
    currentPlayerIndex: 0,
    diceValue: null,
    diceRolled: false,
    movablePawns: [],
    gameStatus: 'playing',
    winner: null,
    eventLog: [],
  };
}
