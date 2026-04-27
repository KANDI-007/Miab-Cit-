import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import QuitGameModal from '../../components/QuitGameModal.jsx';
import { CIRCUITS, DEFAULT_CIRCUIT_ID, getCircuitById } from '../data/circuits';
import { drawTree, drawHouse } from '../engine/scenery';
import '../styles/turbodrift.css';

/**
 * Turbo Drift — port du jeu canvas fourni (même logique / rendu).
 * Intégré React : cycle de vie + nettoyage listeners / rAF.
 */
export default function TurboDriftGame() {
  const navigate = useNavigate();
  const [quitOpen, setQuitOpen] = useState(false);
  const canvasRef = useRef(null);
  const hudSpeedRef = useRef(null);
  const hudScoreRef = useRef(null);
  const hudLevelRef = useRef(null);
  const speedBarRef = useRef(null);
  const lvlBarRef = useRef(null);
  const heartRefs = useRef([]);
  const levelUpRef = useRef(null);
  const screenStartRef = useRef(null);
  const screenGameOverRef = useRef(null);
  const finalScoreRef = useRef(null);
  const finalDetailRef = useRef(null);
  const engineRef = useRef(null);

  const mobLeftRef = useRef(null);
  const mobRightRef = useRef(null);
  const mobUpRef = useRef(null);
  const mobDownRef = useRef(null);

  const [selectedCircuitId, setSelectedCircuitId] = useState(DEFAULT_CIRCUIT_ID);
  const circuitRef = useRef(getCircuitById(DEFAULT_CIRCUIT_ID));

  useEffect(() => {
    circuitRef.current = getCircuitById(selectedCircuitId);
    engineRef.current?.refreshPreview?.();
  }, [selectedCircuitId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;

    // ——— CONSTANTS ———
    const ROAD_LEFT = 60;
    const ROAD_RIGHT = W - 60;
    const ROAD_W = ROAD_RIGHT - ROAD_LEFT;
    const LANES = 4;
    const LANE_W = ROAD_W / LANES;
    const PLAYER_W = 44;
    const PLAYER_H = 76;
    const ENEMY_W = 44;
    const ENEMY_H = 76;
    const MAX_LIVES = 3;

    const LEVEL_SCORES = [0, 800, 2000, 4000, 7000, 11000, 16000, 23000, 32000, 44000];
    const MAX_LEVEL = LEVEL_SCORES.length;

    const ENEMY_COLORS = [
      ['#ff4d6d', '#cc2244'],
      ['#4cc9f0', '#2299cc'],
      ['#ffd700', '#cc9900'],
      ['#bf5af2', '#8822cc'],
      ['#ff9f43', '#cc6600'],
      ['#7bed9f', '#44aa66'],
      ['#c0c0c0', '#888888'],
      ['#ff6b35', '#cc3300'],
    ];

    let state = 'start';
    let score = 0;
    let lives = MAX_LIVES;
    let level = 1;
    let baseSpeed = 3;
    let enemySpeed = 3;
    let frameCount = 0;
    let spawnTimer = 0;
    let spawnRate = 90;
    let invincible = 0;
    let comboTimer = 0;
    let dodgeCombo = 0;
    let maxSpeed = 0;
    let bestScore = 0;
    let animId = null;

    const player = { x: 0, y: 0, w: PLAYER_W, h: PLAYER_H, lane: 1, vy: 0 };

    let enemies = [];
    let roadLines = [];
    let particles = [];
    let skidMarks = [];
    let stars = [];
    let leftScenery = [];
    let rightScenery = [];

    function getCircuit() {
      return circuitRef.current;
    }

    const keys = {};
    let mobileUp = false;
    let mobileDown = false;

    function initRoadLines() {
      roadLines = [];
      for (let i = 0; i < 8; i++) {
        roadLines.push({ y: i * 90 });
      }
      stars = [];
      const theme = getCircuit();
      if (theme.stars) {
        for (let i = 0; i < 60; i++) {
          stars.push({
            x: Math.random() * W,
            y: Math.random() * H,
            r: Math.random() * 1.5 + 0.3,
            a: Math.random(),
          });
        }
      }
    }

    function initScenery() {
      leftScenery = [];
      rightScenery = [];
      for (let i = 0; i < 14; i++) {
        leftScenery.push({
          y: i * 118 - 300,
          kind: Math.random() > 0.46 ? 'tree' : 'house',
          variant: Math.floor(Math.random() * 3),
          xOff: 14 + Math.random() * 30,
        });
        rightScenery.push({
          y: i * 118 - 190,
          kind: Math.random() > 0.46 ? 'tree' : 'house',
          variant: Math.floor(Math.random() * 3),
          xOff: 14 + Math.random() * 30,
        });
      }
    }

    function updateScenery() {
      const step = (arr) => {
        arr.forEach((s) => {
          s.y += baseSpeed;
          if (s.y > H + 100) {
            s.y = -100 - Math.random() * 180;
            s.kind = Math.random() > 0.45 ? 'tree' : 'house';
            s.variant = Math.floor(Math.random() * 3);
            s.xOff = 14 + Math.random() * 30;
          }
        });
      };
      step(leftScenery);
      step(rightScenery);
    }

    function drawSceneryLayer() {
      const theme = getCircuit();
      leftScenery.forEach((s) => {
        const cx = s.xOff;
        if (s.kind === 'tree') drawTree(ctx, cx, s.y, theme, s.variant);
        else drawHouse(ctx, cx, s.y, theme, s.variant);
      });
      rightScenery.forEach((s) => {
        const cx = W - s.xOff;
        if (s.kind === 'tree') drawTree(ctx, cx, s.y, theme, s.variant);
        else drawHouse(ctx, cx, s.y, theme, s.variant);
      });
    }

    function laneX(lane) {
      return ROAD_LEFT + lane * LANE_W + LANE_W / 2 - PLAYER_W / 2;
    }

    /** Un seul cran de voie par action (clic / touche), pas en continu */
    function shiftLane(delta) {
      if (state !== 'playing') return;
      const nl = player.lane + delta;
      if (nl < 0 || nl >= LANES) return;
      player.lane = nl;
      addSkid();
    }

    function rectsCollide(a, b) {
      const pad = 8;
      return !(
        a.x + pad > b.x + b.w - pad ||
        a.x + a.w - pad < b.x + pad ||
        a.y + pad > b.y + b.h - pad ||
        a.y + a.h - pad < b.y + pad
      );
    }

    function addSkid() {
      skidMarks.push({
        x: player.x + 8,
        y: player.y + PLAYER_H - 10,
        w: PLAYER_W - 16,
        alpha: 0.35,
      });
    }

    function spawnEnemy() {
      const lane = Math.floor(Math.random() * LANES);
      const colorSet = ENEMY_COLORS[Math.floor(Math.random() * ENEMY_COLORS.length)];
      enemies.push({
        x: ROAD_LEFT + lane * LANE_W + LANE_W / 2 - ENEMY_W / 2,
        y: -ENEMY_H - Math.random() * 100,
        w: ENEMY_W,
        h: ENEMY_H,
        lane,
        color: colorSet[0],
        colorDark: colorSet[1],
        speedBoost: (Math.random() - 0.3) * 1.5,
        phase: Math.random() * Math.PI * 2,
        wobble: 0,
        passed: false,
      });
    }

    function spawnExplosion(cx, cy) {
      for (let i = 0; i < 30; i++) {
        const angle = Math.random() * Math.PI * 2;
        const spd = Math.random() * 6 + 1;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          gravity: 0.15,
          r: Math.random() * 8 + 3,
          color: ['#ff9900', '#ff3264', '#ffffff', '#ffdd00'][Math.floor(Math.random() * 4)],
          life: 1,
          decay: 0.03,
        });
      }
    }

    function spawnDodgeParticle(cx, cy) {
      if (dodgeCombo < 2) return;
      const colors = ['#00c8ff', '#00ff88', '#bf5af2', '#ffd700'];
      for (let i = 0; i < 6; i++) {
        particles.push({
          x: cx + (Math.random() - 0.5) * 30,
          y: cy,
          vx: (Math.random() - 0.5) * 3,
          vy: -Math.random() * 3 - 1,
          r: Math.random() * 5 + 2,
          color: colors[Math.floor(Math.random() * colors.length)],
          life: 1,
          decay: 0.04,
        });
      }
    }

    function showLevelUp(lv) {
      const el = levelUpRef.current;
      if (!el) return;
      el.textContent = `⚡ NIVEAU ${lv} !`;
      el.classList.remove('show');
      // force reflow
      void el.offsetWidth;
      el.classList.add('show');
    }

    function updateHUD() {
      if (hudLevelRef.current) hudLevelRef.current.textContent = String(level);
      const nextScore = LEVEL_SCORES[level] || LEVEL_SCORES[MAX_LEVEL - 1];
      const prevScore = LEVEL_SCORES[level - 1] || 0;
      const pct = Math.min(100, ((score - prevScore) / (nextScore - prevScore)) * 100);
      if (lvlBarRef.current) lvlBarRef.current.style.width = `${pct}%`;

      heartRefs.current.forEach((h, i) => {
        if (!h) return;
        h.classList.toggle('td-lost', i >= lives);
      });
    }

    function showGameOver() {
      if (score > bestScore) bestScore = score;
      if (finalScoreRef.current) finalScoreRef.current.textContent = `${score.toLocaleString('fr-FR')} pts`;
      if (finalDetailRef.current) {
        finalDetailRef.current.textContent = `Niveau ${level} · ${maxSpeed} km/h max · Meilleur : ${bestScore.toLocaleString('fr-FR')} pts`;
      }
      screenGameOverRef.current?.classList.remove('hidden');
    }

    function onHit() {
      lives--;
      invincible = 120;
      spawnExplosion(player.x + PLAYER_W / 2, player.y + PLAYER_H / 2);
      updateHUD();

      if (lives <= 0) {
        state = 'gameover';
        setTimeout(showGameOver, 800);
      }
    }

    function checkLevelUp() {
      if (level < MAX_LEVEL && score >= LEVEL_SCORES[level]) {
        level++;
        baseSpeed = 3 + (level - 1) * 0.7;
        enemySpeed = 3 + (level - 1) * 0.9;
        spawnRate = Math.max(35, 90 - (level - 1) * 7);

        updateHUD();
        showLevelUp(level);
      }
    }

    function handleInput() {
      const up = keys.ArrowUp || keys.w || keys.W || mobileUp;
      const down = keys.ArrowDown || keys.s || keys.S || mobileDown;

      if (up) player.vy -= 2.5;
      if (down) player.vy += 2.5;

      const tx = laneX(player.lane);
      /* Suivi de voie plus réactif après un changement de voie */
      player.x += (tx - player.x) * 0.28;
    }

    function update() {
      frameCount++;
      score += Math.floor(baseSpeed * 0.4);
      comboTimer = Math.max(0, comboTimer - 1);
      if (comboTimer === 0) dodgeCombo = 0;
      if (invincible > 0) invincible--;

      checkLevelUp();

      const kmh = Math.floor(60 + (baseSpeed - 3) * 28);
      if (kmh > maxSpeed) maxSpeed = kmh;
      if (hudSpeedRef.current) hudSpeedRef.current.textContent = String(kmh);
      if (speedBarRef.current) speedBarRef.current.style.width = `${Math.min(100, ((kmh - 60) / 200) * 100)}%`;
      if (hudScoreRef.current) hudScoreRef.current.textContent = score.toLocaleString('fr-FR');

      handleInput();

      player.y = Math.max(H * 0.15, Math.min(H - PLAYER_H - 10, player.y + player.vy));
      player.vy *= 0.85;

      roadLines.forEach((l) => {
        l.y += baseSpeed;
        if (l.y > H) l.y -= 8 * 90;
      });

      spawnTimer++;
      if (spawnTimer >= spawnRate) {
        spawnTimer = 0;
        spawnEnemy();
      }

      enemies = enemies.filter((e) => {
        e.y += enemySpeed + e.speedBoost;
        e.wobble = Math.sin(frameCount * 0.04 + e.phase) * 0.5;

        if (!e.passed && e.y > player.y + PLAYER_H) {
          e.passed = true;
          dodgeCombo++;
          comboTimer = 80;
          score += dodgeCombo * 15;
          spawnDodgeParticle(e.x + ENEMY_W / 2, e.y);
        }

        if (invincible === 0 && !e.passed && rectsCollide(player, e)) {
          onHit();
        }

        return e.y < H + 200;
      });

      particles = particles.filter((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity || 0;
        p.life -= p.decay;
        p.r *= 0.95;
        return p.life > 0;
      });

      skidMarks = skidMarks.filter((s) => {
        s.alpha -= 0.003;
        return s.alpha > 0;
      });

      updateScenery();
    }

    function drawSilhouetteHorizon() {
      const theme = getCircuit();
      const yBase = H * 0.22;
      ctx.save();
      if (theme.stars) {
        ctx.fillStyle = 'rgba(12,6,32,0.92)';
        ctx.beginPath();
        ctx.moveTo(0, yBase + 40);
        ctx.lineTo(W * 0.08, yBase);
        ctx.lineTo(W * 0.22, yBase + 25);
        ctx.lineTo(W * 0.38, yBase - 5);
        ctx.lineTo(W * 0.52, yBase + 18);
        ctx.lineTo(W * 0.68, yBase - 8);
        ctx.lineTo(W * 0.82, yBase + 12);
        ctx.lineTo(W, yBase + 5);
        ctx.lineTo(W, H * 0.5);
        ctx.lineTo(0, H * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(0,200,255,0.06)';
        ctx.fillRect(0, yBase + 15, W, 8);
      } else {
        ctx.fillStyle = 'rgba(30, 70, 50, 0.35)';
        ctx.beginPath();
        ctx.moveTo(0, yBase + 50);
        ctx.quadraticCurveTo(W * 0.25, yBase - 20, W * 0.5, yBase + 30);
        ctx.quadraticCurveTo(W * 0.75, yBase - 10, W, yBase + 40);
        ctx.lineTo(W, H * 0.48);
        ctx.lineTo(0, H * 0.48);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    function drawAmbientOrb() {
      const theme = getCircuit();
      const cx = W * 0.78;
      const cy = H * 0.1;
      ctx.save();
      if (theme.stars) {
        const rg = ctx.createRadialGradient(cx, cy, 2, cx, cy, 55);
        rg.addColorStop(0, 'rgba(220,230,255,0.95)');
        rg.addColorStop(0.15, 'rgba(180,200,255,0.4)');
        rg.addColorStop(0.5, 'rgba(100,140,255,0.08)');
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(cx, cy, 52, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(240,245,255,0.35)';
        ctx.beginPath();
        ctx.arc(cx - 8, cy - 6, 10, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const rg = ctx.createRadialGradient(cx, cy, 4, cx, cy, 100);
        rg.addColorStop(0, 'rgba(255,252,220,0.95)');
        rg.addColorStop(0.2, 'rgba(255,220,120,0.45)');
        rg.addColorStop(0.55, 'rgba(255,180,80,0.12)');
        rg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(cx, cy, 88, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function drawClouds() {
      const theme = getCircuit();
      if (theme.stars) return;
      /* Au-dessus de la chaussée pour ne pas être masqués par les bas-côtés */
      const clouds = [
        { x: W * 0.36, y: H * 0.08, s: 1 },
        { x: W * 0.52, y: H * 0.12, s: 0.85 },
        { x: W * 0.66, y: H * 0.07, s: 1.1 },
      ];
      ctx.save();
      clouds.forEach((c) => {
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        const baseX = c.x + Math.sin(frameCount * 0.008 + c.y) * 6;
        ctx.beginPath();
        ctx.ellipse(baseX, c.y, 28 * c.s, 14 * c.s, 0, 0, Math.PI * 2);
        ctx.ellipse(baseX + 22 * c.s, c.y + 4, 22 * c.s, 12 * c.s, 0, 0, Math.PI * 2);
        ctx.ellipse(baseX - 20 * c.s, c.y + 3, 20 * c.s, 11 * c.s, 0, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    function drawSpeedAura() {
      const theme = getCircuit();
      if (!theme.stars || state !== 'playing') return;
      ctx.save();
      ctx.globalAlpha = 0.04 + (baseSpeed / 20) * 0.05;
      for (let i = 0; i < 12; i++) {
        const y = ((frameCount * 2 + i * 80) % (H + 120)) - 40;
        const x = 20 + (i % 4) * (W / 4);
        const g = ctx.createLinearGradient(x, y, x + 40, y);
        g.addColorStop(0, 'rgba(0,200,255,0)');
        g.addColorStop(0.5, 'rgba(191,90,242,0.8)');
        g.addColorStop(1, 'rgba(0,200,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x, y, 50, 3);
      }
      ctx.restore();
    }

    function drawBackground() {
      const theme = getCircuit();
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, theme.skyTop);
      grad.addColorStop(0.55, theme.skyBottom);
      grad.addColorStop(1, theme.skyBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      drawAmbientOrb();
      drawClouds();
      drawSilhouetteHorizon();
      drawSpeedAura();

      if (theme.stars) {
        stars.forEach((s) => {
          s.a += 0.01;
          const flicker = 0.5 + 0.5 * Math.sin(s.a);
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r * flicker, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255,255,255,${flicker * 0.55})`;
          ctx.fill();
        });
      }

      const gl = ctx.createLinearGradient(0, 0, ROAD_LEFT, 0);
      gl.addColorStop(0, theme.grassLeft[0]);
      gl.addColorStop(1, theme.grassLeft[1]);
      ctx.fillStyle = gl;
      ctx.fillRect(0, 0, ROAD_LEFT, H);

      const gr = ctx.createLinearGradient(ROAD_RIGHT, 0, W, 0);
      gr.addColorStop(0, theme.grassRight[0]);
      gr.addColorStop(1, theme.grassRight[1]);
      ctx.fillStyle = gr;
      ctx.fillRect(ROAD_RIGHT, 0, W - ROAD_RIGHT, H);

      const glowL = ctx.createLinearGradient(0, 0, ROAD_LEFT, 0);
      glowL.addColorStop(0, theme.roadsideGlow[0]);
      glowL.addColorStop(1, theme.roadsideGlow[1]);
      ctx.fillStyle = glowL;
      ctx.fillRect(0, 0, ROAD_LEFT, H);

      const glowR = ctx.createLinearGradient(ROAD_RIGHT, 0, W, 0);
      glowR.addColorStop(0, theme.roadsideGlow[1]);
      glowR.addColorStop(1, theme.roadsideGlow[0]);
      ctx.fillStyle = glowR;
      ctx.fillRect(ROAD_RIGHT, 0, W - ROAD_RIGHT, H);

      /* Texture légère sur les bas-côtés */
      ctx.save();
      ctx.globalAlpha = 0.06;
      for (let y = 0; y < H; y += 14) {
        const off = (y + frameCount * 0.8) % 28;
        ctx.fillStyle = theme.stars ? '#00c8ff' : '#ffffff';
        ctx.fillRect(4, y + off, ROAD_LEFT - 8, 2);
        ctx.fillRect(ROAD_RIGHT + 4, y + off, W - ROAD_RIGHT - 8, 2);
      }
      ctx.restore();
    }

    function drawRoad() {
      const theme = getCircuit();
      const roadGrad = ctx.createLinearGradient(ROAD_LEFT, 0, ROAD_RIGHT, 0);
      roadGrad.addColorStop(0, theme.roadAsphalt[0]);
      roadGrad.addColorStop(0.5, theme.roadAsphalt[1]);
      roadGrad.addColorStop(1, theme.roadAsphalt[2]);
      ctx.fillStyle = roadGrad;
      ctx.fillRect(ROAD_LEFT, 0, ROAD_W, H);

      ctx.save();
      ctx.shadowColor = theme.roadEdgeGlow;
      ctx.shadowBlur = 18;
      ctx.strokeStyle = theme.roadEdge;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ROAD_LEFT, 0);
      ctx.lineTo(ROAD_LEFT, H);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ROAD_RIGHT, 0);
      ctx.lineTo(ROAD_RIGHT, H);
      ctx.stroke();
      ctx.restore();

      ctx.strokeStyle = theme.shoulderDash;
      ctx.lineWidth = 1;
      ctx.setLineDash([20, 20]);
      ctx.beginPath();
      ctx.moveTo(ROAD_LEFT + 8, 0);
      ctx.lineTo(ROAD_LEFT + 8, H);
      ctx.moveTo(ROAD_RIGHT - 8, 0);
      ctx.lineTo(ROAD_RIGHT - 8, H);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    function drawRoadLines() {
      const theme = getCircuit();
      roadLines.forEach((l) => {
        ctx.fillStyle = theme.laneDash;
        for (let i = 1; i < LANES; i++) {
          const x = ROAD_LEFT + i * LANE_W - 3;
          ctx.fillRect(x, l.y, 6, 50);
        }
      });
    }

    function drawSkidMarks() {
      skidMarks.forEach((s) => {
        ctx.fillStyle = `rgba(0,0,0,${s.alpha})`;
        ctx.fillRect(s.x, s.y, s.w, 6);
      });
    }

    function roundRectPath(x, y, w, h, r) {
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }

    function drawCar(x, y, w, h, color, dark, isPlayer) {
      const r = 7;

      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath();
      roundRectPath(x + 3, y + 5, w, h, r);
      ctx.fill();

      const bodyGrad = ctx.createLinearGradient(x, y, x + w, y);
      bodyGrad.addColorStop(0, dark);
      bodyGrad.addColorStop(0.4, color);
      bodyGrad.addColorStop(1, dark);
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      roundRectPath(x, y, w, h, r);
      ctx.fill();

      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      roundRectPath(x + w * 0.15, y + h * 0.2, w * 0.7, h * 0.38, 5);
      ctx.fill();

      ctx.fillStyle = isPlayer ? 'rgba(150,230,255,0.6)' : 'rgba(180,220,255,0.5)';
      ctx.beginPath();
      if (isPlayer) {
        roundRectPath(x + w * 0.18, y + h * 0.04, w * 0.64, h * 0.24, 4);
      } else {
        roundRectPath(x + w * 0.18, y + h * 0.72, w * 0.64, h * 0.24, 4);
      }
      ctx.fill();

      ctx.fillStyle = 'rgba(80,140,180,0.4)';
      ctx.beginPath();
      if (isPlayer) {
        roundRectPath(x + w * 0.2, y + h * 0.58, w * 0.6, h * 0.18, 3);
      } else {
        roundRectPath(x + w * 0.2, y + h * 0.24, w * 0.6, h * 0.18, 3);
      }
      ctx.fill();

      ctx.fillStyle = '#222';
      [
        [x - 3, y + h * 0.12],
        [x + w - 5, y + h * 0.12],
        [x - 3, y + h * 0.72],
        [x + w - 5, y + h * 0.72],
      ].forEach(([wx, wy]) => {
        ctx.beginPath();
        ctx.ellipse(wx + 4, wy + 8, 7, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#555';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });

      if (isPlayer) {
        ctx.fillStyle = '#ff2244';
        ctx.shadowColor = '#ff2244';
        ctx.shadowBlur = 12;
        ctx.fillRect(x + 5, y + h - 9, 12, 6);
        ctx.fillRect(x + w - 17, y + h - 9, 12, 6);
        ctx.fillStyle = '#ffffaa';
        ctx.shadowColor = '#ffffaa';
        ctx.fillRect(x + 5, y + 3, 12, 5);
        ctx.fillRect(x + w - 17, y + 3, 12, 5);
      } else {
        ctx.fillStyle = '#ffff88';
        ctx.shadowColor = '#ffff88';
        ctx.shadowBlur = 14;
        ctx.fillRect(x + 5, y + h - 9, 12, 6);
        ctx.fillRect(x + w - 17, y + h - 9, 12, 6);
        ctx.fillStyle = '#ff4444';
        ctx.shadowColor = '#ff4444';
        ctx.fillRect(x + 5, y + 3, 12, 5);
        ctx.fillRect(x + w - 17, y + 3, 12, 5);
      }

      ctx.shadowBlur = 0;

      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.ellipse(x + w * 0.35, y + h * 0.1, w * 0.2, h * 0.06, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    function drawEnemies() {
      enemies.forEach((e) => {
        ctx.save();
        ctx.translate(e.x + ENEMY_W / 2, e.y + ENEMY_H / 2);
        ctx.rotate(e.wobble * 0.04);
        ctx.shadowColor = '#ffff80';
        ctx.shadowBlur = 20;
        drawCar(-ENEMY_W / 2, -ENEMY_H / 2, ENEMY_W, ENEMY_H, e.color, e.colorDark, false);
        ctx.restore();
      });
    }

    function drawPlayer() {
      ctx.save();
      ctx.translate(player.x + PLAYER_W / 2, player.y + PLAYER_H / 2);

      if (invincible > 0 && Math.floor(invincible / 6) % 2 === 0) {
        ctx.globalAlpha = 0.3;
      }

      ctx.shadowColor = '#ff2244';
      ctx.shadowBlur = 25;

      const theme = getCircuit();
      const [pc, pd] = theme.playerCar;
      if (baseSpeed > 5) {
        const streakAlpha = Math.min(0.6, (baseSpeed - 5) / 10);
        ctx.fillStyle = `rgba(0,200,255,${streakAlpha})`;
        for (let i = 0; i < 4; i++) {
          const sx = -PLAYER_W / 2 + 6 + i * 12;
          ctx.fillRect(sx, PLAYER_H / 2 + 4, 3, baseSpeed * 4);
        }
      }

      drawCar(-PLAYER_W / 2, -PLAYER_H / 2, PLAYER_W, PLAYER_H, pc, pd, true);
      ctx.restore();
    }

    function drawParticles() {
      particles.forEach((p) => {
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
    }

    function drawMiniHUD() {
      if (dodgeCombo >= 2) {
        ctx.save();
        ctx.fillStyle = getCircuit().comboBg;
        ctx.beginPath();
        roundRectPath(W - 140, 12, 128, 38, 10);
        ctx.fill();
        ctx.fillStyle = '#0a0a20';
        ctx.font = 'bold 13px Orbitron, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`x${dodgeCombo} COMBO!`, W - 76, 36);
        ctx.restore();
      }

      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      ctx.beginPath();
      roundRectPath(12, 12, 90, 38, 10);
      ctx.fill();
      ctx.fillStyle = '#ff9900';
      ctx.font = 'bold 11px Orbitron, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('NIVEAU', 22, 28);
      ctx.fillStyle = 'white';
      ctx.font = 'bold 16px Orbitron, monospace';
      ctx.fillText(String(level), 22, 44);
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);

      drawBackground();
      drawSceneryLayer();
      drawRoad();
      drawRoadLines();
      drawSkidMarks();
      drawEnemies();
      drawPlayer();
      drawParticles();
      drawMiniHUD();
    }

    function loop() {
      if (state !== 'playing') return;
      update();
      draw();
      animId = requestAnimationFrame(loop);
    }

    function drawPreviewOnly() {
      ctx.clearRect(0, 0, W, H);
      drawBackground();
      drawSceneryLayer();
      drawRoad();
      drawRoadLines();
    }

    function drawStartCanvas() {
      initRoadLines();
      initScenery();
      drawPreviewOnly();
    }

    function startGame() {
      screenStartRef.current?.classList.add('hidden');
      screenGameOverRef.current?.classList.add('hidden');

      score = 0;
      lives = MAX_LIVES;
      level = 1;
      baseSpeed = 3;
      enemySpeed = 3;
      spawnRate = 90;
      frameCount = 0;
      spawnTimer = 0;
      invincible = 0;
      dodgeCombo = 0;
      maxSpeed = 60;
      enemies = [];
      particles = [];
      skidMarks = [];
      state = 'playing';

      player.lane = 1;
      player.x = laneX(player.lane);
      player.y = H - 130;
      player.vy = 0;

      initRoadLines();
      initScenery();
      updateHUD();
      if (hudSpeedRef.current) hudSpeedRef.current.textContent = '0';
      if (speedBarRef.current) speedBarRef.current.style.width = '0%';
      if (hudScoreRef.current) hudScoreRef.current.textContent = '0';

      if (animId) cancelAnimationFrame(animId);
      animId = requestAnimationFrame(loop);
    }

    function onKeyDown(e) {
      const k = e.key;
      if (keys[k]) return;
      keys[k] = true;

      if (state !== 'playing') return;

      if (k === 'ArrowLeft' || k === 'a' || k === 'A') {
        shiftLane(-1);
      }
      if (k === 'ArrowRight' || k === 'd' || k === 'D') {
        shiftLane(1);
      }
      e.preventDefault();
    }

    function onKeyUp(e) {
      keys[e.key] = false;
    }

    let touchStartX = 0;
    let touchStartY = 0;

    function onTouchStart(e) {
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      e.preventDefault();
    }

    function onTouchMove(e) {
      e.preventDefault();
    }

    function onTouchEnd(e) {
      if (state !== 'playing') return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > Math.abs(dy)) {
        if (dx < -20 && player.lane > 0) {
          player.lane--;
          addSkid();
        }
        if (dx > 20 && player.lane < LANES - 1) {
          player.lane++;
          addSkid();
        }
      } else {
        if (dy < -20) player.vy -= 3;
        if (dy > 20) player.vy += 3;
      }
      e.preventDefault();
    }

    function setMobileAxis(name, val) {
      if (name === 'up') mobileUp = val;
      if (name === 'down') mobileDown = val;
    }

    const mobileCleanups = [];

    const attachLaneButton = (ref, delta) => {
      const btn = ref.current;
      if (!btn) return;
      const onPointer = (e) => {
        if (e.button != null && e.button !== 0) return;
        shiftLane(delta);
        e.preventDefault();
      };
      btn.addEventListener('pointerdown', onPointer, { passive: false });
      mobileCleanups.push(() => btn.removeEventListener('pointerdown', onPointer));
    };
    attachLaneButton(mobLeftRef, -1);
    attachLaneButton(mobRightRef, 1);

    const mobAxis = [
      ['up', mobUpRef],
      ['down', mobDownRef],
    ];
    mobAxis.forEach(([dir, ref]) => {
      const btn = ref.current;
      if (!btn) return;
      const onTs = (e) => {
        setMobileAxis(dir, true);
        e.preventDefault();
      };
      const onTe = (e) => {
        setMobileAxis(dir, false);
        e.preventDefault();
      };
      const onMd = () => setMobileAxis(dir, true);
      const onMu = () => setMobileAxis(dir, false);
      btn.addEventListener('touchstart', onTs, { passive: false });
      btn.addEventListener('touchend', onTe, { passive: false });
      btn.addEventListener('mousedown', onMd);
      btn.addEventListener('mouseup', onMu);
      mobileCleanups.push(() => {
        btn.removeEventListener('touchstart', onTs);
        btn.removeEventListener('touchend', onTe);
        btn.removeEventListener('mousedown', onMd);
        btn.removeEventListener('mouseup', onMu);
      });
    });

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('touchstart', onTouchStart, { passive: false });
    canvas.addEventListener('touchmove', onTouchMove, { passive: false });
    canvas.addEventListener('touchend', onTouchEnd, { passive: false });

    drawStartCanvas();

    engineRef.current = { startGame, refreshPreview: drawStartCanvas };

    return () => {
      if (animId) cancelAnimationFrame(animId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('touchstart', onTouchStart);
      canvas.removeEventListener('touchmove', onTouchMove);
      canvas.removeEventListener('touchend', onTouchEnd);
      mobileCleanups.forEach((fn) => fn());
      engineRef.current = null;
    };
  }, []);

  return (
    <div className="turbodrift-theme">
      <div className="td-topbar">
        <button type="button" onClick={() => setQuitOpen(true)} aria-label="Retour" className="td-back-btn">
          <i className="bi bi-chevron-left" />
        </button>
      </div>

      <QuitGameModal
        open={quitOpen}
        onCancel={() => setQuitOpen(false)}
        onConfirm={() => navigate(-1)}
        title="Quitter Turbo Drift ?"
        message="Tu quitteras la course en cours. Ton score de cette session ne sera pas enregistré."
        confirmLabel="Quitter"
        cancelLabel="Continuer à jouer"
      />

      <div className="td-body">
        <div className="td-wrapper">
          <div className="td-canvas-wrap">
            <canvas ref={canvasRef} className="td-canvas" width={420} height={640} />
            <div ref={levelUpRef} className="td-levelup-flash">
              ⚡ NIVEAU 2 !
            </div>

            <div ref={screenStartRef} className="td-overlay" id="screen-start">
              <div className="td-overlay-hero-emoji" aria-hidden>
                🏎️
              </div>
              <div className="td-overlay-title">
                <div className="td-title-turbo">TURBO</div>
                <div className="td-title-drift">DRIFT</div>
              </div>
              <div className="td-overlay-sub">Évite les obstacles · Survie</div>
              <div className="td-overlay-detail">
                Déplace ta voiture pour éviter les autres.
                <br />
                La vitesse augmente à chaque niveau.
                <br />
                Tu as <strong style={{ color: '#ff3264' }}>3 vies</strong> — bonne chance !
              </div>

              <div className="td-circuit-picker">
                <div className="td-circuit-picker-title">Choisir un circuit</div>
                <div className="td-circuit-grid">
                  {CIRCUITS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className={`td-circuit-btn${selectedCircuitId === c.id ? ' td-circuit-btn--active' : ''}`}
                      onClick={() => setSelectedCircuitId(c.id)}
                    >
                      <span className="td-circuit-emoji" aria-hidden>
                        {c.emoji}
                      </span>
                      <span className="td-circuit-name">{c.name}</span>
                      <span className="td-circuit-blurb">{c.blurb}</span>
                    </button>
                  ))}
                </div>
              </div>

              <button type="button" className="td-btn-start" onClick={() => engineRef.current?.startGame()}>
                ▶ DÉMARRER
              </button>
              <div className="td-controls">
                <span>←</span>
                <span>→</span> ou <span>A</span>
                <span>D</span> : <strong>1 voie</strong> par touche
                <br />
                <span>↑</span>
                <span>↓</span> ou <span>W</span>
                <span>S</span> vitesse
              </div>
            </div>

            <div ref={screenGameOverRef} className="td-overlay hidden" id="screen-gameover">
              <div className="td-overlay-hero-emoji td-overlay-hero-emoji--sm" aria-hidden>
                💥
              </div>
              <div className="td-overlay-title td-title-gameover">GAME OVER</div>
              <div className="td-overlay-sub">Course terminée</div>
              <div ref={finalScoreRef} className="td-overlay-score">
                0
              </div>
              <div ref={finalDetailRef} className="td-overlay-detail">
                Niveau 1 · 0 km/h max
              </div>
              <button type="button" className="td-btn-start" onClick={() => engineRef.current?.startGame()}>
                🔄 REJOUER
              </button>
            </div>
          </div>

          <aside className="td-hud">
            <div className="td-hud-card">
              <div className="td-hud-label">⚡ Vitesse</div>
              <div ref={hudSpeedRef} className="td-hud-value td-hud-value--cyan">
                0
              </div>
              <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.35)', marginTop: 1 }}>km/h</div>
              <div className="td-speed-bar-wrap">
                <div ref={speedBarRef} className="td-speed-bar" />
              </div>
            </div>

            <div className="td-hud-card">
              <div className="td-hud-label">🏆 Score</div>
              <div ref={hudScoreRef} className="td-hud-value td-hud-value--orange">
                0
              </div>
            </div>

            <div className="td-hud-card">
              <div className="td-hud-label">📍 Niveau</div>
              <div ref={hudLevelRef} className="td-hud-value td-hud-value--green">
                1
              </div>
              <div className="td-lvl-bar-wrap">
                <div ref={lvlBarRef} className="td-lvl-bar" />
              </div>
            </div>

            <div className="td-hud-card">
              <div className="td-hud-label">❤️ Vies</div>
              <div className="td-lives-row">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    ref={(el) => {
                      heartRefs.current[i] = el;
                    }}
                    className="td-heart"
                  >
                    ❤️
                  </span>
                ))}
              </div>
            </div>

            <div className="td-hud-card">
              <div className="td-hud-label">🎮 Contrôles</div>
              <div className="td-controls">
                <span>←</span>
                <span>→</span> 1 voie
                <br />
                <span>↑</span>
                <span>↓</span> Accél/Ralentir
              </div>
            </div>
          </aside>
        </div>

        <div className="td-mobile-controls">
          <button
            type="button"
            className="td-mob-btn td-mob-btn--lane"
            ref={mobLeftRef}
            aria-label="Une voie à gauche"
          >
            ◀
          </button>
          <button type="button" className="td-mob-btn" ref={mobUpRef} aria-label="Accélérer">
            ▲
          </button>
          <button type="button" className="td-mob-btn" ref={mobDownRef} aria-label="Ralentir">
            ▼
          </button>
          <button
            type="button"
            className="td-mob-btn td-mob-btn--lane"
            ref={mobRightRef}
            aria-label="Une voie à droite"
          >
            ▶
          </button>
        </div>
      </div>
    </div>
  );
}
