import React from 'react';
import ClueItem from './ClueItem.jsx';

export default function CluePanel({ clues, selectedWordNumber, selectedDirection, onSelectClue }) {
  const across = clues?.across ?? {};
  const down = clues?.down ?? {};
  const acrossNums = Object.keys(across).map(Number).sort((a, b) => a - b);
  const downNums = Object.keys(down).map(Number).sort((a, b) => a - b);

  return (
    <div className="cw-clues">
      <h2 className="cw-clues-title">Définitions</h2>
      <div className="cw-clue-section">
        <div className="cw-clue-section-title">Horizontal</div>
        {acrossNums.map((num) => (
          <ClueItem
            key={'a-' + num}
            number={num}
            text={across[num]}
            isActive={selectedDirection === 'across' && selectedWordNumber === num}
            onClick={() => onSelectClue?.(num, 'across')}
          />
        ))}
      </div>
      <div className="cw-clue-section">
        <div className="cw-clue-section-title">Vertical</div>
        {downNums.map((num) => (
          <ClueItem
            key={'d-' + num}
            number={num}
            text={down[num]}
            isActive={selectedDirection === 'down' && selectedWordNumber === num}
            onClick={() => onSelectClue?.(num, 'down')}
          />
        ))}
      </div>
    </div>
  );
}
