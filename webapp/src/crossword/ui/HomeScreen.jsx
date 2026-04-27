import React from 'react';
import { PUZZLES } from '../data/index.js';

export default function HomeScreen({ onSelectPuzzle, onBack }) {
  return (
    <div className="cw-home">
      <header className="cw-header">
        <button type="button" className="cw-btn" onClick={onBack}>
          ← Retour
        </button>
        <h1 className="cw-header-title">Mots Croisés</h1>
      </header>
      <main className="cw-home-main">
        <p className="cw-home-intro">Choisissez un puzzle</p>
        <div className="cw-home-cards">
          {PUZZLES.map((p) => (
            <button
              key={p.id}
              type="button"
              className="cw-home-card"
              onClick={() => onSelectPuzzle(p)}
            >
              <span className="cw-home-card-title">{p.title}</span>
              <span className="cw-home-card-diff">{p.difficulty}</span>
              <span className="cw-home-card-size">{p.size}×{p.size}</span>
            </button>
          ))}
        </div>
      </main>
    </div>
  );
}
