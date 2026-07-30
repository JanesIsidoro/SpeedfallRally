// Draws a top-down race car centered at (x, y), nose pointing up (toward oncoming traffic).
// `w` is the car's overall width (across the cabin); length is derived from `h`.
export function drawCar(ctx, { x, y, w, h, color, tilt = 0, glow = false, faded = false }) {
  const bodyW = w * 0.82;
  const noseW = w * 0.5;
  const front = -h * 0.5;
  const back = h * 0.5;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.globalAlpha = faded ? 0.35 : 1;

  if (glow) {
    ctx.shadowColor = color;
    ctx.shadowBlur = 26;
  }

  // Wheels (drawn first so they peek out from behind the body like fenders)
  ctx.fillStyle = '#15182a';
  const wheelW = w * 0.16;
  const wheelH = h * 0.24;
  [front + h * 0.2, back - h * 0.22].forEach((axleY) => {
    ctx.beginPath();
    ctx.roundRect(-bodyW / 2 - wheelW * 0.55, axleY - wheelH / 2, wheelW, wheelH, 3);
    ctx.roundRect(bodyW / 2 - wheelW * 0.45, axleY - wheelH / 2, wheelW, wheelH, 3);
    ctx.fill();
  });

  // Main body: rear cabin/trunk (rounded rect) + tapered hood up front
  ctx.beginPath();
  ctx.moveTo(-noseW / 2, front);
  ctx.lineTo(noseW / 2, front);
  ctx.lineTo(bodyW / 2, front + h * 0.32);
  ctx.lineTo(bodyW / 2, back - h * 0.12);
  ctx.quadraticCurveTo(bodyW / 2, back, bodyW / 2 - h * 0.08, back);
  ctx.lineTo(-(bodyW / 2 - h * 0.08), back);
  ctx.quadraticCurveTo(-bodyW / 2, back, -bodyW / 2, back - h * 0.12);
  ctx.lineTo(-bodyW / 2, front + h * 0.32);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.stroke();

  ctx.shadowBlur = 0;

  // Rear windshield (dark band near the back)
  ctx.fillStyle = 'rgba(8,10,20,0.7)';
  ctx.beginPath();
  ctx.roundRect(-bodyW * 0.32, back - h * 0.32, bodyW * 0.64, h * 0.14, 3);
  ctx.fill();

  // Front windshield (dark trapezoid just behind the hood)
  ctx.beginPath();
  ctx.moveTo(-noseW * 0.42, front + h * 0.36);
  ctx.lineTo(noseW * 0.42, front + h * 0.36);
  ctx.lineTo(bodyW * 0.38, front + h * 0.56);
  ctx.lineTo(-bodyW * 0.38, front + h * 0.56);
  ctx.closePath();
  ctx.fill();

  // Roof / cabin between the windshields
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.roundRect(-bodyW * 0.3, front + h * 0.55, bodyW * 0.6, h * 0.18, 4);
  ctx.fill();

  // Center racing stripe running the length of the car
  ctx.fillStyle = 'rgba(255,255,255,0.32)';
  ctx.fillRect(-w * 0.05, front + h * 0.04, w * 0.1, h * 0.92);

  // Headlights
  ctx.fillStyle = '#fff6c9';
  ctx.beginPath();
  ctx.roundRect(-noseW / 2 + 1, front + 1, noseW * 0.28, h * 0.07, 2);
  ctx.roundRect(noseW / 2 - noseW * 0.28 - 1, front + 1, noseW * 0.28, h * 0.07, 2);
  ctx.fill();

  // Taillights
  ctx.fillStyle = '#ff3d5a';
  ctx.beginPath();
  ctx.roundRect(-bodyW * 0.4, back - h * 0.06, bodyW * 0.22, h * 0.05, 2);
  ctx.roundRect(bodyW * 0.18, back - h * 0.06, bodyW * 0.22, h * 0.05, 2);
  ctx.fill();

  ctx.restore();
}
