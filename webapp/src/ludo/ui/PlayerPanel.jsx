import React from 'react';

const COLOR_MAP = { red: '#e63946', blue: '#457b9d', yellow: '#e9c46a', green: '#2d6a4f' };
const NAME_MAP = { red: 'Rouge', blue: 'Bleu', yellow: 'Jaune', green: 'Vert' };

export default function PlayerPanel({ players, currentPlayerIndex, winnerId }) {
  return (
    <div className="ludo-panel-box">
      <div className="ludo-panel-title">👑 Joueurs</div>
      <div className="ludo-players-list">
        {(players || []).map((p, i) => {
          const finished = p.pawns?.filter((pa) => pa.isFinished).length ?? 0;
          const isActive = i === currentPlayerIndex && !winnerId;
          const isWinner = p.id === winnerId;
          return (
            <div
              key={p.id}
              className={`ludo-player-row ${isActive ? 'ludo-player-row--active' : ''} ${isWinner ? 'ludo-player-row--winner' : ''}`}
            >
              <span className="ludo-player-dot" style={{ backgroundColor: COLOR_MAP[p.color] }} />
              <span className="ludo-player-name">{p.name || NAME_MAP[p.color]}{p.isAI ? ' (IA)' : ''}</span>
              <span className="ludo-player-score">{finished}/4</span>
              {isWinner ? <span className="ludo-player-won" aria-hidden>🏆</span> : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
