import React from 'react';

export default function MoveHistory({ history }) {
  if (!history || history.length === 0) return null;
  const pairs = [];
  for (let i = 0; i < history.length; i += 2) {
    const white = history[i];
    const black = history[i + 1];
    pairs.push({ num: Math.floor(i / 2) + 1, white, black });
  }
  return (
    <div className="chess-history">
      <h3 className="chess-history-title">Coups</h3>
      <div className="chess-history-list">
        {pairs.map(({ num, white, black }) => (
          <div key={num} className="chess-history-row">
            <span className="chess-history-num">{num}.</span>
            <span className="chess-history-white">{white?.algebraic ?? '—'}</span>
            <span className="chess-history-black">{black?.algebraic ?? '—'}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
