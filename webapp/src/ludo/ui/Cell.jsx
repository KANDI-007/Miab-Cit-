import React from 'react';

export default function Cell({ cell, children }) {
  const { row, col, type, color, safe, startColor, isPawnSlot, startArrow } = cell;
  const classes = ['ludo-cell', `ludo-cell--${type}`];
  if (color) classes.push(`ludo-cell--${color}`);
  if (safe) classes.push('ludo-cell--safe');
  if (startColor) classes.push(`ludo-cell--start-${startColor}`);
  if (isPawnSlot) classes.push('ludo-cell--pawn-slot');
  return (
    <div className={classes.join(' ')} data-row={row} data-col={col}>
      {type === 'base' && isPawnSlot && <span className="ludo-cell-base-circle" aria-hidden />}
      {type === 'path' && startArrow && (
        <span className="ludo-cell-arrow" aria-hidden>{startArrow}</span>
      )}
      {(type === 'center' || type === 'home-center') && (row === 7 && col === 7) && (
        <span className="ludo-center-triangles" aria-hidden>
          <svg className="ludo-center-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
            {/* HG=Rouge, HD=Bleu, BG=Jaune, BD=Vert (réf. image 1) */}
            <polygon points="50,50 0,0 0,50 50,0" fill="#c62828" />
            <polygon points="50,50 50,0 100,0 100,50" fill="#1565c0" />
            <polygon points="50,50 0,50 0,100 50,100" fill="#f9a825" />
            <polygon points="50,50 50,100 100,100 100,50" fill="#2e7d32" />
          </svg>
          <span className="ludo-center-star">✦</span>
        </span>
      )}
      {children}
    </div>
  );
}
