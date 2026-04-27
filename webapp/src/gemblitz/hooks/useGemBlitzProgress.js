import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  loadProgress,
  saveProgress,
  regenerateLives,
  loseLife,
  recordLevelWin,
  spendBooster,
  MAX_LIVES,
  msUntilNextLife,
} from '../state/gemblitzProgressStorage.js';

/**
 * État global persistant : vies, trophées, boosters, déblocage.
 */
export function useGemBlitzProgress() {
  const [progress, setProgress] = useState(() => loadProgress());
  const [regenTick, setRegenTick] = useState(0);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    setProgress((p) => regenerateLives(p));
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      setProgress((p) => regenerateLives(p));
      setRegenTick((t) => t + 1);
    }, 30_000);
    return () => clearInterval(id);
  }, []);

  const refreshLives = useCallback(() => {
    setProgress((p) => regenerateLives(p));
  }, []);

  const onLoseLife = useCallback(() => {
    setProgress((p) => loseLife(p));
  }, []);

  const onLevelWin = useCallback((levelIndex, stars, elapsedSec) => {
    setProgress((p) => recordLevelWin(p, levelIndex, stars, elapsedSec));
  }, []);

  const trySpendBooster = useCallback((key, amount = 1) => {
    let ok = false;
    setProgress((p) => {
      const r = spendBooster(p, key, amount);
      ok = r.ok;
      return r.progress;
    });
    return ok;
  }, []);

  const nextRegenMs = useMemo(() => msUntilNextLife(progress), [progress, regenTick]);

  return {
    progress,
    setProgress,
    refreshLives,
    onLoseLife,
    onLevelWin,
    trySpendBooster,
    lives: progress.lives ?? MAX_LIVES,
    maxLives: MAX_LIVES,
    maxUnlockedLevelIndex: progress.maxUnlockedLevelIndex ?? 0,
    trophies: progress.trophies ?? {},
    boosters: progress.boosters ?? {},
    nextRegenMs,
  };
}
