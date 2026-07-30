import { useEffect, useRef } from 'react';
import { LANE_COUNT, colorForIndex } from '../constants.js';
import { drawCar } from '../lib/drawCar.js';

const COLLISION_ZONE_PCT = 70; // visual placement only; server owns actual collision timing
const CANVAS_W = 360;
const CANVAS_H = 520;

function colorForPlayerId(id) {
  if (!id) return colorForIndex(0);
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return colorForIndex(hash);
}

export default function CarTrackCanvas({ gameState, me }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    draw(canvas.getContext('2d'), gameState, me);
  }, [gameState, me]);

  return (
    <canvas
      ref={canvasRef}
      width={CANVAS_W}
      height={CANVAS_H}
      style={{ width: '100%', height: '100%', display: 'block', borderRadius: 14 }}
    />
  );
}

function draw(ctx, gameState, me) {
  const laneWidth = CANVAS_W / LANE_COUNT;
  const collisionY = (COLLISION_ZONE_PCT / 100) * CANVAS_H;

  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#12162a';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  for (let i = 0; i < LANE_COUNT; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.06)';
    ctx.fillRect(i * laneWidth, 0, laneWidth, CANVAS_H);
  }

  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 14]);
  for (let i = 1; i < LANE_COUNT; i++) {
    ctx.beginPath();
    ctx.moveTo(i * laneWidth, 0);
    ctx.lineTo(i * laneWidth, CANVAS_H);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  ctx.strokeStyle = 'rgba(255,61,90,0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, collisionY);
  ctx.lineTo(CANVAS_W, collisionY);
  ctx.stroke();

  for (const obstacle of gameState?.obstacles || []) {
    const x = obstacle.lane * laneWidth + laneWidth / 2;
    const y = (obstacle.pos / 100) * CANVAS_H;
    const w = laneWidth * 0.66;
    const h = 36;
    ctx.fillStyle = '#ff5a3d';
    roundRect(ctx, x - w / 2, y - h / 2, w, h, 8);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    roundRect(ctx, x - w / 2, y - h / 2, w, 8, 4);
    ctx.fill();
  }

  if (!me) return;
  const x = me.lane * laneWidth + laneWidth / 2;
  const carW = 70;
  const carH = 110;
  const y = collisionY + 8 + carH / 2;
  const color = colorForPlayerId(me.id);

  drawCar(ctx, {
    x,
    y,
    w: carW,
    h: carH,
    color: me.boostActive ? '#ffffff' : color,
    tilt: me.crashed ? Math.PI / 5 : 0,
    glow: me.invulnerable && !me.crashed,
    faded: me.crashed,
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
