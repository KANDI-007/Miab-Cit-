import React from 'react';
import Confetti from './Confetti.jsx';

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function WinScreen({ timer, score, hintsUsed, onReplay, onOther, onBack }) {
  return (
    <div className="cw-win">
      <Confetti />
      <div className="cw-win-card">
        <h2 className="cw-win-title">Félicitations !</h2>
        <p className="cw-win-time">Temps : {formatTime(timer)}</p>
        <p className="cw-win-score">Score : {score}</p>
        <p className="cw-win-hints">Indices utilisés : {hintsUsed}</p>
        <div className="cw-win-actions">
          <button type="button" className="cw-btn cw-btn-primary" onClick={onReplay}>
            Rejouer
          </button>
          <button type="button" className="cw-btn" onClick={onOther}>
            Autre puzzle
          </button>
          <button type="button" className="cw-btn" onClick={onBack}>
            Retour
          </button>
        </div>
      </div>
    </div>
  );
}
