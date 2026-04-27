/**
 * Plateau Ludo 15x15 : définition des cases et des chemins.
 * Référence visuelle : HG=Rouge, HD=Bleu, BG=Jaune, BD=Vert (croix classique).
 * Pas de mutation : exports de constantes et fonctions pures.
 */

export const COLORS = Object.freeze(['red', 'blue', 'yellow', 'green']);
export const CENTER = { row: 7, col: 7 };

/**
 * Chemin principal : 52 cases en sens horaire.
 * Côté gauche (1): (2,1)->(14,1), bas (2): (14,2)->(14,14), droite (3): (13,14)->(1,14), haut (4): (1,13)->(1,1).
 * Départs sur le chemin : index 13=Rouge, 26=Bleu, 39=Vert, 0=Jaune.
 */
function buildMainPath() {
  const path = [];
  for (let r = 2; r <= 14; r++) path.push({ row: r, col: 1 });
  for (let c = 2; c <= 14; c++) path.push({ row: 14, col: c });
  for (let r = 13; r >= 1; r--) path.push({ row: r, col: 14 });
  for (let c = 13; c >= 1; c--) path.push({ row: 1, col: c });
  return path;
}
export const MAIN_PATH = Object.freeze(buildMainPath());

/**
 * Index de départ sur le chemin principal pour chaque couleur.
 * (Permutation géométrique pour aligner les coins sur la référence image 1.)
 */
export const START_PATH_INDEX = Object.freeze({
  red: 13,
  blue: 26,
  yellow: 0,
  green: 39,
});

/**
 * Couloirs finaux (5 cases) par couleur. Entrée après 51 pas depuis le départ de la couleur.
 */
export const HOME_STRETCH = Object.freeze({
  red: [{ row: 6, col: 2 }, { row: 6, col: 3 }, { row: 6, col: 4 }, { row: 6, col: 5 }, { row: 6, col: 6 }],
  blue: [{ row: 12, col: 12 }, { row: 11, col: 12 }, { row: 10, col: 12 }, { row: 9, col: 12 }, { row: 8, col: 12 }],
  yellow: [{ row: 2, col: 2 }, { row: 3, col: 2 }, { row: 4, col: 2 }, { row: 5, col: 2 }, { row: 6, col: 2 }],
  green: [{ row: 8, col: 12 }, { row: 8, col: 11 }, { row: 8, col: 10 }, { row: 8, col: 9 }, { row: 8, col: 8 }],
});

/** Index du chemin juste avant l'entrée du couloir (documentation / futurs usages). */
export const HOME_ENTRANCE_PATH_INDEX = Object.freeze({
  red: 12,
  blue: 25,
  yellow: 51,
  green: 38,
});

/**
 * Cases sûres (étoiles) : index sur le chemin principal.
 */
export const SAFE_PATH_INDICES = Object.freeze([0, 8, 13, 21, 26, 34, 39, 47]);

/**
 * Zones base 3×3 (emplacements des pions) par couleur.
 */
export const BASE_ZONES = Object.freeze({
  red: { rowMin: 0, rowMax: 2, colMin: 0, colMax: 2 },
  blue: { rowMin: 0, rowMax: 2, colMin: 12, colMax: 14 },
  yellow: { rowMin: 12, rowMax: 14, colMin: 0, colMax: 2 },
  green: { rowMin: 12, rowMax: 14, colMin: 12, colMax: 14 },
});

/**
 * Fond pastel 6×6 par coin (référence plateau) — uniquement visuel, sous le chemin / base 3×3.
 */
export const CORNER_BG = Object.freeze({
  red: { rowMin: 0, rowMax: 5, colMin: 0, colMax: 5 },
  blue: { rowMin: 0, rowMax: 5, colMin: 9, colMax: 14 },
  yellow: { rowMin: 9, rowMax: 14, colMin: 0, colMax: 5 },
  green: { rowMin: 9, rowMax: 14, colMin: 9, colMax: 14 },
});

/**
 * Positions de départ des 4 pions dans la base (ordre fixe).
 */
export const BASE_PAWN_POSITIONS = Object.freeze({
  red: [{ row: 0, col: 0 }, { row: 0, col: 1 }, { row: 1, col: 0 }, { row: 1, col: 1 }],
  blue: [{ row: 0, col: 12 }, { row: 0, col: 13 }, { row: 1, col: 12 }, { row: 1, col: 13 }],
  yellow: [{ row: 12, col: 0 }, { row: 12, col: 1 }, { row: 13, col: 0 }, { row: 13, col: 1 }],
  green: [{ row: 12, col: 13 }, { row: 12, col: 14 }, { row: 13, col: 13 }, { row: 13, col: 14 }],
});

/**
 * Retourne la position (row, col) pour un pion sur le chemin principal.
 */
export function pathIndexToPosition(pathIndex, color) {
  if (pathIndex < 0 || pathIndex > 51) return null;
  return MAIN_PATH[pathIndex];
}

/**
 * Retourne la position pour un pion dans le couloir final (homeIndex 0-4).
 */
export function homeIndexToPosition(color, homeIndex) {
  const stretch = HOME_STRETCH[color];
  if (!stretch || homeIndex < 0 || homeIndex > 4) return null;
  return stretch[homeIndex];
}

/**
 * Retourne true si pathIndex est une case sûre.
 */
export function isSafePathIndex(pathIndex) {
  return SAFE_PATH_INDICES.includes(pathIndex);
}

/**
 * Retourne le pathIndex correspondant à une position (row, col) sur le chemin principal, ou -1.
 */
export function positionToPathIndex(row, col) {
  const idx = MAIN_PATH.findIndex((p) => p.row === row && p.col === col);
  return idx >= 0 ? idx : -1;
}

/**
 * Pour une couleur, retourne l'index (0-4) dans le home stretch si (row,col) est dedans, sinon -1.
 */
export function positionToHomeIndex(color, row, col) {
  const stretch = HOME_STRETCH[color];
  if (!stretch) return -1;
  const idx = stretch.findIndex((p) => p.row === row && p.col === col);
  return idx >= 0 ? idx : -1;
}

/** Couleur dont la case de départ est sur ce pathIndex (13, 26, 39, 0). */
export const START_PATH_INDEX_TO_COLOR = Object.freeze({
  0: 'yellow',
  13: 'red',
  26: 'blue',
  39: 'green',
});

/** Flèche de départ par couleur (bord extérieur du bras). */
export const START_ARROW = Object.freeze({
  red: '>',
  blue: 'v',
  yellow: '^',
  green: '<',
});

function isBasePawnSlot(row, col) {
  for (const color of COLORS) {
    const positions = BASE_PAWN_POSITIONS[color];
    if (positions.some((p) => p.row === row && p.col === col)) return true;
  }
  return false;
}

/**
 * Génère la grille 15x15 de cellules typées (pour le rendu).
 * Priorité : chemin > couloir maison > base 3×3 > centre > fond coin 6×6.
 */
export function getGridCells() {
  const cells = [];
  for (let r = 0; r < 15; r++) {
    for (let c = 0; c < 15; c++) {
      const pathIdx = positionToPathIndex(r, c);
      let type = 'empty';
      let color = null;
      let pathIndex = null;
      let safe = false;
      let startColor = null;
      let isPawnSlot = false;

      if (pathIdx >= 0) {
        type = 'path';
        pathIndex = pathIdx;
        safe = isSafePathIndex(pathIdx);
        startColor = START_PATH_INDEX_TO_COLOR[pathIdx] ?? null;
      } else {
        let foundHome = false;
        for (const colKey of COLORS) {
          const hi = positionToHomeIndex(colKey, r, c);
          if (hi >= 0) {
            type = 'home_stretch';
            color = colKey;
            foundHome = true;
            break;
          }
        }
        if (!foundHome) {
          for (const colKey of COLORS) {
            const z = BASE_ZONES[colKey];
            if (r >= z.rowMin && r <= z.rowMax && c >= z.colMin && c <= z.colMax) {
              type = 'base';
              color = colKey;
              isPawnSlot = isBasePawnSlot(r, c);
              break;
            }
          }
        }
      }

      if (r >= 6 && r <= 8 && c >= 6 && c <= 8 && type === 'empty') {
        type = r === 7 && c === 7 ? 'center' : 'home-center';
      }
      if (type === 'empty') {
        for (const colKey of COLORS) {
          const cz = CORNER_BG[colKey];
          if (r >= cz.rowMin && r <= cz.rowMax && c >= cz.colMin && c <= cz.colMax) {
            type = 'base_corner';
            color = colKey;
            break;
          }
        }
      }

      const startArrow = type === 'path' && startColor ? START_ARROW[startColor] : null;
      cells.push({ row: r, col: c, type, color, pathIndex, safe, startColor, isPawnSlot, startArrow });
    }
  }
  return cells;
}
