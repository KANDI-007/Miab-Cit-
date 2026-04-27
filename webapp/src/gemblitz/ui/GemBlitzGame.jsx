import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import QuitGameModal from '../../components/QuitGameModal.jsx';
import {
  GEM_COLORS_HEX,
  LEVELS,
  ROWS,
  COLS,
  SPECIAL,
  cloneGrid,
  swapInGrid,
  getColor,
  getSpecial,
  isSwapLegal,
  resolveOneCascadeStep,
  applySwapSpecialEffects,
  findLineMatchedKeys,
  applyGravity,
  fillEmpty,
  calcPoints,
  hasPossibleMoves,
  findFirstMove,
  createInitialGrid,
  createShuffledGrid,
  isAdjacent,
} from '../engine/gameEngine.js';
import { GEM_ICONS, GB_ICONS } from '../icon-jeux/icons.js';
import { useGemBlitzMusic } from '../hooks/useGemBlitzMusic.js';
import { useGemBlitzProgress } from '../hooks/useGemBlitzProgress.js';
import { levelObjectiveLabel, starsForElapsedTime } from '../engine/levelDefinitions.js';
import { checkLevelWin } from '../engine/levelRules.js';
import { loadProgress } from '../state/gemblitzProgressStorage.js';
import '../styles/gemblitz.css';

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

function initialLevelIndex() {
  const p = loadProgress();
  const max = p.maxUnlockedLevelIndex ?? 0;
  const last = p.lastPlayedLevelIndex ?? 0;
  return Math.max(0, Math.min(last, max, LEVELS.length - 1));
}

function formatRegen(ms) {
  if (ms <= 0) return '0:00';
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function formatTimeSec(sec) {
  const t = Math.max(0, Math.floor(Number(sec) || 0));
  const m = Math.floor(t / 60);
  const s = t % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

const bootLevelIdx = initialLevelIndex();

export default function GemBlitzGame() {
  const navigate = useNavigate();
  const [quitOpen, setQuitOpen] = useState(false);
  const [grid, setGrid] = useState(() => createInitialGrid());
  const [selected, setSelected] = useState(null);
  const [score, setScore] = useState(0);
  const [movesLeft, setMovesLeft] = useState(() => LEVELS[bootLevelIdx].moves);
  const [level, setLevel] = useState(bootLevelIdx);
  const [popping, setPopping] = useState(() => new Set());
  const [animating, setAnimating] = useState(false);
  const [comboShow, setComboShow] = useState(null);
  const [comboKey, setComboKey] = useState(0);
  const [fallTick, setFallTick] = useState(0);
  /** Swap refusé : feedback visuel court sur les 2 cases */
  const [invalidSwap, setInvalidSwap] = useState(null);
  const [hintCells, setHintCells] = useState([]);
  const [result, setResult] = useState(null);
  const [scorePopups, setScorePopups] = useState([]);
  const [timeLeft, setTimeLeft] = useState(() => LEVELS[bootLevelIdx]?.timeSec ?? 0);
  const [musicOn, setMusicOn] = useState(false);
  /** La partie (chrono + swaps) ne démarre qu’après « Commencer » */
  const [gameActive, setGameActive] = useState(false);
  /** Secondes depuis « Commencer » (chrono vitesse / étoiles) */
  const [playElapsedSec, setPlayElapsedSec] = useState(0);
  /** Sur petit écran : tap pour sélectionner, glisser depuis la case pour échanger */
  const [mobileSwapMode, setMobileSwapMode] = useState(false);
  const hintTimeoutRef = useRef(null);
  const touchPanRef = useRef(null);
  const suppressCellClickRef = useRef(false);
  const popupIdRef = useRef(0);
  const levelRef = useRef(0);
  const scoreRef = useRef(0);
  const gridRef = useRef(grid);
  const boardWrapRef = useRef(null);
  const endedRef = useRef(false);
  const timeLeftRef = useRef(timeLeft);
  const musicAudioRef = useRef(null);
  /** Empêche un second swap pendant qu’un trySwap / cascade est en cours */
  const swapLockRef = useRef(false);
  const lifeDeductedRef = useRef(false);
  const levelStartedAtRef = useRef(0);

  const {
    setProgress,
    lives,
    maxLives,
    trophies,
    onLoseLife,
    onLevelWin,
    trySpendBooster,
    boosters,
    nextRegenMs,
  } = useGemBlitzProgress();

  levelRef.current = level;
  scoreRef.current = score;
  gridRef.current = grid;
  timeLeftRef.current = timeLeft;

  const openResult = useCallback(
    (payload) => {
      if (endedRef.current) return;
      endedRef.current = true;
      if (!payload.win && !lifeDeductedRef.current) {
        lifeDeductedRef.current = true;
        onLoseLife();
      }
      if (payload.win) {
        onLevelWin(payload.levelIndex, payload.starCount, payload.elapsedSec);
      }
      setResult(payload);
    },
    [onLoseLife, onLevelWin]
  );

  useGemBlitzMusic(musicOn, musicAudioRef);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 768px)');
    const apply = () => setMobileSwapMode(mq.matches);
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, []);

  useEffect(() => {
    if (mobileSwapMode) setSelected(null);
  }, [mobileSwapMode]);

  useEffect(() => {
    return () => {
      const p = touchPanRef.current;
      if (p) {
        window.removeEventListener('touchmove', p.onMove);
        window.removeEventListener('touchend', p.onEnd);
        window.removeEventListener('touchcancel', p.onEnd);
        touchPanRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    setMovesLeft(LEVELS[level]?.moves ?? 20);
  }, [level]);

  useEffect(() => {
    setProgress((p) => ({ ...p, lastPlayedLevelIndex: level }));
  }, [level, setProgress]);

  const lv = LEVELS[Math.min(level, LEVELS.length - 1)] ?? LEVELS[LEVELS.length - 1];
  const hasTimer = lv.timeSec != null && lv.timeSec > 0;

  useEffect(() => {
    if (result) return;
    setTimeLeft(hasTimer ? lv.timeSec : 0);
  }, [level, result, gameActive, lv.timeSec, hasTimer]);

  useEffect(() => {
    if (result || !gameActive || !hasTimer) return undefined;
    const id = setInterval(() => {
      setTimeLeft((s) => {
        if (s <= 1) {
          queueMicrotask(() => {
            if (endedRef.current) return;
            const L = levelRef.current;
            const def = LEVELS[L] ?? LEVELS[LEVELS.length - 1];
            const sc = scoreRef.current;
            const win = checkLevelWin(def, { score: sc });
            const elapsedSec = levelStartedAtRef.current
              ? Math.floor((Date.now() - levelStartedAtRef.current) / 1000)
              : 0;
            openResult({
              win,
              starCount: win ? starsForElapsedTime(def, elapsedSec) : 0,
              elapsedSec: win ? elapsedSec : undefined,
              score: sc,
              target: def.target,
              levelIndex: L,
              reason: 'timeout',
            });
          });
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [result, openResult, gameActive, hasTimer]);

  useEffect(() => {
    if (!gameActive || result) return undefined;
    const tick = () => {
      const t0 = levelStartedAtRef.current;
      setPlayElapsedSec(t0 ? Math.floor((Date.now() - t0) / 1000) : 0);
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [gameActive, result, level]);

  const showComboText = useCallback((text, sub) => {
    if (!text && !sub) return;
    setComboKey((k) => k + 1);
    setComboShow({ text, sub });
    setTimeout(() => setComboShow(null), 1000);
  }, []);

  const clearHint = useCallback(() => {
    if (hintTimeoutRef.current) clearTimeout(hintTimeoutRef.current);
    hintTimeoutRef.current = null;
    setHintCells([]);
  }, []);

  const spawnParticles = useCallback((r, c, type) => {
    const cell = document.querySelector(`[data-gb-cell="${r}-${c}"]`);
    if (!cell) return;
    const rect = cell.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const color = GEM_COLORS_HEX[type] ?? '#fff';

    for (let i = 0; i < 8; i++) {
      const p = document.createElement('div');
      p.className = 'gb-particle';
      const angle = (i / 8) * 360;
      const dist = 30 + Math.random() * 50;
      const rad = (angle * Math.PI) / 180;
      const tx = Math.cos(rad) * dist;
      const ty = Math.sin(rad) * dist;
      p.style.cssText = `
        left: ${cx - 4}px; top: ${cy - 4}px;
        width: ${4 + Math.random() * 6}px;
        height: ${4 + Math.random() * 6}px;
        background: ${color};
        box-shadow: 0 0 6px ${color};
        --gb-tx: ${tx}px; --gb-ty: ${ty}px;
        animation-duration: ${0.6 + Math.random() * 0.4}s;
        animation-delay: ${Math.random() * 0.1}s;
      `;
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 1200);
    }
  }, []);

  const checkGameOver = useCallback(
    (movesAfterCascade, currentScore) => {
      const L = levelRef.current;
      const def = LEVELS[L] ?? LEVELS[LEVELS.length - 1];
      const win = checkLevelWin(def, { score: currentScore });
      /* Victoire dès objectif atteint ; défaite seulement si plus de coups et pas gagné */
      if (!win && movesAfterCascade > 0) return;
      setTimeout(() => {
        const elapsedSec = levelStartedAtRef.current
          ? Math.floor((Date.now() - levelStartedAtRef.current) / 1000)
          : 0;
        openResult({
          win,
          starCount: win ? starsForElapsedTime(def, elapsedSec) : 0,
          elapsedSec: win ? elapsedSec : undefined,
          score: currentScore,
          target: def.target,
          levelIndex: L,
          reason: 'moves',
        });
      }, 400);
    },
    [openResult]
  );

  /**
   * Boucle resolve production : destroy → gravité → spawn (dans resolveOneCascadeStep),
   * puis re-détection de match jusqu’à stabilisation. Input déjà bloqué via animating.
   */
  const runCascade = useCallback(
    async (startGrid, movesAfterSwap, swapCells = null) => {
      let g = cloneGrid(startGrid);
      if (swapCells && findLineMatchedKeys(g).size === 0) {
        const did = applySwapSpecialEffects(g, swapCells.r1, swapCells.c1, swapCells.r2, swapCells.c2);
        if (did) {
          applyGravity(g);
          fillEmpty(g);
        }
      }
      let comboCount = 0;
      let finalScore = scoreRef.current;
      let safety = 0;
      setAnimating(true);

      try {
        while (true) {
          if (++safety > 120) break;
          const step = resolveOneCascadeStep(g);
          if (step.done) {
            setGrid(g);
            setPopping(new Set());
            if (!hasPossibleMoves(g)) {
              const shuffled = createShuffledGrid();
              setGrid(shuffled);
              showComboText('Mélange !', 'Aucun coup disponible');
            }
            await delay(120);
            checkGameOver(movesAfterSwap, finalScore);
            return;
          }

          comboCount += 1;
          const pts = calcPoints(step.destroyedCount, comboCount, levelRef.current);
          finalScore += pts;

          setScore((prev) => prev + pts);

          const labels = ['', '', 'Double !', 'Triple !!', 'Incroyable !!!', 'LÉGENDAIRE !!!!'];
          const label =
            comboCount > 1
              ? labels[comboCount] || 'ULTIME !!!!!'
              : step.destroyedCount >= 8
                ? 'Explosion !'
                : step.destroyedCount >= 5
                  ? 'Super !'
                  : '';
          if (label) {
            showComboText(label, `+${pts} points`);
          }

          step.destroyed.forEach(({ r, c }, i) => {
            const col = step.destroyedColors[i] ?? 0;
            spawnParticles(r, c, col);
          });

          const mid = step.destroyed[Math.floor(step.destroyed.length / 2)] ?? step.destroyed[0];
          if (mid) {
            const id = ++popupIdRef.current;
            setScorePopups((p) => [...p, { id, r: mid.r, c: mid.c, pts }]);
            setTimeout(() => {
              setScorePopups((p) => p.filter((x) => x.id !== id));
            }, 1000);
          }

          setPopping(new Set(step.destroyed.map((m) => `${m.r},${m.c}`)));
          await delay(380);

          setGrid(cloneGrid(g));
          setPopping(new Set());
          setFallTick((t) => t + 1);
          await delay(500);
        }
      } finally {
        setAnimating(false);
      }
    },
    [checkGameOver, showComboText, spawnParticles]
  );

  const trySwap = useCallback(
    async (r1, c1, r2, c2) => {
      if (swapLockRef.current) return;
      if (!gameActive || movesLeft <= 0) return;
      const def = LEVELS[levelRef.current] ?? LEVELS[LEVELS.length - 1];
      const tlim = def.timeSec != null && def.timeSec > 0;
      if (tlim && timeLeftRef.current <= 0) return;

      swapLockRef.current = true;
      try {
        if (!isSwapLegal(gridRef.current, r1, c1, r2, c2)) {
          /* Spec : simuler le swap puis annuler avec retour visuel (pas de coup consommé) */
          const preview = cloneGrid(gridRef.current);
          swapInGrid(preview, r1, c1, r2, c2);
          setAnimating(true);
          setGrid(preview);
          await delay(220);
          swapInGrid(preview, r1, c1, r2, c2);
          setGrid(cloneGrid(preview));
          setAnimating(false);
          setInvalidSwap({ r1, c1, r2, c2 });
          window.setTimeout(() => setInvalidSwap(null), 360);
          return;
        }
        const test = cloneGrid(gridRef.current);
        swapInGrid(test, r1, c1, r2, c2);
        const nextMoves = movesLeft - 1;
        setMovesLeft(nextMoves);
        setGrid(test);
        setAnimating(true);
        await delay(280);
        await runCascade(test, nextMoves, { r1, c1, r2, c2 });
      } finally {
        swapLockRef.current = false;
      }
    },
    [movesLeft, runCascade, gameActive]
  );

  /** Mobile : glisser directement depuis la case touchée (pas de sélection / pas d’encadrement) */
  const onCellDragTouchStart = useCallback(
    (e, r, c) => {
      const def = LEVELS[levelRef.current] ?? LEVELS[LEVELS.length - 1];
      const tlim = def.timeSec != null && def.timeSec > 0;
      if (!mobileSwapMode || !gameActive || animating || (tlim && timeLeftRef.current <= 0)) return;
      if (e.touches.length !== 1) return;

      if (touchPanRef.current) {
        const p = touchPanRef.current;
        window.removeEventListener('touchmove', p.onMove);
        window.removeEventListener('touchend', p.onEnd);
        window.removeEventListener('touchcancel', p.onEnd);
        touchPanRef.current = null;
      }

      const DRAG_INTENT = 12;
      const DRAG_THRESH = 28;

      const t0 = e.touches[0];
      const id = t0.identifier;
      const x0 = t0.clientX;
      const y0 = t0.clientY;
      let intent = false;

      const onMove = (ev) => {
        const t = [...ev.touches].find((x) => x.identifier === id);
        if (!t) return;
        const dx = t.clientX - x0;
        const dy = t.clientY - y0;
        if (Math.abs(dx) > DRAG_INTENT || Math.abs(dy) > DRAG_INTENT) {
          intent = true;
          ev.preventDefault();
        }
      };

      const onEnd = (ev) => {
        const t = [...ev.changedTouches].find((x) => x.identifier === id);
        const p = touchPanRef.current;
        if (p) {
          window.removeEventListener('touchmove', p.onMove);
          window.removeEventListener('touchend', p.onEnd);
          window.removeEventListener('touchcancel', p.onEnd);
          touchPanRef.current = null;
        }
        if (!t) return;
        const dx = t.clientX - x0;
        const dy = t.clientY - y0;
        if (!intent || (Math.abs(dx) < DRAG_THRESH && Math.abs(dy) < DRAG_THRESH)) return;

        let nr = r;
        let nc = c;
        if (Math.abs(dx) >= Math.abs(dy)) {
          nc = c + (dx > 0 ? 1 : -1);
        } else {
          nr = r + (dy > 0 ? 1 : -1);
        }
        if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) return;

        suppressCellClickRef.current = true;
        window.setTimeout(() => {
          suppressCellClickRef.current = false;
        }, 400);
        clearHint();
        trySwap(r, c, nr, nc);
      };

      touchPanRef.current = { onMove, onEnd };
      window.addEventListener('touchmove', onMove, { passive: false });
      window.addEventListener('touchend', onEnd);
      window.addEventListener('touchcancel', onEnd);
    },
    [mobileSwapMode, gameActive, animating, trySwap, clearHint]
  );

  const onCellClick = useCallback(
    (r, c) => {
      if (suppressCellClickRef.current) return;
      const def = LEVELS[levelRef.current] ?? LEVELS[LEVELS.length - 1];
      const tlim = def.timeSec != null && def.timeSec > 0;
      if (!gameActive || animating || (tlim && timeLeftRef.current <= 0)) return;
      clearHint();

      /* Mobile : échanges au doigt uniquement (touchstart + drag), pas de clic sélection */
      if (mobileSwapMode) {
        return;
      }

      if (selected === null) {
        setSelected({ r, c });
        return;
      }

      const prev = selected;
      setSelected(null);

      if (prev.r === r && prev.c === c) return;

      if (!isAdjacent(prev, { r, c })) {
        setSelected({ r, c });
        return;
      }

      trySwap(prev.r, prev.c, r, c);
    },
    [animating, clearHint, selected, trySwap, gameActive, mobileSwapMode]
  );

  const startPlay = useCallback(() => {
    if (lives <= 0) return;
    levelStartedAtRef.current = Date.now();
    setPlayElapsedSec(0);
    setGameActive(true);
    /* Premier geste : débloque l’audio ; la musique se lance (icône en haut à droite pour couper). */
    setMusicOn(true);
  }, [lives]);

  const restartCurrentLevel = useCallback(() => {
    endedRef.current = false;
    lifeDeductedRef.current = false;
    setResult(null);
    setGameActive(false);
    const L = level;
    const def = LEVELS[Math.min(L, LEVELS.length - 1)] ?? LEVELS[LEVELS.length - 1];
    setMovesLeft(def.moves);
    setTimeLeft(def.timeSec != null && def.timeSec > 0 ? def.timeSec : 0);
    setScore(0);
    setSelected(null);
    setPopping(new Set());
    setGrid(createInitialGrid());
    setFallTick((t) => t + 1);
    clearHint();
    levelStartedAtRef.current = 0;
    setPlayElapsedSec(0);
  }, [level, clearHint]);

  const goNextLevel = useCallback(() => {
    endedRef.current = false;
    lifeDeductedRef.current = false;
    setResult(null);
    setGameActive(false);
    if (level >= LEVELS.length - 1) {
      restartCurrentLevel();
      return;
    }
    const next = level + 1;
    setLevel(next);
    const def = LEVELS[next] ?? LEVELS[LEVELS.length - 1];
    setMovesLeft(def.moves);
    setTimeLeft(def.timeSec != null && def.timeSec > 0 ? def.timeSec : 0);
    setScore(0);
    setSelected(null);
    setPopping(new Set());
    setGrid(createInitialGrid());
    setFallTick((t) => t + 1);
    clearHint();
    levelStartedAtRef.current = 0;
    setPlayElapsedSec(0);
  }, [level, restartCurrentLevel, clearHint]);

  const useShuffleBooster = useCallback(() => {
    if (!gameActive || animating || swapLockRef.current) return;
    if (!trySpendBooster('shuffle', 1)) {
      showComboText('Plus de mélange', 'Gagne des boosters ou attends');
      return;
    }
    setGrid(createShuffledGrid());
    setFallTick((t) => t + 1);
    showComboText('Mélange !', 'Booster utilisé');
  }, [gameActive, animating, trySpendBooster, showComboText]);

  const showHint = useCallback(() => {
    if (!gameActive) return;
    clearHint();
    const move = findFirstMove(gridRef.current);
    if (!move) {
      setGrid(createShuffledGrid());
      showComboText('Mélange !', 'Aucun coup disponible');
      return;
    }
    const { r1, c1, r2, c2 } = move;
    setHintCells([
      [r1, c1],
      [r2, c2],
    ]);
    hintTimeoutRef.current = setTimeout(() => clearHint(), 2000);
  }, [clearHint, showComboText, gameActive]);

  useEffect(() => {
    return () => {
      if (hintTimeoutRef.current) clearTimeout(hintTimeoutRef.current);
    };
  }, []);

  const pct = Math.min(100, (score / lv.target) * 100);
  const starsHud = gameActive && !result ? starsForElapsedTime(lv, playElapsedSec) : 0;

  const isHint = (r, c) =>
    hintCells.some(([hr, hc]) => hr === r && hc === c);

  const resultIsLastLevel = result ? result.levelIndex >= LEVELS.length - 1 : false;

  return (
    <div className="gemblitz-theme gemblitz-theme--candy">
      <audio ref={musicAudioRef} preload="auto" playsInline />
      <div className="gb-bg-scene" aria-hidden />
      <div className="gemblitz-header-bar">
        <button type="button" className="gemblitz-back" onClick={() => setQuitOpen(true)} aria-label="Retour">
          <i className="bi bi-chevron-left" />
        </button>
        <header className="gemblitz-header">
          <h1 className="gb-title">✦ GEM BLITZ ✦</h1>
          <p className="gb-tagline">Match 3 · Puzzle</p>
        </header>
        <button
          type="button"
          className={`gb-music-toggle${musicOn ? ' on' : ''}`}
          onClick={() => setMusicOn((m) => !m)}
          aria-label={musicOn ? 'Couper la musique' : 'Activer la musique'}
        >
          <i className={`bi ${musicOn ? 'bi-volume-up-fill' : 'bi-volume-mute-fill'}`} />
        </button>
      </div>

      <div className="gb-hud-candy gb-hud-candy--banner">
        <div className="gb-hud-banner-left">
          <div className="gb-hud-banner-meta">
            <span>Niv. {level + 1}</span>
            <span className="gb-hud-banner-sep" aria-hidden>
              {' '}
              /{' '}
            </span>
            <img src={GB_ICONS.heart} alt="" className="gb-hud-banner-heart-ic" />
            <span>
              {lives}/{maxLives}
            </span>
          </div>
          <div className="gb-hud-banner-moves-row">
            <span className="gb-hud-banner-moves-big">{movesLeft}</span>
            <span className="gb-hud-banner-moves-lbl">coups</span>
          </div>
          <div
            className={`gb-hud-banner-timer${hasTimer && timeLeft <= 12 ? ' gb-hud-banner-timer--urgent' : ''}`}
            title={
              hasTimer
                ? 'Temps restant avant défaite'
                : 'Chrono personnel (étoiles = vitesse pour atteindre le score)'
            }
          >
            <span aria-hidden>⏱</span>{' '}
            {hasTimer
              ? formatTimeSec(timeLeft)
              : gameActive
                ? formatTimeSec(playElapsedSec)
                : '—'}
          </div>
        </div>
        <div className="gb-hud-banner-center">
          <div
            className="gb-hud-stars-row gb-hud-stars-row--banner"
            title="Étoiles selon ta vitesse (chrono depuis Commencer)"
            aria-label={`Étoiles temps : ${starsHud} sur 3`}
          >
            {[0, 1, 2].map((i) => (
              <img
                key={i}
                src={i < starsHud ? GB_ICONS.star : GB_ICONS.starEmpty}
                alt=""
                className="gb-hud-star-ic gb-hud-star-ic--sm"
              />
            ))}
          </div>
          <div className="gb-hud-bar-track gb-hud-bar-track--banner">
            <div className="gb-hud-bar-fill" style={{ width: `${pct}%` }} />
          </div>
          <div className="gb-hud-goals-strip">
            <img src={GEM_ICONS[0]} alt="" className="gb-hud-goal-chip-ic" />
            <span>
              {Math.min(score, lv.target).toLocaleString('fr-FR')} / {lv.target.toLocaleString('fr-FR')}
            </span>
          </div>
          <p className="gb-hud-objective-line">{levelObjectiveLabel(lv)}</p>
        </div>
        <div className="gb-hud-banner-right">
          <div className="gb-hud-avatar" title="Joueur" aria-hidden>
            🧊
          </div>
          <button type="button" className="gb-hud-settings" aria-label="Options (démo)" tabIndex={-1}>
            <img src={GB_ICONS.settings} alt="" />
          </button>
        </div>
      </div>

      <div className="gb-game-layout">
        <div className="gb-board-wrapper gb-board-wrapper--candy" ref={boardWrapRef}>
          {!gameActive && !result && (
            <div className="gb-start-overlay">
              <div className="gb-start-card">
                <p className="gb-start-title">Prêt ?</p>
                <p className="gb-start-sub">
                  {hasTimer
                    ? 'Le chrono limite démarre après le bouton. '
                    : 'Pas de limite de temps pour perdre : un chrono compte ta vitesse. '}
                  Les <strong>étoiles</strong> dépendent du <strong>temps</strong> pour atteindre le score (voir les seuils sous l’objectif). Sur mobile : glisse depuis une gemme vers un voisin pour échanger.
                </p>
                {lives <= 0 ? (
                  <>
                    <p className="gb-start-sub gb-start-sub--warn">
                      Plus de vies ! Prochaine vie dans <strong>{formatRegen(nextRegenMs)}</strong>.
                    </p>
                    <button type="button" className="gb-start-btn" disabled>
                      Aucune vie
                    </button>
                  </>
                ) : (
                  <button type="button" className="gb-start-btn" onClick={startPlay}>
                    Commencer la partie
                  </button>
                )}
              </div>
            </div>
          )}
          <div className="gb-board" key={fallTick}>
            {grid.flatMap((row, r) =>
              row.map((cell, c) => {
                const key = `${r}-${c}-${fallTick}`;
                const pop = popping.has(`${r},${c}`);
                const sel = !mobileSwapMode && selected?.r === r && selected?.c === c;
                const hint = isHint(r, c);
                const colorIdx = getColor(cell);
                const sp = getSpecial(cell);
                const isInv =
                  invalidSwap &&
                  ((invalidSwap.r1 === r && invalidSwap.c1 === c) ||
                    (invalidSwap.r2 === r && invalidSwap.c2 === c));
                return (
                  <div
                    key={key}
                    className={`gb-cell${mobileSwapMode ? ' gb-cell--touch-swap' : ''}${isInv ? ' gb-cell--swap-invalid' : ''}`}
                    data-gb-cell={`${r}-${c}`}
                    onClick={() => onCellClick(r, c)}
                    onTouchStart={(e) => {
                      if (mobileSwapMode) onCellDragTouchStart(e, r, c);
                    }}
                    role="button"
                    tabIndex={gameActive ? 0 : -1}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') onCellClick(r, c);
                    }}
                  >
                    {cell !== null && cell !== undefined && colorIdx != null && (
                      <div
                        className={[
                          'gb-gem',
                          'gb-gem--sprite',
                          `gb-gem-${colorIdx}`,
                          sp === SPECIAL.STRIPE_H ? 'gb-gem--stripe gb-gem--stripe-h' : '',
                          sp === SPECIAL.STRIPE_V ? 'gb-gem--stripe gb-gem--stripe-v' : '',
                          sp === SPECIAL.WRAPPED ? 'gb-gem--wrapped' : '',
                          sp === SPECIAL.BOMB ? 'gb-gem--bomb' : '',
                          pop ? 'popping' : '',
                          sel ? 'selected' : '',
                          hint ? 'hint' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      >
                        <img src={GEM_ICONS[colorIdx]} alt="" className="gb-gem-img" draggable={false} />
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {scorePopups.map((p) => {
            const root = boardWrapRef.current;
            const cellPx = root
              ? parseFloat(getComputedStyle(root).getPropertyValue('--gb-cell')) || 62
              : 62;
            const gap = 5;
            return (
              <div
                key={p.id}
                className="gb-score-popup"
                style={{
                  left: `${p.c * (cellPx + gap) + 10}px`,
                  top: `${p.r * (cellPx + gap) - 10}px`,
                }}
              >
                +{p.pts}
              </div>
            );
          })}
        </div>

        <aside className="gb-side-panel gb-side-panel--minimal">
          <div className="gb-panel-box">
            <div className="gb-panel-title gb-panel-title--ic">
              <img src={GB_ICONS.hint} alt="" className="gb-panel-title-ic" />
              Coups restants
            </div>
            <div className="gb-moves-pips">
              {Array.from({ length: lv.moves }, (_, i) => (
                <div key={i} className={`gb-move-pip${i >= movesLeft ? ' used' : ''}`} />
              ))}
            </div>
          </div>

          <div className="gb-panel-box gb-panel-box--actions">
            <button type="button" className="gb-btn gb-btn-primary gb-btn--ic" onClick={restartCurrentLevel}>
              <img src={GB_ICONS.refresh} alt="" className="gb-btn-ic" />
              Recommencer le niveau
            </button>
            <button type="button" className="gb-btn gb-btn-secondary gb-btn--ic" onClick={showHint}>
              <img src={GB_ICONS.hint} alt="" className="gb-btn-ic" />
              Indice
            </button>
          </div>
        </aside>
      </div>

      <div className="gb-booster-bar" role="toolbar" aria-label="Boosters">
        <button
          type="button"
          className="gb-booster-slot gb-booster-slot--btn"
          onClick={useShuffleBooster}
          disabled={!gameActive || animating || (boosters.shuffle ?? 0) <= 0}
          title="Mélanger la grille (consomme 1 booster)"
          aria-label={`Mélanger la grille, ${boosters.shuffle ?? 0} restants`}
        >
          <img src={GB_ICONS.booster1} alt="" />
          <span className="gb-booster-count">{boosters.shuffle ?? 0}</span>
        </button>
        <div className="gb-booster-slot locked" title="Bientôt disponible">
          <img src={GB_ICONS.booster2} alt="" />
          <img src={GB_ICONS.lock} alt="" className="gb-booster-lock" />
        </div>
        <div className="gb-booster-slot locked" title="Bientôt disponible">
          <img src={GB_ICONS.booster3} alt="" />
          <img src={GB_ICONS.lock} alt="" className="gb-booster-lock" />
        </div>
        <div className="gb-booster-slot locked" title="Bientôt disponible">
          <img src={GB_ICONS.booster4} alt="" />
          <img src={GB_ICONS.lock} alt="" className="gb-booster-lock" />
        </div>
        <div className="gb-booster-slot locked" title="Bientôt disponible">
          <img src={GB_ICONS.gold} alt="" />
          <img src={GB_ICONS.lock} alt="" className="gb-booster-lock" />
        </div>
      </div>

      <div key={comboKey} className={`gb-combo-display${comboShow ? ' show' : ''}`}>
        {comboShow && (
          <>
            <div className="gb-combo-text">{comboShow.text}</div>
            <div className="gb-combo-sub">{comboShow.sub}</div>
          </>
        )}
      </div>

      <div className={`gb-overlay gb-overlay--candy${result ? ' show' : ''}`}>
        {result && (
          <div className="gb-result-modal">
            <div className="gb-result-string" aria-hidden />
            <button
              type="button"
              className="gb-result-close"
              onClick={() => (result.win ? goNextLevel() : restartCurrentLevel())}
              aria-label="Fermer"
            >
              <img src={GB_ICONS.close} alt="" />
            </button>
            <div className="gb-result-cloud">
              <span className="gb-result-cloud-text">Niveau {result.levelIndex + 1}</span>
            </div>
            <div className={`gb-result-frame${result.win ? ' gb-result-frame--win' : ''}`}>
              <div className="gb-result-hero">
                {result.win ? (
                  <div className="gb-result-stars-row">
                    {[0, 1, 2].map((i) => (
                      <img
                        key={i}
                        src={i < result.starCount ? GB_ICONS.star : GB_ICONS.starEmpty}
                        alt=""
                        className="gb-result-star-big"
                      />
                    ))}
                  </div>
                ) : (
                  <img src={GB_ICONS.brokenHeart} alt="" className="gb-result-broken" />
                )}
              </div>
              <div className="gb-result-msg">
                {result.win
                  ? resultIsLastLevel
                    ? 'Niveau final terminé ! Tu peux rejouer pour viser 3 étoiles.'
                    : 'Objectif atteint ! Continue comme ça !'
                  : result.reason === 'timeout'
                    ? "⏱ Temps écoulé ! Tu n'as pas atteint l'objectif à temps."
                    : "Tu n'as plus de coups et l'objectif n'est pas atteint."}
              </div>
              {result.win && (
                <p className="gb-result-trophy">
                  Trophée niveau {result.levelIndex + 1} : {result.starCount} étoile
                  {result.starCount > 1 ? 's' : ''} (vitesse)
                </p>
              )}
              {result.win && result.elapsedSec != null && (
                <p className="gb-result-time">
                  Temps : <strong>{formatTimeSec(result.elapsedSec)}</strong>
                  {trophies[result.levelIndex + 1]?.bestTimeSec != null && (
                    <>
                      {' '}
                      · Record perso :{' '}
                      <strong>{formatTimeSec(trophies[result.levelIndex + 1].bestTimeSec)}</strong>
                    </>
                  )}
                </p>
              )}
              <div className="gb-result-score-box">
                Score :{' '}
                <strong>{result.score.toLocaleString('fr-FR')}</strong>
              </div>
              {!result.win && (
                <p className="gb-result-hint">
                  Objectif : {result.target.toLocaleString('fr-FR')} pts
                </p>
              )}
              {!result.win && lives <= 0 && (
                <p className="gb-result-hint gb-result-hint--regen">
                  Plus de vies. Prochaine dans <strong>{formatRegen(nextRegenMs)}</strong>.
                </p>
              )}
              <button
                type="button"
                className="gb-result-retry"
                onClick={() => (result.win ? goNextLevel() : restartCurrentLevel())}
              >
                {result.win ? (resultIsLastLevel ? 'Rejouer ce niveau' : 'Niveau suivant') : 'Réessayer'}
              </button>
            </div>
          </div>
        )}
      </div>

      <QuitGameModal
        open={quitOpen}
        onCancel={() => setQuitOpen(false)}
        onConfirm={() => navigate(-1)}
        title="Quitter Gem Blitz ?"
        message="Tu quitteras le niveau en cours. La progression locale est conservée ; tu peux reprendre depuis le menu Jeux."
        confirmLabel="Quitter"
        cancelLabel="Continuer à jouer"
      />
    </div>
  );
}
