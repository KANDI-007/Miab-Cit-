import React from 'react';

export default function Cell({
  row,
  col,
  isBlack,
  number,
  value,
  isActive,
  isInWord,
  checkStatus,
  isRevealed,
  solutionLetter,
  onSelect,
  justTyped,
}) {
  const displayValue = isRevealed && solutionLetter ? solutionLetter : value;
  const classes = ['cw-cell'];
  if (isBlack) classes.push('cw-cell--black');
  else {
    classes.push('cw-cell--letter');
    if (isActive) classes.push('cw-cell--active');
    else if (isInWord) classes.push('cw-cell--in-word');
    if (checkStatus === 'correct') classes.push('cw-cell--correct');
    if (checkStatus === 'incorrect') classes.push('cw-cell--incorrect');
    if (justTyped) classes.push('cw-cell--typed');
  }

  const handleClick = () => {
    if (isBlack) return;
    onSelect?.(row, col);
  };

  if (isBlack) {
    return <div className={classes.join(' ')} data-row={row} data-col={col} />;
  }

  return (
    <div
      className={classes.join(' ')}
      data-row={row}
      data-col={col}
      onClick={handleClick}
      onDoubleClick={(e) => { e.preventDefault(); onSelect?.(row, col); }}
      role="button"
      tabIndex={-1}
      aria-label={number ? `Case ${number}, ${displayValue || 'vide'}` : (displayValue || 'vide')}
    >
      {number ? <span className="cw-cell-num">{number}</span> : null}
      <span className="cw-cell-char">{displayValue || ''}</span>
    </div>
  );
}
