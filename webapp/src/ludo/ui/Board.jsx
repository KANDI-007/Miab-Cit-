import React from 'react';
import { getGridCells, pathIndexToPosition, homeIndexToPosition, BASE_PAWN_POSITIONS, CENTER } from '../engine/board.js';
import Cell from './Cell.jsx';
import Pawn from './Pawn.jsx';

function getPawnPosition(pawn, color) {
  if (pawn.isFinished) return CENTER;
  if (pawn.isHome) {
    const idx = pawn.id ? parseInt(pawn.id.split('-')[1], 10) : 0;
    const positions = BASE_PAWN_POSITIONS[color];
    return positions[idx] ?? positions[0];
  }
  if (pawn.homeIndex !== undefined && pawn.homeIndex !== null) {
    return homeIndexToPosition(color, pawn.homeIndex);
  }
  if (pawn.pathIndex !== undefined && pawn.pathIndex !== null) {
    return pathIndexToPosition(pawn.pathIndex, color);
  }
  return null;
}

export default function Board({ state, legalMoves, onPawnClick }) {
  const cells = getGridCells();
  const playablePawnIds = new Set((legalMoves || []).map((m) => m.pawnId));
  const pawnPositions = [];
  (state?.players || []).forEach((player) => {
    (player.pawns || []).forEach((pawn, idx) => {
      const pos = getPawnPosition(pawn, player.color);
      if (pos) pawnPositions.push({ pawn, color: player.color, index: idx, row: pos.row, col: pos.col });
    });
  });
  const byCell = {};
  pawnPositions.forEach(({ pawn, color, index, row, col }) => {
    const k = `${row},${col}`;
    if (!byCell[k]) byCell[k] = [];
    byCell[k].push({ pawn, color, index });
  });

  return (
    <div className="ludo-board-wrap">
      <div className="ludo-board">
        <div className="ludo-grid">
        {cells.map((cell) => (
          <Cell key={`${cell.row}-${cell.col}`} cell={cell}>
            {(byCell[`${cell.row},${cell.col}`] || []).map(({ pawn, color, index }) => (
              <Pawn
                key={pawn.id}
                pawn={pawn}
                color={color}
                index={index}
                isPlayable={playablePawnIds.has(pawn.id)}
                onClick={() => onPawnClick && onPawnClick(pawn)}
              />
            ))}
          </Cell>
        ))}
        </div>
      </div>
    </div>
  );
}
