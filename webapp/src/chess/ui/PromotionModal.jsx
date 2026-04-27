import React from 'react';
import Piece from './Piece.jsx';

const OPTIONS = [
  { type: 'Q', color: 'w' },
  { type: 'R', color: 'w' },
  { type: 'B', color: 'w' },
  { type: 'N', color: 'w' },
];

export default function PromotionModal({ color, onChoose }) {
  const pieces = OPTIONS.map((p) => ({ ...p, color }));
  return (
    <div className="chess-promo-overlay" role="dialog" aria-label="Choisir une pièce">
      <div className="chess-promo-modal">
        <p className="chess-promo-title">Promotion du pion</p>
        <div className="chess-promo-options">
          {pieces.map((piece) => (
            <button
              key={piece.type}
              type="button"
              className="chess-promo-btn"
              onClick={() => onChoose(piece.type)}
            >
              <Piece piece={piece} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
