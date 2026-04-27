/**
 * Dessin d'arbres et maisons stylisés (canvas 2D).
 * @param {object} theme thème circuit (couleurs tree / house)
 */

export function drawTree(ctx, cx, baseY, theme, variant) {
  const s = 0.72 + (variant % 3) * 0.11;
  const t = theme.tree;
  ctx.save();
  ctx.translate(cx, baseY);

  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 16 * s, 5 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = t.trunk;
  ctx.fillRect(-5 * s, -24 * s, 10 * s, 24 * s);

  t.foliage.forEach((col, i) => {
    ctx.fillStyle = col;
    const r = (20 - i * 3.5) * s;
    ctx.beginPath();
    ctx.arc(0, -30 * s - i * 7 * s, r, 0, Math.PI * 2);
    ctx.fill();
  });

  if (t.highlight) {
    ctx.fillStyle = t.highlight;
    ctx.beginPath();
    ctx.arc(-5 * s, -42 * s, 7 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} cx
 * @param {number} baseY
 * @param {import('../data/circuits.js').CircuitTheme} theme
 * @param {number} variant
 */
export function drawHouse(ctx, cx, baseY, theme, variant) {
  const s = 0.62 + (variant % 3) * 0.1;
  const h = theme.house;
  ctx.save();
  ctx.translate(cx, baseY);

  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 20 * s, 6 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = h.wall;
  ctx.fillRect(-20 * s, -28 * s, 40 * s, 28 * s);

  ctx.fillStyle = h.roof;
  ctx.beginPath();
  ctx.moveTo(-24 * s, -28 * s);
  ctx.lineTo(0, -44 * s);
  ctx.lineTo(24 * s, -28 * s);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = h.window;
  ctx.fillRect(-14 * s, -22 * s, 9 * s, 8 * s);
  ctx.fillRect(5 * s, -22 * s, 9 * s, 8 * s);

  ctx.fillStyle = h.door;
  ctx.fillRect(-5 * s, -16 * s, 10 * s, 16 * s);

  ctx.strokeStyle = h.trim;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-20 * s, -28 * s, 40 * s, 28 * s);

  ctx.restore();
}
