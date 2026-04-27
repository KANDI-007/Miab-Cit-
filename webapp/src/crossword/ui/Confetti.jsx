import React, { useMemo } from 'react';

const COLORS = ['#D4AF37', '#C9A227', '#E8D5A3', '#F5E6C8', '#B8860B', '#FFF8DC', '#DEB887'];
const COUNT = 80;

function random(min, max) {
  return min + Math.random() * (max - min);
}

export default function Confetti() {
  const pieces = useMemo(() => {
    return Array.from({ length: COUNT }, (_, i) => ({
      id: i,
      left: random(0, 100),
      delay: random(0, 1.5),
      duration: random(2.8, 4.2),
      size: random(8, 14),
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
    }));
  }, []);

  return (
    <div className="cw-confetti" aria-hidden>
      {pieces.map((p) => (
        <span
          key={p.id}
          className="cw-confetti-piece"
          style={{
            left: `${p.left}%`,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
            width: `${p.size}px`,
            height: `${p.size * 0.6}px`,
            backgroundColor: p.color,
          }}
        />
      ))}
    </div>
  );
}
