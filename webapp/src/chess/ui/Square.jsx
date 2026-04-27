import React from 'react';
import Piece from './Piece.jsx';

export default function Square({
  row,
  col,
  flipped,
  piece,
  isLight,
  isSelected,
  isLastFrom,
  isLastTo,
  isLegalTarget,
  isCheck,
  onClick,
}) {
  const file = 'abcdefgh'[col];
  const rank = '87654321'[row];
  const label = `${file}${rank}`;
  const isLeftCol = flipped ? col === 7 : col === 0;
  const isBottomRow = flipped ? row === 0 : row === 7;

  const classes = [
    'chess-square',
    isLight ? 'chess-square-light' : 'chess-square-dark',
    isSelected && 'chess-square-selected',
    isLastFrom && 'chess-square-last',
    isLastTo && 'chess-square-last',
    isLegalTarget && 'chess-square-legal',
    isCheck && 'chess-square-check',
  ].filter(Boolean).join(' ');

  return (
    <button
      type="button"
      className={classes}
      onClick={onClick}
      aria-label={piece ? `${label} ${piece.color} ${piece.type}` : label}
      data-square={label}
    >
      {(isLeftCol || isBottomRow) && (
        <span className="chess-square-coord">
          {isLeftCol ? rank : ''}
          {isBottomRow ? file : ''}
        </span>
      )}
      {piece && <Piece piece={piece} />}
      {isLegalTarget && !piece && <span className="chess-dot" />}
      {isLegalTarget && piece && <span className="chess-dot chess-dot-capture" />}
    </button>
  );
}
