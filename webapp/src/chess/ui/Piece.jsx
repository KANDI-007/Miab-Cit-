import React from 'react';

const SYMBOLS = {
  w: { K: '\u2654', Q: '\u2655', R: '\u2656', B: '\u2657', N: '\u2658', P: '\u2659' },
  b: { K: '\u265A', Q: '\u265B', R: '\u265C', B: '\u265D', N: '\u265E', P: '\u265F' },
};

export default function Piece({ piece, className }) {
  if (!piece) return null;
  const sym = SYMBOLS[piece.color] && SYMBOLS[piece.color][piece.type] ? SYMBOLS[piece.color][piece.type] : '?';
  return (
    <span className={'chess-piece chess-piece-' + piece.color + (className ? ' ' + className : '')} role="img" aria-label={(piece.color === 'w' ? 'White ' : 'Black ') + piece.type}>
      {sym}
    </span>
  );
}
