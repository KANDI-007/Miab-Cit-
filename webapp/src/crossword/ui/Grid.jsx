import React from 'react';
import { isBlackCell } from '../engine/gridParser.js';
import Cell from './Cell.jsx';

export default function Grid({
  solutionGrid,
  userGrid,
  numberGrid,
  selectedCell,
  selectedDirection,
  acrossWords,
  downWords,
  checkedCells,
  revealedCells,
  onSelectCell,
  getWordForCell,
}) {
  const size = solutionGrid.length;
  const rows = solutionGrid[0]?.length || size;

  const isInActiveWord = (r, c) => {
    if (!selectedCell || !getWordForCell) return false;
    const word = getWordForCell(selectedCell.row, selectedCell.col, selectedDirection);
    return word?.some((p) => p.row === r && p.col === c);
  };

  const getCheckStatus = (r, c) => {
    if (!checkedCells) return null;
    return checkedCells[`${r},${c}`] ?? null;
  };

  const isRevealed = (r, c) => {
    return revealedCells?.some((p) => p.row === r && p.col === c);
  };

  return (
    <div
      className="cw-grid"
      style={{
        gridTemplateColumns: `repeat(${rows}, 1fr)`,
        gridTemplateRows: `repeat(${size}, 1fr)`,
      }}
    >
      {solutionGrid.map((row, r) =>
        row.map((cell, c) => {
          const black = isBlackCell(solutionGrid, r, c);
          return (
            <Cell
              key={`${r}-${c}`}
              row={r}
              col={c}
              isBlack={black}
              number={numberGrid[r]?.[c] || 0}
              value={userGrid[r]?.[c] ?? ''}
              isActive={selectedCell?.row === r && selectedCell?.col === c}
              isInWord={isInActiveWord(r, c)}
              checkStatus={getCheckStatus(r, c)}
              isRevealed={isRevealed(r, c)}
              solutionLetter={solutionGrid[r]?.[c] !== '#' ? solutionGrid[r][c] : ''}
              onSelect={onSelectCell}
              justTyped={false}
            />
          );
        })
      )}
    </div>
  );
}
