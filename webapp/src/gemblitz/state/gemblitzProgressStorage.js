/**
 * Persistance globale : vies, déblocage, trophées, boosters.
 */

export const MAX_LIVES = 5;
export const REGEN_MS = 30 * 60 * 1000;
export const STORAGE_KEY = 'gemblitz-progress-v1';

const DEFAULT_BOOSTERS = {
  hammer: 2,
  rowStrip: 1,
  colorBomb: 0,
  shuffle: 3,
};

export function defaultProgress() {
  return {
    version: 1,
    lives: MAX_LIVES,
    /** Index du premier niveau encore verrouillé (0 = seul niveau 1 débloqué) */
    maxUnlockedLevelIndex: 0,
    /** Dernier niveau joué (reprise partie) */
    lastPlayedLevelIndex: 0,
    /** id niveau (1-based) -> { stars: 1..3, at: number } */
    trophies: {},
    boosters: { ...DEFAULT_BOOSTERS },
    lastRegenTimestamp: Date.now(),
  };
}

export function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultProgress();
    const p = JSON.parse(raw);
    return {
      ...defaultProgress(),
      ...p,
      boosters: { ...DEFAULT_BOOSTERS, ...(p.boosters || {}) },
      trophies: p.trophies && typeof p.trophies === 'object' ? p.trophies : {},
    };
  } catch {
    return defaultProgress();
  }
}

export function saveProgress(progress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    /* quota / private mode */
  }
}

/**
 * Régénère les vies selon le temps écoulé (1 vie / 30 min jusqu’à max).
 * @param {object} progress
 * @returns {object} progress mis à jour
 */
export function regenerateLives(progress) {
  let lives = progress.lives ?? MAX_LIVES;
  let ts = progress.lastRegenTimestamp ?? Date.now();
  const now = Date.now();

  if (lives >= MAX_LIVES) {
    return { ...progress, lives: MAX_LIVES, lastRegenTimestamp: now };
  }

  let elapsed = now - ts;
  const gained = Math.floor(elapsed / REGEN_MS);
  if (gained <= 0) {
    return { ...progress, lives, lastRegenTimestamp: ts };
  }

  lives = Math.min(MAX_LIVES, lives + gained);
  ts += gained * REGEN_MS;
  return { ...progress, lives, lastRegenTimestamp: ts };
}

export function loseLife(progress) {
  const p = regenerateLives(progress);
  return { ...p, lives: Math.max(0, (p.lives ?? 0) - 1) };
}

/**
 * @param {object} progress
 * @param {number} levelIndex 0-based
 * @param {number} stars 1-3
 * @param {number|null|undefined} elapsedSec - temps de la partie (meilleur temps conservé)
 */
export function recordLevelWin(progress, levelIndex, stars, elapsedSec = undefined) {
  const p = regenerateLives({ ...progress });
  const levelId = levelIndex + 1;
  const prev = p.trophies[levelId];
  const bestStars = Math.max(stars, prev?.stars ?? 0);
  let bestTimeSec = prev?.bestTimeSec;
  if (typeof elapsedSec === 'number' && elapsedSec >= 0 && Number.isFinite(elapsedSec)) {
    const t = Math.round(elapsedSec);
    if (bestTimeSec == null || t < bestTimeSec) {
      bestTimeSec = t;
    }
  }
  const entry = { stars: bestStars, at: Date.now() };
  if (bestTimeSec != null) entry.bestTimeSec = bestTimeSec;
  p.trophies = {
    ...p.trophies,
    [levelId]: entry,
  };
  p.maxUnlockedLevelIndex = Math.max(p.maxUnlockedLevelIndex ?? 0, levelIndex + 1);
  return p;
}

export function spendBooster(progress, key, amount = 1) {
  const p = { ...progress, boosters: { ...progress.boosters } };
  const n = p.boosters[key] ?? 0;
  if (n < amount) return { ok: false, progress: p };
  p.boosters[key] = n - amount;
  return { ok: true, progress: p };
}

export function addBooster(progress, key, amount = 1) {
  const p = { ...progress, boosters: { ...progress.boosters } };
  p.boosters[key] = (p.boosters[key] ?? 0) + amount;
  return p;
}

/** ms restantes avant la prochaine vie */
export function msUntilNextLife(progress) {
  const p = regenerateLives(progress);
  if (p.lives >= MAX_LIVES) return 0;
  const now = Date.now();
  const ts = p.lastRegenTimestamp ?? now;
  const elapsed = now - ts;
  const rem = REGEN_MS - (elapsed % REGEN_MS);
  return rem;
}
