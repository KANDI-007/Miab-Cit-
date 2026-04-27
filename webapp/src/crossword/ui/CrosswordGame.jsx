import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  numberGrid,
  getSolutionGrid,
  isBlackCell,
  getAcrossWordNumber,
  getDownWordNumber,
} from '../engine/gridParser.js';
import { getNextCell, getPrevCell, getWordStart, moveUp, moveDown, moveLeft, moveRight } from '../engine/navigation.js';
import { checkGrid, isGridComplete, countWhiteCells, countFilledCells } from '../engine/validator.js';
import { loadState, saveState, clearState } from '../engine/storage.js';
import Grid from './Grid.jsx';
import CluePanel from './CluePanel.jsx';
import Header from './Header.jsx';
import HomeScreen from './HomeScreen.jsx';
import WinScreen from './WinScreen.jsx';
import MobileKeyboard from './MobileKeyboard.jsx';
import QuitGameModal from '../../components/QuitGameModal.jsx';
import '../styles/crossword.css';

function initUserGrid(size) {
  return Array(size).fill(null).map(() => Array(size).fill(''));
}

function computeScore(timerSeconds, hintsUsed, totalCells) {
  const base = Math.max(0, 1000 - timerSeconds * 2);
  const hintPenalty = hintsUsed * 30;
  return Math.max(0, base - hintPenalty);
}

export default function CrosswordGame() {
  const navigate = useNavigate();
  const [puzzle, setPuzzle] = useState(null);
  const [solutionGrid, setSolutionGrid] = useState([]);
  const [userGrid, setUserGrid] = useState([]);
  const [numberGridData, setNumberGridData] = useState({ numberGrid: [], numberToCell: {}, acrossWords: {}, downWords: {} });
  const [selectedCell, setSelectedCell] = useState(null);
  const [selectedDirection, setSelectedDirection] = useState('across');
  const [selectedWordNumber, setSelectedWordNumber] = useState(null);
  const [checkedCells, setCheckedCells] = useState({});
  const [revealedCells, setRevealedCells] = useState([]);
  const [timer, setTimer] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [startTime, setStartTime] = useState(null);
  const timerRef = useRef(null);
  const justTypedRef = useRef(null);
  const [replayKey, setReplayKey] = useState(0);

  const { numberGrid: numGrid, numberToCell, acrossWords, downWords } = numberGridData;
  const grid = solutionGrid;

  const getWordForCell = useCallback((row, col, dir) => {
    if (!numGrid.length || !acrossWords || !downWords) return null;
    if (dir === 'across') {
      const n = getAcrossWordNumber(numGrid, acrossWords, row, col);
      return n != null ? acrossWords[n] : null;
    }
    const n = getDownWordNumber(numGrid, downWords, row, col);
    return n != null ? downWords[n] : null;
  }, [numGrid, acrossWords, downWords]);

  const selectCell = useCallback((row, col, direction) => {
    if (isBlackCell(grid, row, col)) return;
    setSelectedCell({ row, col });
    const dir = direction ?? selectedDirection;
    setSelectedDirection(dir);
    const acrossNum = getAcrossWordNumber(numGrid, acrossWords, row, col);
    const downNum = getDownWordNumber(numGrid, downWords, row, col);
    setSelectedWordNumber(dir === 'across' ? acrossNum : downNum);
  }, [grid, numGrid, acrossWords, downWords, selectedDirection]);

  const selectClue = useCallback((num, dir) => {
    const pos = numberToCell[num];
    if (pos) selectCell(pos.row, pos.col, dir);
  }, [numberToCell, selectCell]);

  const setLetter = useCallback((row, col, char) => {
    if (!grid.length || isBlackCell(grid, row, col)) return;
    const upper = (char || '').toString().toUpperCase().slice(0, 1);
    if (!upper.match(/[A-ZÀ-ÿ]/)) return;
    setUserGrid((prev) => {
      const next = prev.map((r) => [...r]);
      next[row] = next[row] || [];
      next[row][col] = upper;
      return next;
    });
    justTypedRef.current = { row, col };
    const next = getNextCell(grid, row, col, selectedDirection);
    if (next) setSelectedCell(next);
    else setSelectedCell({ row, col });
  }, [grid, selectedDirection]);

  const clearLetter = useCallback((row, col) => {
    setUserGrid((prev) => {
      const next = prev.map((r) => [...r]);
      next[row] = next[row] || [];
      next[row][col] = '';
      return next;
    });
    const prev = getPrevCell(grid, row, col, selectedDirection);
    if (prev) setSelectedCell(prev);
  }, [grid, selectedDirection]);

  const handleKeyDown = useCallback((e) => {
    if (!puzzle || !selectedCell) return;
    const tag = e.target?.tagName?.toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    const { row, col } = selectedCell;
    if (e.key === 'Backspace') {
      e.preventDefault();
      clearLetter(row, col);
      return;
    }
    if (e.key.length === 1 && e.key.match(/[a-zA-ZÀ-ÿ]/)) {
      e.preventDefault();
      setLetter(row, col, e.key);
      return;
    }
    if (e.key === 'Tab' || e.key === 'Enter') {
      e.preventDefault();
      const next = getNextCell(grid, row, col, selectedDirection);
      if (next) setSelectedCell(next);
      return;
    }
    if (e.key === 'ArrowRight') { e.preventDefault(); const n = moveRight(grid, row, col); if (n) setSelectedCell(n); return; }
    if (e.key === 'ArrowLeft') { e.preventDefault(); const n = moveLeft(grid, row, col); if (n) setSelectedCell(n); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); const n = moveDown(grid, row, col); if (n) setSelectedCell(n); return; }
    if (e.key === 'ArrowUp') { e.preventDefault(); const n = moveUp(grid, row, col); if (n) setSelectedCell(n); return; }
  }, [puzzle, selectedCell, grid, selectedDirection, setLetter, clearLetter]);

  useEffect(() => { window.addEventListener('keydown', handleKeyDown); return () => window.removeEventListener('keydown', handleKeyDown); }, [handleKeyDown]);

  const handleCheck = useCallback(() => {
    const result = checkGrid(solutionGrid, userGrid);
    setCheckedCells(result);
    setTimeout(() => setCheckedCells({}), 2000);
  }, [solutionGrid, userGrid]);

  const handleHint = useCallback(() => {
    if (!selectedCell || isComplete) return;
    const { row, col } = selectedCell;
    if (isBlackCell(grid, row, col)) return;
    const sol = (solutionGrid[row]?.[col] || '').toString().toUpperCase();
    setUserGrid((prev) => {
      const next = prev.map((r) => [...r]);
      next[row] = next[row] || [];
      next[row][col] = sol;
      return next;
    });
    setRevealedCells((prev) => [...prev, { row, col }]);
    setHintsUsed((h) => h + 1);
    setTimer((t) => t + 30);
  }, [selectedCell, grid, solutionGrid, isComplete]);

  const handleRevealWord = useCallback(() => {
    if (!selectedCell) return;
    const word = getWordForCell(selectedCell.row, selectedCell.col, selectedDirection);
    if (!word) return;
    setUserGrid((prev) => {
      const next = prev.map((r) => [...r]);
      word.forEach(({ row, col }) => {
        const sol = (solutionGrid[row]?.[col] || '').toString().toUpperCase();
        next[row] = next[row] || [];
        next[row][col] = sol;
      });
      return next;
    });
    setRevealedCells((prev) => [...prev, ...word]);
  }, [selectedCell, selectedDirection, getWordForCell, solutionGrid]);

  const handleRevealGrid = useCallback(() => {
    if (!window.confirm('Révéler toute la grille ?')) return;
    setUserGrid(solutionGrid.map((row) => row.map((c) => (c === '#' ? '' : (c || '').toString().toUpperCase()))));
    setIsComplete(true);
  }, [solutionGrid]);

  const handleClear = useCallback(() => {
    if (!window.confirm('Effacer toute la grille ?')) return;
    setUserGrid(initUserGrid(puzzle.size));
    setCheckedCells({});
    setRevealedCells([]);
    setSelectedCell(null);
    setSelectedWordNumber(null);
  }, [puzzle?.size]);

  useEffect(() => {
    if (!puzzle) return;
    const sol = getSolutionGrid(puzzle.grid);
    setSolutionGrid(sol);
    const { numberGrid: ng, numberToCell: ntc, acrossWords: aw, downWords: dw } = numberGrid(puzzle.grid);
    setNumberGridData({ numberGrid: ng, numberToCell: ntc, acrossWords: aw, downWords: dw });
    const saved = loadState(puzzle.id);
    if (saved?.userGrid && saved.userGrid.length === puzzle.size) {
      setUserGrid(saved.userGrid);
      setTimer(saved.timer ?? 0);
      setStartTime(saved.startTime ? new Date(saved.startTime) : new Date());
      setHintsUsed(saved.hintsUsed ?? 0);
      setRevealedCells(Array.isArray(saved.revealedCells) ? saved.revealedCells : []);
    } else {
      setUserGrid(initUserGrid(puzzle.size));
      setTimer(0);
      setStartTime(new Date());
      setHintsUsed(0);
      setRevealedCells([]);
    }
    setCheckedCells({});
    setIsComplete(false);
    const first = numberToCell[1];
    if (first) setSelectedCell(first);
    else setSelectedCell(null);
  }, [puzzle?.id, puzzle?.grid, puzzle?.size, replayKey]);

  useEffect(() => {
    if (!puzzle || !startTime) return;
    timerRef.current = setInterval(() => setTimer((t) => t + 1), 1000);
    return () => clearInterval(timerRef.current);
  }, [puzzle?.id, startTime]);

  useEffect(() => {
    if (!puzzle || !grid.length) return;
    if (isGridComplete(solutionGrid, userGrid)) setIsComplete(true);
  }, [puzzle, solutionGrid, userGrid, isComplete]);

  useEffect(() => {
    if (!puzzle || !userGrid.length) return;
    saveState(puzzle.id, { userGrid, timer, startTime, hintsUsed, revealedCells });
  }, [puzzle?.id, userGrid, timer, startTime, hintsUsed, revealedCells]);

  const totalCells = grid.length ? countWhiteCells(solutionGrid) : 0;
  const filledCount = countFilledCells(userGrid);
  const progress = totalCells ? Math.round((filledCount / totalCells) * 100) : 0;
  const score = computeScore(timer, hintsUsed, totalCells);

  const openQuit = (mode) => {
    setQuitMode(mode);
    setQuitOpen(true);
  };

  const copy = QUIT_COPY[quitMode] || QUIT_COPY.playing;

  if (!puzzle) {
    return (
      <div className="cw-app">
        <HomeScreen
          onSelectPuzzle={setPuzzle}
          onBack={() => openQuit('home')}
        />
        <QuitGameModal
          open={quitOpen}
          onCancel={() => setQuitOpen(false)}
          onConfirm={() => navigate(-1)}
          title={copy.title}
          message={copy.message}
          confirmLabel="Quitter"
          cancelLabel="Rester"
        />
      </div>
    );
  }

  if (isComplete) {
    return (
      <div className="cw-app">
        <WinScreen
          timer={timer}
          score={score}
          hintsUsed={hintsUsed}
          onReplay={() => { clearState(); setReplayKey((k) => k + 1); }}
          onOther={() => { clearState(); setPuzzle(null); }}
          onBack={() => openQuit('win')}
        />
        <QuitGameModal
          open={quitOpen}
          onCancel={() => setQuitOpen(false)}
          onConfirm={() => navigate(-1)}
          title={copy.title}
          message={copy.message}
          confirmLabel="Quitter"
          cancelLabel="Rester"
        />
      </div>
    );
  }

  return (
    <div className="cw-app">
      <Header
        title={puzzle.title}
        timer={timer}
        score={score}
        onCheck={handleCheck}
        onHint={handleHint}
        onRevealWord={handleRevealWord}
        onRevealGrid={handleRevealGrid}
        onClear={handleClear}
        isComplete={false}
        onBack={() => openQuit('playing')}
      />
      <main className="cw-main">
        <div className="cw-grid-wrap">
          <p className="cw-progress">Progression : {filledCount} / {totalCells} ({progress} %)</p>
          <Grid
            solutionGrid={solutionGrid}
            userGrid={userGrid}
            numberGrid={numGrid}
            selectedCell={selectedCell}
            selectedDirection={selectedDirection}
            acrossWords={acrossWords}
            downWords={downWords}
            checkedCells={checkedCells}
            revealedCells={revealedCells}
            onSelectCell={(r, c) => selectCell(r, c, selectedCell?.row === r && selectedCell?.col === c ? (selectedDirection === 'across' ? 'down' : 'across') : undefined)}
            getWordForCell={getWordForCell}
          />
        </div>
        <CluePanel
          clues={puzzle.clues}
          selectedWordNumber={selectedWordNumber}
          selectedDirection={selectedDirection}
          onSelectClue={selectClue}
        />
      </main>
      <MobileKeyboard
        onLeft={() => { const n = selectedCell && moveLeft(grid, selectedCell.row, selectedCell.col); if (n) setSelectedCell(n); }}
        onRight={() => { const n = selectedCell && moveRight(grid, selectedCell.row, selectedCell.col); if (n) setSelectedCell(n); }}
        onUp={() => { const n = selectedCell && moveUp(grid, selectedCell.row, selectedCell.col); if (n) setSelectedCell(n); }}
        onDown={() => { const n = selectedCell && moveDown(grid, selectedCell.row, selectedCell.col); if (n) setSelectedCell(n); }}
        onBackspace={() => selectedCell && clearLetter(selectedCell.row, selectedCell.col)}
      />
      <QuitGameModal
        open={quitOpen}
        onCancel={() => setQuitOpen(false)}
        onConfirm={() => navigate(-1)}
        title={copy.title}
        message={copy.message}
        confirmLabel="Quitter"
        cancelLabel="Rester"
      />
    </div>
  );
}
