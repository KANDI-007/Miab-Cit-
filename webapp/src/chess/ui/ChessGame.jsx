import React, { useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import QuitGameModal from '../../components/QuitGameModal.jsx';
import '../styles/chess.css';
import {
  createInitialBoard,
  createInitialFlags,
  getPiece,
  getLegalMoves,
  getLegalMovesForSquare,
  applyMove,
  updateFlagsAfterMove,
  isInCheck,
  isCheckmate,
  isStalemate,
  findKing,
} from '../engine/index.js';
import { moveToAlgebraic } from '../engine/notation.js';
import ChessBoard from './ChessBoard.jsx';
import MoveHistory from './MoveHistory.jsx';
import PromotionModal from './PromotionModal.jsx';

export default function ChessGame() {
  const navigate = useNavigate();
  const [board, setBoard] = useState(createInitialBoard());
  const [turn, setTurn] = useState('w');
  const [flags, setFlags] = useState(createInitialFlags());
  const [selected, setSelected] = useState(null);
  const [legalMoves, setLegalMoves] = useState([]);
  const [lastMove, setLastMove] = useState(null);
  const [history, setHistory] = useState([]);
  const [undoStack, setUndoStack] = useState([]);
  const [pendingPromotion, setPendingPromotion] = useState(null);
  const [flipped, setFlipped] = useState(false);
  const [status, setStatus] = useState('playing');
  const [quitOpen, setQuitOpen] = useState(false);
  const [vsAI, setVsAI] = useState(false);
  const [aiColor, setAiColor] = useState('b'); // L'ordinateur joue par défaut les noirs
  const [aiThinking, setAiThinking] = useState(false);

  const kingInCheck = status === 'check' || status === 'checkmate' ? findKing(board, turn) : null;

  const checkGameOver = useCallback((nextBoard, nextTurn) => {
    if (isCheckmate(nextBoard, nextTurn)) return 'checkmate';
    if (isStalemate(nextBoard, nextTurn)) return 'stalemate';
    if (isInCheck(nextBoard, nextTurn)) return 'check';
    return 'playing';
  }, []);

  const performMove = useCallback((move, promotion = null) => {
    const piece = getPiece(board, move.from.row, move.from.col);
    if (!piece) return;
    const moveWithPromo = promotion && piece.type === 'P' && (move.to.row === 0 || move.to.row === 7)
      ? { ...move, promotion }
      : move;
    const { board: nextBoard } = applyMove(board, moveWithPromo, flags);
    const nextFlags = updateFlagsAfterMove(flags, moveWithPromo, board);
    const nextTurn = turn === 'w' ? 'b' : 'w';
    const algebraic = moveToAlgebraic(moveWithPromo, board);
    setBoard(nextBoard);
    setFlags(nextFlags);
    setTurn(nextTurn);
    setLastMove(moveWithPromo);
    setHistory((h) => [...h, { ...moveWithPromo, algebraic }]);
    setUndoStack((u) => [...u, { board, flags, turn, lastMove }]);
    setSelected(null);
    setLegalMoves([]);
    setPendingPromotion(null);
    setStatus(checkGameOver(nextBoard, nextTurn));
  }, [board, flags, turn, checkGameOver]);

  const handleSquareClick = useCallback((row, col) => {
    if (status === 'checkmate' || status === 'stalemate') return;
    if (pendingPromotion) return;
    // Si c'est le tour de l'IA, on ignore les clics.
    if (vsAI && turn === aiColor) return;

    const piece = getPiece(board, row, col);
    const isLegalTarget = legalMoves.some((m) => m.to.row === row && m.to.col === col);

    if (isLegalTarget && selected) {
      const move = legalMoves.find((m) => m.to.row === row && m.to.col === col);
      // Promotion uniquement si la pièce qui bouge est un pion et que la destination est la dernière rangée.
      const movingPiece = getPiece(board, selected.row, selected.col);
      if (movingPiece && movingPiece.type === 'P' && (move.to.row === 0 || move.to.row === 7)) {
        setPendingPromotion({ move });
      } else performMove(move);
      return;
    }

    if (piece && piece.color === turn) {
      const moves = getLegalMovesForSquare(board, row, col, flags);
      setSelected({ row, col });
      setLegalMoves(moves);
    } else {
      setSelected(null);
      setLegalMoves([]);
    }
  }, [board, turn, flags, selected, legalMoves, pendingPromotion, status, performMove]);

  const handlePromotionChoose = useCallback((pieceType) => {
    if (!pendingPromotion?.move) return;
    performMove(pendingPromotion.move, pieceType);
  }, [pendingPromotion, performMove]);

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setBoard(prev.board);
    setFlags(prev.flags);
    setTurn(prev.turn);
    setLastMove(prev.lastMove);
    setHistory((h) => h.slice(0, -1));
    setUndoStack((u) => u.slice(0, -1));
    setSelected(null);
    setLegalMoves([]);
    setStatus('playing');
  }, [undoStack]);

  useEffect(() => {
    if (!vsAI) return;
    if (status !== 'playing') return;
    if (pendingPromotion) return;
    if (aiThinking) return;
    if (turn !== aiColor) return;

    setAiThinking(true);
    const t = setTimeout(() => {
      const legal = getLegalMoves(board, aiColor, flags);

      if (!legal.length) {
        setStatus(checkGameOver(board, aiColor));
        setAiThinking(false);
        return;
      }

      // Petit "niveau" : privilégier promotion puis captures.
      const promotions = legal.filter((m) => {
        const movingPiece = getPiece(board, m.from.row, m.from.col);
        return movingPiece?.type === 'P' && (m.to.row === 0 || m.to.row === 7);
      });

      const captures = legal.filter((m) => Boolean(m.captured));
      const candidates = promotions.length ? promotions : (captures.length ? captures : legal);
      const move = candidates[Math.floor(Math.random() * candidates.length)];

      const movingPiece = getPiece(board, move.from.row, move.from.col);
      if (movingPiece?.type === 'P' && (move.to.row === 0 || move.to.row === 7)) {
        performMove(move, 'Q');
      } else {
        performMove(move);
      }
      setAiThinking(false);
    }, 650);

    return () => clearTimeout(t);
  }, [
    vsAI,
    status,
    pendingPromotion,
    aiThinking,
    turn,
    aiColor,
    board,
    flags,
    getLegalMoves,
    checkGameOver,
    performMove,
  ]);

  const handleNewGame = useCallback(() => {
    if (status === 'playing' && history.length === 0) return;
    if (history.length > 0 && !window.confirm('Nouvelle partie ? La partie en cours sera perdue.')) return;
    setBoard(createInitialBoard());
    setTurn('w');
    setFlags(createInitialFlags());
    setSelected(null);
    setLegalMoves([]);
    setLastMove(null);
    setHistory([]);
    setUndoStack([]);
    setPendingPromotion(null);
    setStatus('playing');
  }, [history.length, status]);

  return (
    <div className="chess-game">
      <header className="chess-header-bar">
        <button type="button" className="chess-btn-back" onClick={() => setQuitOpen(true)} aria-label="Fermer">
          <i className="bi bi-chevron-left"></i>
        </button>
        <div className="chess-header-center">
          <h1 className="chess-title">Échecs</h1>
          <p className="chess-header-sub">UCAO - UUT</p>
        </div>
        <button type="button" className="chess-btn-flip" onClick={() => setFlipped((f) => !f)} aria-label="Retourner l'échiquier">
          <i className="bi bi-arrow-repeat"></i>
        </button>
      </header>

      <div className="chess-status">
        {status === 'checkmate' && <p className="chess-status-msg">Échec et mat ! {turn === 'w' ? 'Noirs' : 'Blancs'} gagnent.</p>}
        {status === 'stalemate' && <p className="chess-status-msg">Pat. Partie nulle.</p>}
        {status === 'check' && <p className="chess-status-msg">Échec !</p>}
        {status === 'playing' && (
          <p className="chess-status-turn">
            {vsAI && turn === aiColor ? "L'ordinateur joue" : `Aux ${turn === 'w' ? 'blancs' : 'noirs'} de jouer`}
          </p>
        )}
      </div>

      <div className="chess-content">
        <ChessBoard
          board={board}
          flipped={flipped}
          selected={selected}
          legalMoves={legalMoves}
          lastMove={lastMove}
          kingInCheck={kingInCheck}
          onSquareClick={handleSquareClick}
        />
        <aside className="chess-side">
          <div
            style={{
              background: 'var(--card)',
              borderRadius: 'var(--radius)',
              padding: '10px 12px',
              boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Contre l'ordinateur
              </span>
              <input
                type="checkbox"
                checked={vsAI}
                onChange={(e) => {
                  const enabled = e.target.checked;
                  setVsAI(enabled);
                  setAiThinking(false);
                }}
                aria-label="Jouer contre l'ordinateur"
              />
            </div>

            <select
              value={aiColor}
              disabled={!vsAI || aiThinking}
              onChange={(e) => setAiColor(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 10px',
                borderRadius: 'var(--radius)',
                border: '1px solid rgba(255,255,255,0.18)',
                background: 'transparent',
                color: '#fff',
                outline: 'none',
              }}
              aria-label="Choisir le camp de l'ordinateur"
            >
              <option value="w">IA joue les Blancs</option>
              <option value="b">IA joue les Noirs</option>
            </select>
          </div>

          <MoveHistory history={history} />
          <div className="chess-actions">
            <button type="button" className="chess-btn" onClick={handleNewGame} disabled={aiThinking}>
              Nouvelle partie
            </button>
            <button type="button" className="chess-btn" onClick={handleUndo} disabled={undoStack.length === 0 || aiThinking}>
              Annuler le coup
            </button>
          </div>
        </aside>
      </div>

      {pendingPromotion && (
        <PromotionModal color={turn} onChoose={handlePromotionChoose} />
      )}

      <QuitGameModal
        open={quitOpen}
        onCancel={() => setQuitOpen(false)}
        onConfirm={() => navigate('/games')}
        title="Quitter les échecs ?"
        message="La partie en cours sera fermée. Tu pourras relancer une nouvelle partie depuis le menu Jeux."
        confirmLabel="Quitter"
        cancelLabel="Continuer"
      />
    </div>
  );
}
