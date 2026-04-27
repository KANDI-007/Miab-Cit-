/**
 * Définitions des niveaux — campagne longue durée (100+ niveaux).
 * Connecté au moteur via target / moves / timeSec (compat).
 */

export const LEVEL_TYPES = {
  SCORE: 'score',
  JELLY: 'jelly',
  INGREDIENTS: 'ingredients',
  TIMED: 'timed',
};

export const DIFFICULTY = {
  EASY: 'easy',
  MEDIUM: 'medium',
  HARD: 'hard',
};

/**
 * @typedef {Object} GridConfig
 * @property {Array} obstacles - réservé moteur futur (blocs, gelée)
 */

/**
 * @typedef {Object} LevelDefinition
 * @property {number} id
 * @property {string} type
 * @property {number} target - objectif score principal (jelly/ingredients utilisent aussi score en MVP)
 * @property {number} moves
 * @property {number|null} timeSec - null = pas de limite de temps
 * @property {GridConfig} gridConfig
 * @property {string} difficulty
 * @property {number} jellyTarget - affichage / futur moteur gelée
 * @property {number} ingredientsTarget
 * @property {{ star3: number, star2: number, star1: number }} starTimeSec
 *   Secondes max pour 3★ / 2★ / 1★ (temps écoulé depuis « Commencer »).
 */

const TYPE_CYCLE = [
  LEVEL_TYPES.SCORE,
  LEVEL_TYPES.TIMED,
  LEVEL_TYPES.JELLY,
  LEVEL_TYPES.INGREDIENTS,
];

const DIFF_BY_TIER = [DIFFICULTY.EASY, DIFFICULTY.MEDIUM, DIFFICULTY.HARD, DIFFICULTY.HARD];

/** Objectif score allégé : la difficulté vient surtout du chrono (étoiles temps). */
const SCORE_TARGET_FACTOR = 0.52;

/**
 * Seuils de temps (secondes) : plus tu finis vite, plus tu gagnes d’étoiles.
 */
function buildStarTimeSec(i, difficulty) {
  let star3 = Math.max(20, Math.round(48 - i * 0.16));
  if (difficulty === DIFFICULTY.EASY) {
    star3 = Math.round(star3 * 1.14);
  } else if (difficulty === DIFFICULTY.HARD) {
    star3 = Math.round(star3 * 0.86);
  }
  const star2 = Math.max(star3 + 4, Math.round(star3 * 1.34));
  const star1 = Math.max(star2 + 6, Math.round(star3 * 1.78));
  return { star3, star2, star1 };
}

/**
 * Étoiles selon le temps écoulé depuis le début du niveau (bouton Commencer).
 * @param {LevelDefinition} level
 * @param {number} elapsedSec
 * @returns {1|2|3}
 */
export function starsForElapsedTime(level, elapsedSec) {
  if (!level?.starTimeSec) return 1;
  const e = Math.max(0, Math.floor(Number(elapsedSec) || 0));
  const { star3, star2 } = level.starTimeSec;
  if (e <= star3) return 3;
  if (e <= star2) return 2;
  return 1;
}

export function starTimeShortLabel(lv) {
  const s = lv?.starTimeSec;
  if (!s) return '';
  return `3★ ≤ ${s.star3}s · 2★ ≤ ${s.star2}s`;
}

/**
 * Génère `count` niveaux avec courbe de difficulté.
 * @param {number} count
 * @returns {LevelDefinition[]}
 */
export function generateLevels(count = 120) {
  const list = [];
  for (let i = 0; i < count; i++) {
    const id = i + 1;
    const type = TYPE_CYCLE[i % TYPE_CYCLE.length];
    const tier = Math.floor(i / 30);
    const difficulty = DIFF_BY_TIER[Math.min(DIFF_BY_TIER.length - 1, tier)];

    /**
     * Calibrage vs calcPoints(..., level) : les points sont × (index + 1).
     * Objectif ≈ efficacité moyenne requise sur tous les coups du niveau.
     */
    const L = i + 1;
    let moves = Math.max(11, Math.round(28 - i * 0.13));

    if (difficulty === DIFFICULTY.EASY) {
      moves += 3;
    } else if (difficulty === DIFFICULTY.MEDIUM) {
      moves += 1;
    } else if (difficulty === DIFFICULTY.HARD) {
      moves = Math.max(10, moves - 4);
    }

    const baseEfficiency = 340;
    const tension = 0.92 + Math.min(0.22, i * 0.0019);
    let target = Math.round(baseEfficiency * L * moves * tension);

    if (difficulty === DIFFICULTY.EASY) {
      target = Math.round(target * 0.88);
    } else if (difficulty === DIFFICULTY.MEDIUM) {
      target = Math.round(target * 0.96);
    } else if (difficulty === DIFFICULTY.HARD) {
      target = Math.round(target * 1.18);
    }

    target = Math.max(200, Math.round(target * SCORE_TARGET_FACTOR));
    moves += 2;

    const starTimeSec = buildStarTimeSec(i, difficulty);

    let timeSec = null;
    if (type === LEVEL_TYPES.TIMED) {
      timeSec = Math.max(42, Math.round(88 - i * 0.52));
    } else if (i % 6 === 0) {
      timeSec = Math.max(46, Math.round(98 - i * 0.44));
    }

    if (difficulty === DIFFICULTY.HARD && timeSec != null) {
      timeSec = Math.max(36, Math.round(timeSec * 0.86));
    }

    list.push({
      id,
      type,
      target,
      moves,
      timeSec,
      gridConfig: { obstacles: [] },
      difficulty,
      jellyTarget: type === LEVEL_TYPES.JELLY ? 8 + (i % 14) : 0,
      ingredientsTarget: type === LEVEL_TYPES.INGREDIENTS ? 2 + (i % 4) : 0,
      starTimeSec,
    });
  }
  return list;
}

/** Campagne complète (ré-export nom legacy pour le moteur / UI) */
export const ALL_LEVELS = generateLevels(120);

/** @deprecated alias — même tableau */
export const LEVELS = ALL_LEVELS;

export function getLevelByIndex(index) {
  if (index < 0 || index >= ALL_LEVELS.length) return ALL_LEVELS[ALL_LEVELS.length - 1];
  return ALL_LEVELS[index];
}

export function levelObjectiveLabel(lv) {
  if (!lv) return '';
  const timeLbl = starTimeShortLabel(lv);
  const suffix = timeLbl ? ` · ${timeLbl}` : '';
  switch (lv.type) {
    case LEVEL_TYPES.JELLY:
      return `Gelée : ${lv.jellyTarget} (score ${lv.target.toLocaleString('fr-FR')})${suffix}`;
    case LEVEL_TYPES.INGREDIENTS:
      return `Ingrédients : ${lv.ingredientsTarget} (score ${lv.target.toLocaleString('fr-FR')})${suffix}`;
    case LEVEL_TYPES.TIMED:
      return `Score ${lv.target.toLocaleString('fr-FR')} avant la fin du chrono${suffix}`;
    default:
      return `Score ${lv.target.toLocaleString('fr-FR')}${suffix}`;
  }
}
