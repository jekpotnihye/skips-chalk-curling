// Rendering the sheet itself: dark wooden boards, pebbled blue-pale ice, the house
// rings, hog/tee/back lines, brush trails, the chalk circle, aim preview, stones
// with rotating handles, and the sweeping brush. All procedural canvas drawing.

import { CHALK, FIELD, PALETTE, SHEET, STONE, TEAMS } from './config.js';
import { createRandom } from './random.js';

// Pre-rendered pebbled ice so the texture is rich but costs one drawImage per frame.
function buildIceTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  const ctx = canvas.getContext('2d');
  const random = createRandom(20261228);

  // Wooden boards around the sheet.
  ctx.fillStyle = PALETTE.boardsDark;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  for (let y = 0; y < FIELD.height; y += 46) {
    ctx.fillStyle = (y / 46) % 2 ? PALETTE.boards : '#33271d';
    ctx.fillRect(0, y, FIELD.width, 44);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(0, y + 44, FIELD.width, 2);
    for (let i = 0; i < 26; i++) { // grain streaks
      ctx.fillStyle = `rgba(0,0,0,${0.05 + random.next() * 0.1})`;
      const gy = y + 4 + random.next() * 38;
      ctx.fillRect(random.next() * FIELD.width, gy, 40 + random.next() * 160, 1.4);
    }
  }

  // The ice sheet with a soft lengthwise gradient and worn centre lane.
  const grad = ctx.createLinearGradient(SHEET.left, 0, SHEET.right, 0);
  grad.addColorStop(0, '#d3e4ee');
  grad.addColorStop(0.45, PALETTE.ice);
  grad.addColorStop(1, '#e6f0f4');
  ctx.fillStyle = grad;
  roundRect(ctx, SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 14);
  ctx.fill();
  ctx.save();
  roundRect(ctx, SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 14);
  ctx.clip();

  const lane = ctx.createLinearGradient(0, SHEET.top, 0, SHEET.bottom);
  lane.addColorStop(0, 'rgba(127,166,186,0.20)');
  lane.addColorStop(0.5, 'rgba(255,255,255,0.10)');
  lane.addColorStop(1, 'rgba(127,166,186,0.20)');
  ctx.fillStyle = lane;
  ctx.fillRect(SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top);

  // Pebble: thousands of tiny frozen droplets catching the light.
  for (let i = 0; i < 3400; i++) {
    const x = SHEET.left + random.next() * (SHEET.right - SHEET.left);
    const y = SHEET.top + random.next() * (SHEET.bottom - SHEET.top);
    const r = 0.7 + random.next() * 1.7;
    ctx.fillStyle = random.next() > 0.5 ? 'rgba(255,255,255,0.34)' : 'rgba(140,175,196,0.28)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Faint skate scratches along the running lane.
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 90; i++) {
    const y = SHEET.centreY + (random.next() - 0.5) * 300;
    const x = SHEET.left + random.next() * 900;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 60 + random.next() * 220, y + (random.next() - 0.5) * 14);
    ctx.stroke();
  }
  ctx.restore();


  // Faint under-ice club logo and hack label dress the delivery end of the sheet.
  ctx.save();
  ctx.strokeStyle = 'rgba(90,130,155,0.20)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(430, SHEET.centreY, 96, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(430, SHEET.centreY, 64, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(62,94,114,0.20)';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText("THE SKIP'S", 430, SHEET.centreY - 8);
  ctx.fillText('CHALK', 430, SHEET.centreY + 28);
  ctx.fillStyle = 'rgba(62,94,114,0.85)';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('HACK', SHEET.hackX, SHEET.centreY + 62);
  ctx.restore();

  drawHouseAndLines(ctx);
  // Sheet edge highlight.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  roundRect(ctx, SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 14);
  ctx.stroke();
  return canvas;
}

function drawHouseAndLines(ctx) {
  const { houseX, houseY, ringRadii } = SHEET;
  // House rings: slate-blue 12-foot, white 8-foot, blue 4-foot, chalk-gold button.
  const ringColours = [PALETTE.ringOuter, PALETTE.ringMid, PALETTE.ringInner];
  ringRadii.forEach((radius, i) => {
    ctx.fillStyle = ringColours[i];
    ctx.beginPath();
    ctx.arc(houseX, houseY, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(70,105,125,0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
  });
  ctx.fillStyle = PALETTE.button;
  ctx.beginPath();
  ctx.arc(houseX, houseY, SHEET.buttonRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,95,30,0.7)';
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.rect(SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top);
  ctx.clip();
  // Centre line the length of the sheet.
  ctx.strokeStyle = 'rgba(90,130,155,0.5)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(SHEET.left + 6, SHEET.centreY);
  ctx.lineTo(SHEET.right - 6, SHEET.centreY);
  ctx.stroke();
  ctx.setLineDash([]);
  // Hog line (brick), tee line and back line.
  line(ctx, SHEET.hogLineX, PALETTE.hogLine, 5);
  line(ctx, SHEET.teeLineX, 'rgba(90,130,155,0.75)', 3);
  line(ctx, SHEET.backLineX, 'rgba(90,130,155,0.75)', 3);
  // Hack: two dark footholds at the delivery end.
  ctx.fillStyle = '#46586a';
  roundRect(ctx, SHEET.hackX - 26, SHEET.centreY - 30, 34, 13, 5); ctx.fill();
  roundRect(ctx, SHEET.hackX - 26, SHEET.centreY + 17, 34, 13, 5); ctx.fill();
  ctx.restore();

  // Small ice labels so the sheet reads at thumbnail size.
  ctx.fillStyle = 'rgba(62,94,114,0.85)';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOG LINE', SHEET.hogLineX, SHEET.top + 20);
  ctx.fillText('FREE GUARD ZONE', (SHEET.hogLineX + SHEET.teeLineX) / 2, SHEET.bottom - 12);
  ctx.fillText('HOUSE', houseX, houseY - SHEET.houseRadius - 8);
}

function line(ctx, x, colour, width) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x, SHEET.top + 4);
  ctx.lineTo(x, SHEET.bottom - 4);
  ctx.stroke();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createSheetRenderer() {
  const iceTexture = buildIceTexture();


  function drawBrushTrail(ctx, trail) {
    // Polished streaks: bright, slightly blue, fading with age.
    for (const seg of trail) {
      const alpha = Math.min(0.5, seg.life / 7) * 0.85;
      ctx.save();
      ctx.translate(seg.x, seg.y);
      ctx.rotate(seg.angle);
      const grad = ctx.createLinearGradient(-26, 0, 26, 0);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.5, `rgba(255,255,255,${alpha})`);
      grad.addColorStop(1, 'rgba(190,225,245,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, 0, 30, seg.width / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawChalkCircle(ctx, chalk, time) {
    if (!chalk.placed) return;
    const pulse = 1 + Math.sin(time * 3) * 0.02;
    ctx.save();
    ctx.strokeStyle = PALETTE.chalkGlow;
    ctx.lineWidth = 5;
    ctx.setLineDash([13, 7]);
    ctx.shadowColor = 'rgba(232,210,122,0.9)';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(chalk.x, chalk.y, CHALK.radius * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,246,216,0.95)';
    ctx.lineWidth = 3;
    for (const a of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
      ctx.beginPath();
      ctx.moveTo(chalk.x + Math.cos(a) * (CHALK.radius - 7), chalk.y + Math.sin(a) * (CHALK.radius - 7));
      ctx.lineTo(chalk.x + Math.cos(a) * (CHALK.radius + 7), chalk.y + Math.sin(a) * (CHALK.radius + 7));
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(122,95,25,0.95)';
    ctx.font = '800 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CHALK', chalk.x, chalk.y - CHALK.radius - 9);
    ctx.restore();
  }

  function drawAimPreview(ctx, path, exact) {
    if (!path || path.length < 2) return;
    ctx.save();
    ctx.strokeStyle = exact ? 'rgba(46,139,139,0.95)' : 'rgba(70,105,125,0.75)';
    ctx.lineWidth = exact ? 3.4 : 2.6;
    ctx.setLineDash([9, 8]);
    ctx.beginPath();
    ctx.moveTo(path[0].x, path[0].y);
    for (const p of path) ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.setLineDash([]);
    const end = path[path.length - 1];
    ctx.strokeStyle = exact ? '#2e8b8b' : 'rgba(70,105,125,0.9)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(end.x, end.y, STONE.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(end.x - 6, end.y); ctx.lineTo(end.x + 6, end.y);
    ctx.moveTo(end.x, end.y - 6); ctx.lineTo(end.x, end.y + 6);
    ctx.stroke();
    ctx.restore();
  }

  function drawStone(ctx, stone, highlighted, time) {
    const team = TEAMS[stone.team];
    ctx.save();
    ctx.fillStyle = 'rgba(40,70,90,0.28)';
    ctx.beginPath();
    ctx.ellipse(stone.x + 3, stone.y + 5, STONE.radius, STONE.radius * 0.88, 0, 0, Math.PI * 2);
    ctx.fill();
    if (highlighted) {
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 3.5;
      ctx.shadowColor = 'rgba(232,210,122,0.95)';
      ctx.shadowBlur = 14 + Math.sin(time * 6) * 5;
      ctx.beginPath();
      ctx.arc(stone.x, stone.y, STONE.radius + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
    const body = ctx.createRadialGradient(stone.x - 6, stone.y - 7, 3, stone.x, stone.y, STONE.radius);
    body.addColorStop(0, '#f4f7f8');
    body.addColorStop(0.55, '#c3ced4');
    body.addColorStop(1, '#7e8f99');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(stone.x, stone.y, STONE.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(60,80,95,0.8)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(stone.x, stone.y, STONE.radius - 3.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = team.stone;
    ctx.beginPath();
    ctx.arc(stone.x, stone.y, STONE.radius * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = team.stoneDark;
    ctx.beginPath();
    ctx.arc(stone.x, stone.y, STONE.radius * 0.62, Math.PI * 0.15, Math.PI * 0.85);
    ctx.lineTo(stone.x, stone.y);
    ctx.fill();
    ctx.translate(stone.x, stone.y);
    ctx.rotate(stone.angle);
    ctx.fillStyle = team.handle;
    roundRect(ctx, -11, -3.4, 22, 6.8, 3.4);
    ctx.fill();
    ctx.strokeStyle = 'rgba(60,40,25,0.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#5a4632';
    ctx.beginPath();
    ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBrush(ctx, sweep, team) {
    if (!sweep.brushVisible) return;
    ctx.save();
    ctx.translate(sweep.brushX, sweep.brushY);
    ctx.rotate(sweep.brushAngle);
    // Long handle trailing up-back to the sweeper, with a grip knob.
    ctx.strokeStyle = '#7a5a3c';
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -4);
    ctx.lineTo(-78, -58);
    ctx.stroke();
    ctx.fillStyle = '#4c3826';
    ctx.beginPath();
    ctx.arc(-80, -60, 6, 0, Math.PI * 2);
    ctx.fill();
    // Brush head across the stone's path, bristles scrubbing the ice ahead.
    ctx.fillStyle = TEAMS[team].stoneDark;
    roundRect(ctx, -10, -24, 20, 48, 6);
    ctx.fill();
    ctx.fillStyle = TEAMS[team].stone;
    roundRect(ctx, -10, -24, 20, 12, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(245,230,195,0.95)';
    ctx.lineWidth = 2.2;
    for (let i = -20; i <= 20; i += 5) {
      ctx.beginPath();
      ctx.moveTo(10, i);
      ctx.lineTo(21, i + (i > 0 ? 4 : -4));
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawCollisionSparks(ctx, sparks) {
    for (const spark of sparks) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, spark.life * 2.4);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + spark.seed;
        const r = 8 + (0.4 - spark.life) * 46;
        ctx.beginPath();
        ctx.moveTo(spark.x + Math.cos(a) * 5, spark.y + Math.sin(a) * 5);
        ctx.lineTo(spark.x + Math.cos(a) * r, spark.y + Math.sin(a) * r);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  return {
    drawSheet(ctx) { ctx.drawImage(iceTexture, 0, 0); },
    drawBrushTrail, drawChalkCircle, drawAimPreview, drawStone, drawBrush, drawCollisionSparks,
  };
}
