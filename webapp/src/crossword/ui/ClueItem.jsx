import React from 'react';

export default function ClueItem({ number, text, isActive, onClick }) {
  return (
    <div
      className={`cw-clue-item ${isActive ? 'cw-clue-item--active' : ''}`}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onClick?.()}
    >
      <span className="cw-clue-item-num">{number}.</span>
      {text}
    </div>
  );
}
