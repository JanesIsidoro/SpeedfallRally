import { useEffect, useRef } from 'react';
import { LANE_COUNT, colorForIndex } from '../constants.js';

const COLLISION_ZONE_PCT = 92;
const CANVAS_W = 900;
const CANVAS_H = 560;

export default function TrackCanvas({ gameState, playerOrder }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    draw(ctx, gameState, playerOrder);
  }, [gameState, playerOrder]);

  return (
    <canvas
      ref={canvasRef}
      width={CANVAS_W}
      height={CANVAS_H}
      style={{ width: '100%', height: '100%', display: 'block', borderRadius: 12 }}
    />
  );
}

function draw(ctx, gameState, playerOrder) {
  const laneWidth = CANVAS_W / LANE_COUNT;
  const collisionY = (COLLISION_ZONE_PCT / 100) * CANVAS_H;

  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

  // Track background
  ctx.fillStyle = '#0e1220';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  for (let i = 0; i < LANE_COUNT; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.06)';
    ctx.fillRect(i * laneWidth, 0, laneWidth, CANVAS_H);
  }

  // Lane dividers
  ctx.strokeStyle = 'rgba(255,255,255,0.15)';
  ctx.lineWidth = 2;
  ctx.setLineDash([14, 16]);
  for (let i = 1; i < LANE_COUNT; i++) {
    ctx.beginPath();
    ctx.moveTo(i * laneWidth, 0);
    ctx.lineTo(i * laneWidth, CANVAS_H);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Collision zone line
  ctx.strokeStyle = 'rgba(255,61,90,0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, collisionY);
  ctx.lineTo(CANVAS_W, collisionY);
  ctx.stroke();

  if (!gameState) return;

  // Obstacles
  for (const obstacle of gameState.obstacles || []) {
    const x = obstacle.lane * laneWidth + laneWidth / 2;
    const y = (obstacle.pos / 100) * CANVAS_H;
    const w = laneWidth * 0.62;
    const h = 34;
    ctx.fillStyle = '#ff5a3d';
    roundRect(ctx, x - w / 2, y - h / 2, w, h, 8);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    roundRect(ctx, x - w / 2, y - h / 2, w, 8, 4);
    ctx.fill();
  }

  // Players
  const players = gameState.players || [];
  const order = playerOrder && playerOrder.length ? playerOrder : players.map((p) => p.id);
  players.forEach((player) => {
    const idx = Math.max(0, order.indexOf(player.id));
    const color = colorForIndex(idx);
    const x = player.lane * laneWidth + laneWidth / 2;
    const y = collisionY + 34;
    const carW = laneWidth * 0.5;
    const carH = 46;

    ctx.save();
    if (player.invulnerable) {
      ctx.shadowColor = color;
      ctx.shadowBlur = 22;
    }
    if (player.crashed) {
      ctx.globalAlpha = 0.4;
      ctx.translate(x, y);
      ctx.rotate(Math.PI / 6);
      ctx.translate(-x, -y);
    }
    ctx.fillStyle = player.boostActive ? '#ffffff' : color;
    roundRect(ctx, x - carW / 2, y - carH / 2, carW, carH, 10);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    roundRect(ctx, x - carW / 2, y - carH / 2, carW, carH, 10);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#eef1f8';
    ctx.font = '600 15px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(player.name?.slice(0, 10) || '', x, y + carH / 2 + 20);
  });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
