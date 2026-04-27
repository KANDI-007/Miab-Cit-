import React from 'react';

export default function Pawn({ pawn, color, index, isPlayable, onClick }) {
  const num = pawn?.id?.split('-')[1] ?? index;
  return (
    <button
      type="button"
      className={`ludo-pawn ludo-pawn--${color} ${isPlayable ? 'ludo-pawn--playable' : ''}`}
      onClick={onClick}
      aria-label={`Pion ${Number(num) + 1} ${color}`}
    >
      <span className="ludo-pawn-num">{Number(num) + 1}</span>
    </button>
  );
}
