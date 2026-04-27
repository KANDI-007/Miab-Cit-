import React from 'react';
import Square from './Square.jsx';

export default function ChessBoard({
  board,
  flipped,
  selected,
  legalMoves,
  lastMove,
  kingInCheck,
  onSquareClick,
}) {
  const rows = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const cols = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const kingPos = kingInCheck;

  return (
    <div className="chess-board">
      {rows.map((row) => (
        <div key={row} className="chess-row">
          {cols.map((col) => {
            const piece = board[row][col];
            const isLight = (row + col) % 2 === 0;
            const isSelected = selected && selected.row === row && selected.col === col;
            const isLastFrom = lastMove && lastMove.from.row === row && lastMove.from.col === col;
            const isLastTo = lastMove && lastMove.to.row === row && lastMove.to.col === col;
            const isLegalTarget = legalMoves.some((m) => m.to.row === row && m.to.col === col);
            const isCheck = kingPos && kingPos.row === row && kingPos.col === col;
            return (
              <Square
                key={col}
                row={row}
                col={col}
                flipped={flipped}
                piece={piece}
                isLight={isLight}
                isSelected={isSelected}
                isLastFrom={isLastFrom}
                isLastTo={isLastTo}
                isLegalTarget={isLegalTarget}
                isCheck={isCheck}
                onClick={() => onSquareClick(row, col)}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}
