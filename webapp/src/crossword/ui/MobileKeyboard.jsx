import React from 'react';

export default function MobileKeyboard({ onLeft, onRight, onUp, onDown, onBackspace }) {
  return (
    <div className="cw-mobile-actions">
      <button type="button" className="cw-nav-btn" onClick={onUp} aria-label="Haut">↑</button>
      <button type="button" className="cw-nav-btn" onClick={onLeft} aria-label="Gauche">←</button>
      <button type="button" className="cw-nav-btn" onClick={onBackspace} aria-label="Effacer">⌫</button>
      <button type="button" className="cw-nav-btn" onClick={onRight} aria-label="Droite">→</button>
      <button type="button" className="cw-nav-btn" onClick={onDown} aria-label="Bas">↓</button>
    </div>
  );
}
