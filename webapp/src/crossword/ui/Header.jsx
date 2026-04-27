import React from 'react';

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function Header({
  title,
  timer,
  score,
  onCheck,
  onHint,
  onRevealWord,
  onRevealGrid,
  onClear,
  isComplete,
  onBack,
}) {
  return (
    <header className="cw-header">
      <div className="cw-header-start">
        {onBack && (
          <button type="button" className="cw-btn" onClick={onBack}>
            ← Retour
          </button>
        )}
        <h1 className="cw-header-title">{title}</h1>
      </div>
      <div className="cw-header-meta">
        <span className="cw-timer">⏱ {formatTime(timer)}</span>
        {score != null && <span className="cw-score">Score : {score}</span>}
      </div>
      <div className="cw-header-actions">
        <button type="button" className="cw-btn" onClick={onCheck} disabled={isComplete}>
          Vérifier
        </button>
        <button type="button" className="cw-btn" onClick={onHint} disabled={isComplete}>
          Indice
        </button>
        <button type="button" className="cw-btn" onClick={onRevealWord} disabled={isComplete}>
          Révéler le mot
        </button>
        <button type="button" className="cw-btn" onClick={onRevealGrid} disabled={isComplete}>
          Révéler tout
        </button>
        <button type="button" className="cw-btn" onClick={onClear}>
          Effacer tout
        </button>
      </div>
    </header>
  );
}
