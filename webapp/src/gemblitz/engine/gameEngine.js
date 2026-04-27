/**
 * Gem Blitz — moteur Match 3 « production » (style Candy Crush).
 *
 * Modèle de case : { color: 0..5, special } ou null (vide).
 * special : NONE | STRIPE_H | STRIPE_V | WRAPPED | BOMB
 *
 * Boucle resolve (cascade) : tant qu’il y a match 3+ → expand (spéciaux) → destroy → gravity → spawn.
 *
 * Checklist spec :
 * - Swap strict (match 3+ OU combo spéciaux légaux via isSwapLegal) — UI : swap visuel puis revert si refus.
 * - Rayé H/V, bombe 5+, emballé L/T ; rayés ×2 dans le même match → croix ; 2+ emballés → zone 5×5.
 * - Bombe + couleur / bombe + bombe : applySwapSpecialEffects (React + 1er pas cascade).
 * - API : findMatches, destroyMatches, applyGravity, spawnNewCandies (= fillEmpty),
 *   resolveOneCascadeStep, resolveBoard (= resolveBoardFull), createSpecialCandy (= candy).
 */

export const COLS = 8;
export const ROWS = 8;
export const GEM_TYPES = 6;

export const SPECIAL = {
  NONE: 0,
  STRIPE_H: 1,
  STRIPE_V: 2,
  WRAPPED: 3,
  BOMB: 4,
};

export const GEMS_EMOJI = ['🔴', '🔵', '🟢', '🟡', '🟣', '🟠'];
export const GEM_COLORS_HEX = ['#ff4d6d', '#4cc9f0', '#7bed9f', '#ffd700', '#bf5af2', '#ff9f43'];

export { ALL_LEVELS as LEVELS, getLevelByIndex } from './levelDefinitions.js';

const MAX_EXPAND = 64;
const MAX_CASCADE_STEPS = 80;

/** @returns {{ color: number, special: number }} */
export function candy(color, special = SPECIAL.NONE) {
  if (special === SPECIAL.NONE) return { color };
  return { color, special };
}

export function normalizeCell(x) {
  if (x == null) return null;
  if (typeof x === 'number') return { color: x, special: SPECIAL.NONE };
  return { color: x.color, special: x.special ?? SPECIAL.NONE };
}

export function getColor(cell) {
  if (cell == null) return null;
  if (typeof cell === 'number') return cell;
  return cell.color;
}

export function getSpecial(cell) {
  if (cell == null || typeof cell === 'number') return SPECIAL.NONE;
  return cell.special ?? SPECIAL.NONE;
}

export function randGem() {
  return candy(Math.floor(Math.random() * GEM_TYPES));
}

export function cloneGrid(grid) {
  return grid.map((row) => row.map((c) => {
    if (c == null) return null;
    if (typeof c === 'number') return { color: c, special: SPECIAL.NONE };
    return { color: c.color, special: c.special ?? SPECIAL.NONE };
  }));
}

export function swapInGrid(grid, r1, c1, r2, c2) {
  const t = grid[r1][c1];
  grid[r1][c1] = grid[r2][c2];
  grid[r2][c2] = t;
}

function key(r, c) {
  return `${r},${c}`;
}

function parseKey(k) {
  const [r, c] = k.split(',').map(Number);
  return { r, c };
}

/**
 * Alignements 3+ (horizontal / vertical), même couleur (les spéciaux comptent comme leur couleur).
 * @returns {Set<string>} clés "r,c"
 */
export function findLineMatchedKeys(grid) {
  const matched = new Set();

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS - 2; c++) {
      const t = getColor(grid[r][c]);
      if (t == null) continue;
      if (getColor(grid[r][c + 1]) !== t || getColor(grid[r][c + 2]) !== t) continue;
      let len = 3;
      while (c + len < COLS && getColor(grid[r][c + len]) === t) len++;
      for (let i = 0; i < len; i++) matched.add(key(r, c + i));
    }
  }

  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r < ROWS - 2; r++) {
      const t = getColor(grid[r][c]);
      if (t == null) continue;
      if (getColor(grid[r + 1][c]) !== t || getColor(grid[r + 2][c]) !== t) continue;
      let len = 3;
      while (r + len < ROWS && getColor(grid[r + len][c]) === t) len++;
      for (let i = 0; i < len; i++) matched.add(key(r + i, c));
    }
  }

  return matched;
}

/** @deprecated alias pratique pour l’UI / tests */
export function findMatches(grid) {
  return [...findLineMatchedKeys(grid)].map(parseKey);
}

function isSpecialCell(cell) {
  return cell != null && getSpecial(cell) !== SPECIAL.NONE;
}

function clearAllOfColor(grid, color) {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (grid[r][c] != null && getColor(grid[r][c]) === color) {
        grid[r][c] = null;
      }
    }
  }
}

/**
 * Swap légal : combo spéciaux adjacents, ou bombe + bonbon, ou alignement 3+ après swap.
 */
export function isSwapLegal(grid, r1, c1, r2, c2) {
  const a = grid[r1][c1];
  const b = grid[r2][c2];
  if (a == null || b == null) return false;

  const sa = getSpecial(a);
  const sb = getSpecial(b);

  if (sa === SPECIAL.BOMB || sb === SPECIAL.BOMB) return true;
  if (isSpecialCell(a) && isSpecialCell(b)) return true;

  const g = cloneGrid(grid);
  swapInGrid(g, r1, c1, r2, c2);
  return findLineMatchedKeys(g).size > 0;
}

/**
 * Longueur horizontale / verticale dans l’ensemble M (même couleur que la case pivot).
 */
function hSpanInM(grid, M, r, c, color) {
  let L = 0;
  for (let cc = c - 1; cc >= 0 && M.has(key(r, cc)) && getColor(grid[r][cc]) === color; cc--) L++;
  let R = 0;
  for (let cc = c + 1; cc < COLS && M.has(key(r, cc)) && getColor(grid[r][cc]) === color; cc++) R++;
  return L + 1 + R;
}

function vSpanInM(grid, M, r, c, color) {
  let U = 0;
  for (let rr = r - 1; rr >= 0 && M.has(key(rr, c)) && getColor(grid[rr][c]) === color; rr--) U++;
  let D = 0;
  for (let rr = r + 1; rr < ROWS && M.has(key(rr, c)) && getColor(grid[rr][c]) === color; rr++) D++;
  return U + 1 + D;
}

/**
 * Nouveaux spéciaux : au plus un par segment (4 = rayé, 5+ = bombe), plus emballés (L/T).
 * Alignement horizontal de 4 → rayé ligne (STRIPE_H) ; vertical de 4 → rayé colonne (STRIPE_V) — comme Candy Crush.
 * @returns {Map<string, { color: number, special: number }>}
 */
function computeNewSpecials(grid, M) {
  const out = new Map();
  if (M.size === 0) return out;

  const used = new Set();

  /** Segments horizontaux maximaux dans M */
  for (let r = 0; r < ROWS; r++) {
    let c = 0;
    while (c < COLS) {
      if (!M.has(key(r, c)) || grid[r][c] == null) {
        c += 1;
        continue;
      }
      const color = getColor(grid[r][c]);
      const start = c;
      while (c < COLS && M.has(key(r, c)) && getColor(grid[r][c]) === color) c += 1;
      const len = c - start;
      const mid = start + Math.floor((len - 1) / 2);
      const kr = key(r, mid);
      if (len >= 5) {
        out.set(kr, { color, special: SPECIAL.BOMB });
        used.add(kr);
      } else if (len === 4) {
        if (!used.has(kr)) {
          out.set(kr, { color, special: SPECIAL.STRIPE_H });
          used.add(kr);
        }
      }
    }
  }

  /** Segments verticaux maximaux dans M */
  for (let c = 0; c < COLS; c++) {
    let r = 0;
    while (r < ROWS) {
      if (!M.has(key(r, c)) || grid[r][c] == null) {
        r += 1;
        continue;
      }
      const color = getColor(grid[r][c]);
      const start = r;
      while (r < ROWS && M.has(key(r, c)) && getColor(grid[r][c]) === color) r += 1;
      const len = r - start;
      const mid = start + Math.floor((len - 1) / 2);
      const kr = key(mid, c);
      if (len >= 5) {
        out.set(kr, { color, special: SPECIAL.BOMB });
        used.add(kr);
      } else if (len === 4) {
        if (!used.has(kr)) {
          out.set(kr, { color, special: SPECIAL.STRIPE_V });
          used.add(kr);
        }
      }
    }
  }

  /** L / T : intersection h≥3 et v≥3, pas ligne droite 5+ */
  for (const kr of M) {
    if (used.has(kr)) continue;
    const { r, c } = parseKey(kr);
    const cell = grid[r][c];
    const color = getColor(cell);
    if (color == null) continue;
    const h = hSpanInM(grid, M, r, c, color);
    const v = vSpanInM(grid, M, r, c, color);
    if (h >= 3 && v >= 3 && h < 5 && v < 5) {
      out.set(kr, { color, special: SPECIAL.WRAPPED });
      used.add(kr);
    }
  }

  return out;
}

/** Ajoute toutes les cases d’une couleur au set D */
function addAllColor(grid, D, color) {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const cell = grid[r][c];
      if (cell != null && getColor(cell) === color) {
        D.add(key(r, c));
      }
    }
  }
}

/** Cases voisines orthogonales */
function neighbors4(r, c) {
  const o = [];
  if (r > 0) o.push([r - 1, c]);
  if (r < ROWS - 1) o.push([r + 1, c]);
  if (c > 0) o.push([r, c - 1]);
  if (c < COLS - 1) o.push([r, c + 1]);
  return o;
}

/**
 * Expansion : rayés (ligne/colonne), emballé 3×3, bombe (toute une couleur).
 * Si ≥2 rayés dans le match initial → chaque rayé déclenche ligne + colonne (croix type combo).
 */
function expandDestruction(grid, lineKeys) {
  const D = new Set(lineKeys);
  /** ≥2 emballés dans le même match → zone d’explosion élargie (Chebyshev 2 = 5×5), « double explosion » */
  const wrappedInMatch = [...lineKeys].filter((k) => {
    const { r, c } = parseKey(k);
    return getSpecial(grid[r][c]) === SPECIAL.WRAPPED;
  }).length;
  const wrappedBlastR = wrappedInMatch >= 2 ? 2 : 1;

  const stripesInLine = [...lineKeys].filter((k) => {
    const { r, c } = parseKey(k);
    const sp = getSpecial(grid[r][c]);
    return sp === SPECIAL.STRIPE_H || sp === SPECIAL.STRIPE_V;
  }).length;
  const crossStripes = stripesInLine >= 2;

  let guard = 0;
  let changed = true;
  while (changed && guard++ < MAX_EXPAND) {
    changed = false;
    const snapshot = [...D];
    for (const k of snapshot) {
      const { r, c } = parseKey(k);
      const cell = grid[r][c];
      if (cell == null) continue;
      const sp = getSpecial(cell);
      const col = getColor(cell);

      if (sp === SPECIAL.STRIPE_H) {
        for (let cc = 0; cc < COLS; cc++) {
          const nk = key(r, cc);
          if (!D.has(nk)) {
            D.add(nk);
            changed = true;
          }
        }
        if (crossStripes) {
          for (let rr = 0; rr < ROWS; rr++) {
            const nk = key(rr, c);
            if (!D.has(nk)) {
              D.add(nk);
              changed = true;
            }
          }
        }
      } else if (sp === SPECIAL.STRIPE_V) {
        for (let rr = 0; rr < ROWS; rr++) {
          const nk = key(rr, c);
          if (!D.has(nk)) {
            D.add(nk);
            changed = true;
          }
        }
        if (crossStripes) {
          for (let cc = 0; cc < COLS; cc++) {
            const nk = key(r, cc);
            if (!D.has(nk)) {
              D.add(nk);
              changed = true;
            }
          }
        }
      } else if (sp === SPECIAL.WRAPPED) {
        const R = wrappedBlastR;
        for (let dr = -R; dr <= R; dr++) {
          for (let dc = -R; dc <= R; dc++) {
            const rr = r + dr;
            const cc = c + dc;
            if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS) continue;
            const nk = key(rr, cc);
            if (!D.has(nk)) {
              D.add(nk);
              changed = true;
            }
          }
        }
      } else if (sp === SPECIAL.BOMB) {
        let targetColor = null;
        for (const [rr, cc] of neighbors4(r, c)) {
          const ch = grid[rr][cc];
          if (ch != null && getSpecial(ch) !== SPECIAL.BOMB) {
            targetColor = getColor(ch);
            break;
          }
        }
        if (targetColor != null) {
          const before = D.size;
          addAllColor(grid, D, targetColor);
          if (D.size > before) changed = true;
        } else {
          for (let rr = 0; rr < ROWS; rr++) {
            for (let cc = 0; cc < COLS; cc++) {
              const nk = key(rr, cc);
              if (!D.has(nk)) {
                D.add(nk);
                changed = true;
              }
            }
          }
        }
      }
    }
  }

  return D;
}

/**
 * Swap spécial sans alignement 3+ (déjà swappé) : bombe+bombe, bombe+couleur, 2 spéciaux adjacents…
 * @returns {boolean}
 */
export function applySwapSpecialEffects(grid, r1, c1, r2, c2) {
  const A = grid[r1][c1];
  const B = grid[r2][c2];
  if (A == null || B == null) return false;

  const sa = getSpecial(A);
  const sb = getSpecial(B);

  if (sa === SPECIAL.BOMB && sb === SPECIAL.BOMB) {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        grid[r][c] = null;
      }
    }
    return true;
  }

  if (sa === SPECIAL.BOMB || sb === SPECIAL.BOMB) {
    const other = sa === SPECIAL.BOMB ? B : A;
    const col = getColor(other);
    grid[r1][c1] = null;
    grid[r2][c2] = null;
    if (col != null) {
      clearAllOfColor(grid, col);
    }
    return true;
  }

  if (isSpecialCell(A) && isSpecialCell(B)) {
    const D = expandDestruction(grid, new Set([key(r1, c1), key(r2, c2)]));
    for (const k of D) {
      const { r, c } = parseKey(k);
      grid[r][c] = null;
    }
    return D.size > 0;
  }

  return false;
}

export function applyGravity(grid) {
  for (let c = 0; c < COLS; c++) {
    let writeRow = ROWS - 1;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (grid[r][c] !== null) {
        grid[writeRow][c] = grid[r][c];
        if (writeRow !== r) grid[r][c] = null;
        writeRow--;
      }
    }
    for (let r = writeRow; r >= 0; r--) {
      grid[r][c] = null;
    }
  }
}

export function fillEmpty(grid) {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (grid[r][c] === null) {
        grid[r][c] = randGem();
      }
    }
  }
}

/**
 * Une itération : match → expansion → destruction + placements spéciaux → gravité → spawn.
 * Mutate `grid` (déjà un clone côté appelant si besoin).
 * @returns {{ done: boolean, destroyed: {r,c}[], destroyedCount: number, destroyedColors: number[], newSpecials: {r,c,color,special}[] }}
 */
export function resolveOneCascadeStep(grid) {
  const lineKeys = findLineMatchedKeys(grid);
  if (lineKeys.size === 0) {
    return { done: true, destroyed: [], destroyedCount: 0, destroyedColors: [], newSpecials: [] };
  }

  const newSpecs = computeNewSpecials(grid, lineKeys);
  const survivorKeys = new Set(newSpecs.keys());

  let toDestroy = expandDestruction(grid, lineKeys);

  for (const sk of survivorKeys) {
    toDestroy.delete(sk);
  }

  const destroyed = [...toDestroy].map(parseKey);
  const destroyedColors = destroyed.map(({ r, c }) => getColor(grid[r][c]) ?? 0);

  for (const k of toDestroy) {
    const { r, c } = parseKey(k);
    grid[r][c] = null;
  }

  const newSpecials = [];
  for (const [k, spec] of newSpecs) {
    const { r, c } = parseKey(k);
    grid[r][c] = candy(spec.color, spec.special);
    newSpecials.push({ r, c, color: spec.color, special: spec.special });
  }

  applyGravity(grid);
  fillEmpty(grid);

  return {
    done: false,
    destroyed,
    destroyedCount: destroyed.length,
    destroyedColors,
    newSpecials,
  };
}

/**
 * Résout toute la cascade d’un coup (tests / simulation).
 */
export function resolveBoardFull(grid) {
  let g = cloneGrid(grid);
  let total = 0;
  let steps = 0;
  let combo = 0;
  while (steps++ < MAX_CASCADE_STEPS) {
    const step = resolveOneCascadeStep(g);
    if (step.done) break;
    combo += 1;
    total += calcPoints(step.destroyedCount ?? 0, combo, 0);
  }
  return { grid: g, scoreDelta: total };
}

export function calcPoints(count, combo, level) {
  const base = count * 50;
  const comboMult = combo > 1 ? 1 + (combo - 1) * 0.5 : 1;
  return Math.round(base * comboMult * (level + 1));
}

export function hasPossibleMoves(grid) {
  return findFirstMove(grid) !== null;
}

export function findFirstMove(grid) {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      for (const [dr, dc] of [
        [0, 1],
        [1, 0],
      ]) {
        const r2 = r + dr;
        const c2 = c + dc;
        if (r2 >= ROWS || c2 >= COLS) continue;
        if (isSwapLegal(grid, r, c, r2, c2)) return { r1: r, c1: c, r2, c2 };
      }
    }
  }
  return null;
}

export function createInitialGrid() {
  let grid;
  do {
    grid = [];
    for (let r = 0; r < ROWS; r++) {
      grid[r] = [];
      for (let c = 0; c < COLS; c++) {
        grid[r][c] = randGem();
      }
    }
  } while (findLineMatchedKeys(grid).size > 0);
  return grid;
}

export function createShuffledGrid() {
  let grid;
  do {
    grid = [];
    for (let r = 0; r < ROWS; r++) {
      grid[r] = [];
      for (let c = 0; c < COLS; c++) {
        grid[r][c] = randGem();
      }
    }
  } while (findLineMatchedKeys(grid).size > 0 || !hasPossibleMoves(grid));
  return grid;
}

export function isAdjacent(a, b) {
  return Math.abs(a.r - b.r) + Math.abs(a.c - b.c) === 1;
}

// ——— API modulaire (noms attendus intégration / spec) ———

/**
 * Supprime les cases indiquées (clés "r,c" ou liste { r, c }).
 */
export function destroyMatches(grid, cells) {
  for (const item of cells) {
    const { r, c } = typeof item === 'string' ? parseKey(item) : item;
    if (r >= 0 && r < ROWS && c >= 0 && c < COLS) grid[r][c] = null;
  }
}

/** Remplit les null avec de nouvelles gemmes normales (spawn en tête après gravité). */
export function spawnNewCandies(grid) {
  fillEmpty(grid);
}

/** Fabrique une case spéciale (ou normale si special === NONE). */
export function createSpecialCandy(color, specialType = SPECIAL.NONE) {
  return candy(color, specialType);
}

/**
 * Résout le plateau jusqu’à plus aucun match (cascade complète).
 * @returns {{ grid, scoreDelta }}
 */
export function resolveBoard(grid) {
  return resolveBoardFull(grid);
}
