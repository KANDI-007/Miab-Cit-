import React, { useEffect, useState } from 'react';

const PATTERNS = {
  1: [false, false, false, true, false, false, false],
  2: [true, false, false, false, false, false, true],
  3: [true, false, false, true, false, false, true],
  4: [true, false, true, false, true, false, true],
  5: [true, false, true, true, true, false, true],
  6: [true, true, true, false, true, true, true],
};

const AREAS = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];

export default function Dice({ value, rolling }) {
  const [display, setDisplay] = useState(value ?? 1);
  useEffect(() => {
    if (value !== null && value !== undefined) setDisplay(value);
  }, [value]);
  useEffect(() => {
    if (!rolling) return;
    const t = setInterval(() => setDisplay(() => Math.ceil(Math.random() * 6)), 60);
    return () => clearInterval(t);
  }, [rolling]);

  const p = PATTERNS[display] || PATTERNS[1];
  return (
    <div className={`ludo-dice-face ${rolling ? 'ludo-dice-face--rolling' : ''}`} aria-hidden>
      {AREAS.map((area, i) => (
        <span
          key={area}
          className={`ludo-dice-dot ludo-dice-dot--${area} ${p[i] ? 'ludo-dice-dot--on' : ''}`}
        />
      ))}
    </div>
  );
}
