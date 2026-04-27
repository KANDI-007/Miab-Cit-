import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import QuitGameModal from '../../components/QuitGameModal.jsx';
import { createInitialState, getLegalMoves, applyMove, getWinner } from '../engine/gameLogic.js';
import { roll } from '../engine/dice.js';
import { chooseMove } from '../engine/ai.js';
import { COLORS } from '../engine/board.js';
import Board from './Board.jsx';
import Dice from './Dice.jsx';
import PlayerPanel from './PlayerPanel.jsx';
import EventLog from './EventLog.jsx';
import '../styles/ludo.css';

const NUM_PLAYER_OPTIONS = [2, 3, 4];

export default function LudoGame() {
  const navigate = useNavigate();
  const [quitOpen, setQuitOpen] = useState(false);
  const [setup, setSetup] = useState(true);
  const [numPlayers, setNumPlayers] = useState(4);
  const [vsAI, setVsAI] = useState(false);
  const [state, setState] = useState(null);
  const [diceRolling, setDiceRolling] = useState(false);
  const [paused, setPaused] = useState(false);

  const startGame = useCallback((n, againstAI = false) => {
    const colors = COLORS.slice(0, n);
    const options = againstAI && n === 2 ? { aiPlayerIndex: 1 } : {};
    setState(createInitialState(n, colors, options));
    setNumPlayers(n);
    setVsAI(againstAI);
    setSetup(false);
  }, []);

  const legalMoves = state && state.diceRolled ? getLegalMoves(state) : [];
  const currentPlayer = state?.players?.[state.currentPlayerIndex];
  const isCurrentAI = currentPlayer?.isAI === true;
  const winner = state?.winner ?? getWinner(state?.players ?? []);

  const canRoll =
    state &&
    state.gameStatus !== 'finished' &&
    !state.diceRolled &&
    !diceRolling &&
    !isCurrentAI &&
    !paused;

  const statusText = useMemo(() => {
    if (!state || state.gameStatus === 'finished') return '';
    if (paused) return 'Pause';
    if (isCurrentAI) return `Tour de ${currentPlayer?.name || 'IA'}…`;
    if (!state.diceRolled) return 'Lancez le dé !';
    if (legalMoves.length === 0) return 'Aucun mouvement possible';
    if (legalMoves.length === 1) return `${currentPlayer?.name || 'Joueur'} : choisissez un pion`;
    return `${currentPlayer?.name || 'Joueur'} : choisissez un pion`;
  }, [state, paused, isCurrentAI, currentPlayer, legalMoves.length]);

  const rollDice = useCallback(() => {
    if (!canRoll) return;
    setDiceRolling(true);
    const value = roll();
    setTimeout(() => {
      setState((s) => ({ ...s, diceValue: value, diceRolled: true }));
      setDiceRolling(false);
    }, 480);
  }, [canRoll]);

  const playMove = useCallback(
    (move) => {
      if (!state || !move || !legalMoves.find((m) => m.pawnId === move.pawnId)) return;
      const next = applyMove(state, move);
      setState(next);
    },
    [state, legalMoves]
  );

  const handlePawnClick = useCallback(
    (pawn) => {
      const move = legalMoves.find((m) => m.pawnId === pawn.id);
      if (move) playMove(move);
    },
    [legalMoves, playMove]
  );

  const passTurn = useCallback(() => {
    if (!state || !state.diceRolled || legalMoves.length > 0) return;
    setState((s) => ({
      ...s,
      currentPlayerIndex: (s.currentPlayerIndex + 1) % s.players.length,
      diceValue: null,
      diceRolled: false,
      eventLog: [
        ...(s.eventLog || []),
        `${s.players[s.currentPlayerIndex]?.name ?? s.players[s.currentPlayerIndex]?.color} passe son tour.`,
      ],
    }));
  }, [state, legalMoves.length]);

  useEffect(() => {
    if (!state || state.gameStatus === 'finished' || !isCurrentAI || state.diceRolled || paused) return;
    const t = setTimeout(() => {
      setDiceRolling(true);
      const value = roll();
      setTimeout(() => {
        setState((s) => ({ ...s, diceValue: value, diceRolled: true }));
        setDiceRolling(false);
      }, 450);
    }, 600);
    return () => clearTimeout(t);
  }, [state?.currentPlayerIndex, state?.diceRolled, state?.gameStatus, isCurrentAI, paused]);

  useEffect(() => {
    if (!state || state.gameStatus === 'finished' || !isCurrentAI || !state.diceRolled || paused) return;
    const moves = getLegalMoves(state);
    if (moves.length === 0) {
      setState((s) => ({
        ...s,
        currentPlayerIndex: (s.currentPlayerIndex + 1) % s.players.length,
        diceValue: null,
        diceRolled: false,
        eventLog: [...(s.eventLog || []), `${currentPlayer?.name || currentPlayer?.color} passe son tour.`],
      }));
      return;
    }
    const move = chooseMove(state);
    if (move) setTimeout(() => playMove(move), 600);
  }, [state, isCurrentAI, playMove, currentPlayer, paused]);

  const handleNewGame = useCallback(() => {
    if (window.confirm('Nouvelle partie ?')) startGame(numPlayers, vsAI);
  }, [numPlayers, vsAI, startGame]);

  if (setup) {
    return (
      <div className="ludo-setup ludo-theme">
        <header className="ludo-setup-header">
        <button type="button" className="ludo-back" onClick={() => setQuitOpen(true)} aria-label="Retour">
            <i className="bi bi-chevron-left" />
          </button>
        <h1 className="ludo-setup-title">Ludo</h1>
        </header>
        <p className="ludo-page-title" style={{ margin: '0.5rem 0' }}>
          ✦ LUDO ✦
        </p>
        <p className="ludo-page-subtitle">Jeu de plateau classique</p>
        <p className="ludo-setup-sub">Nombre de joueurs</p>
        <div className="ludo-setup-options">
          {NUM_PLAYER_OPTIONS.map((n) => (
            <button key={n} type="button" className="ludo-setup-btn" onClick={() => startGame(n)}>
              {n} joueurs
            </button>
          ))}
        </div>
        <p className="ludo-setup-sub ludo-setup-sub--second">Ou</p>
        <button type="button" className="ludo-setup-btn ludo-setup-btn-ai" onClick={() => startGame(2, true)}>
          <i className="bi bi-cpu" /> Jouer contre l&apos;IA
        </button>

        <QuitGameModal
          open={quitOpen}
          onCancel={() => setQuitOpen(false)}
          onConfirm={() => navigate(-1)}
          title="Quitter le Ludo ?"
          message="Tu quitteras l’écran de configuration."
          confirmLabel="Quitter"
          cancelLabel="Rester"
        />
      </div>
    );
  }

  return (
    <div className="ludo-game ludo-theme">
      <header className="ludo-header">
        <button type="button" className="ludo-back" onClick={() => setQuitOpen(true)} aria-label="Retour">
          <i className="bi bi-chevron-left" />
        </button>
        <span className="ludo-header-spacer" aria-hidden />
        <div className="ludo-header-actions">
          <button type="button" className="ludo-btn" onClick={() => setPaused((p) => !p)}>
            {paused ? 'Reprendre' : 'Pause'}
          </button>
          <button type="button" className="ludo-btn" onClick={handleNewGame}>
            Nouvelle partie
          </button>
        </div>
      </header>

      <h2 className="ludo-page-title">✦ LUDO ✦</h2>
      <p className="ludo-page-subtitle">Jeu de plateau classique</p>

      {state?.gameStatus === 'finished' && winner != null && (
        <div className="ludo-overlay ludo-victory">
          <div className="ludo-victory-card">
            <span className="ludo-victory-icon">🏆</span>
            <h2>Victoire !</h2>
            <p>{state.players.find((p) => p.id === winner)?.name ?? winner} a gagné.</p>
            <button type="button" className="ludo-btn ludo-btn-primary" onClick={handleNewGame}>
              Rejouer
            </button>
          </div>
        </div>
      )}

      {paused && (
        <div className="ludo-overlay ludo-pause">
          <div className="ludo-pause-card">
            <h2>Pause</h2>
            <button type="button" className="ludo-btn ludo-btn-primary" onClick={() => setPaused(false)}>
              Reprendre
            </button>
          </div>
        </div>
      )}

      <div className="ludo-game-wrapper">
        <div className="ludo-board-container">
          <Board state={state} legalMoves={legalMoves} onPawnClick={handlePawnClick} />
        </div>

        <div className="ludo-side-panel">
          <div className="ludo-panel-box">
            <div className="ludo-panel-title">🎲 Dé</div>
            <div className="ludo-dice-wrap">
              <Dice value={state?.diceValue} rolling={diceRolling} />
              <p className="ludo-status">{statusText}</p>
              <button
                type="button"
                className="ludo-roll-btn"
                onClick={rollDice}
                disabled={!canRoll}
              >
                Lancer
              </button>
              {state?.diceRolled && legalMoves.length === 0 && !isCurrentAI && state?.gameStatus !== 'finished' && (
                <>
                  <p className="ludo-roll-hint">Aucun coup possible</p>
                  <button type="button" className="ludo-btn ludo-btn-pass" onClick={passTurn}>
                    Passer le tour
                  </button>
                </>
              )}
            </div>
          </div>

          <PlayerPanel players={state?.players} currentPlayerIndex={state?.currentPlayerIndex} winnerId={state?.winner} />
          <EventLog events={state?.eventLog} />
        </div>
      </div>

      <QuitGameModal
        open={quitOpen}
        onCancel={() => setQuitOpen(false)}
        onConfirm={() => navigate(-1)}
        title="Quitter le Ludo ?"
        message="La partie en cours sera quittée. Es-tu sûr ?"
        confirmLabel="Quitter"
        cancelLabel="Rester"
      />
    </div>
  );
}
