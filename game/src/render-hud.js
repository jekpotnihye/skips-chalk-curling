// Heads-up display: per-end scoreboard with hammer, stones remaining, power meter
// with labelled weight zones, sweep stamina, the chalk ledger stamps, turn banner,
// end-scoring banner, help overlay, title and final result screens.

import { CHALK, FIELD, FONT, MATCH, PALETTE, POWER, TEAMS } from './config.js';
import { roundRect } from './render-sheet.js';

function panel(ctx, x, y, w, h, fill = PALETTE.panel) {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function text(ctx, value, x, y, size, colour = PALETTE.text, align = 'left', weight = 700) {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

function drawStonePips(ctx, x, y, team, remaining) {
  for (let i = 0; i < MATCH.stonesPerTeam; i++) {
    ctx.fillStyle = i < remaining ? TEAMS[team].stone : 'rgba(255,255,255,0.14)';
    ctx.beginPath();
    ctx.arc(x + i * 21, y, 8, 0, Math.PI * 2);
    ctx.fill();
    if (i < remaining) {
      ctx.fillStyle = TEAMS[team].handle;
      ctx.fillRect(x + i * 21 - 5, y - 1.6, 10, 3.2);
    }
  }
}

function drawLedgerStamps(ctx, x, y, stamps, steadyHand) {
  text(ctx, 'LEDGER', x, y - 13, 11, PALETTE.muted, 'left', 800);
  for (let i = 0; i < CHALK.stampsForSteadyHand; i++) {
    const cx = x + 14 + i * 34;
    ctx.save();
    ctx.translate(cx, y + 10);
    ctx.rotate(-0.12 + i * 0.1);
    ctx.strokeStyle = i < stamps ? PALETTE.gold : 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.stroke();
    if (i < stamps) text(ctx, '✓', 0, 1, 15, PALETTE.gold, 'center', 900);
    ctx.restore();
  }
  if (steadyHand) text(ctx, 'STEADY HAND', x + 112, y + 10, 13, PALETTE.gold, 'left', 900);
}

export function createHudRenderer() {
  function drawTopBar(ctx, state) {
    panel(ctx, 14, 10, FIELD.width - 28, 80);
    text(ctx, "THE SKIP'S CHALK", 32, 32, 21, PALETTE.text, 'left', 900);
    text(ctx, `End ${state.end} of ${MATCH.ends}${state.extraEnd ? ' · EXTRA END' : ''} · ${state.difficultyName}`,
      32, 60, 14, PALETTE.muted, 'left', 600);

    // Scoreboard grid: one column per end, totals at the right.
    const gridX = 492, colW = 52, rowY = [34, 64];
    text(ctx, 'END', gridX, 20, 10, PALETTE.muted, 'center', 800);
    for (let e = 0; e < Math.max(MATCH.ends, state.endScores.ember.length); e++) {
      const cx = gridX + 34 + e * colW;
      const current = e === state.end - 1;
      if (current) {
        ctx.fillStyle = 'rgba(232,210,122,0.16)';
        roundRect(ctx, cx - 23, 12, 46, 76, 8);
        ctx.fill();
      }
      text(ctx, String(e + 1), cx, 20, 11, current ? PALETTE.gold : PALETTE.muted, 'center', 800);
      const emberScore = state.endScores.ember[e];
      const slateScore = state.endScores.slate[e];
      text(ctx, emberScore === undefined ? '·' : String(emberScore), cx, rowY[0] + 4, 19,
        TEAMS.ember.text, 'center', 900);
      text(ctx, slateScore === undefined ? '·' : String(slateScore), cx, rowY[1] + 2, 19,
        TEAMS.slate.text, 'center', 900);
    }
    const totalX = gridX + 34 + Math.max(MATCH.ends, state.endScores.ember.length) * colW + 16;
    text(ctx, 'TOTAL', totalX, 20, 10, PALETTE.muted, 'center', 800);
    text(ctx, String(state.totals.ember), totalX, rowY[0] + 4, 24, TEAMS.ember.text, 'center', 900);
    text(ctx, String(state.totals.slate), totalX, rowY[1] + 2, 24, TEAMS.slate.text, 'center', 900);

    // Team rows with hammer marker and stones remaining.
    const rows = [
      { team: 'ember', y: rowY[0] + 4, label: 'EMBER (you)' },
      { team: 'slate', y: rowY[1] + 2, label: 'SLATE (AI skip)' },
    ];
    for (const row of rows) {
      const isTurn = state.turn === row.team && state.phase !== 'final';
      text(ctx, row.label, 238, row.y, 14, TEAMS[row.team].text, 'left', isTurn ? 900 : 700);
      if (state.hammer === row.team) {
        text(ctx, '🔨 HAMMER', 238 + ctx.measureText(row.label).width + 34, row.y, 12, PALETTE.gold, 'left', 900);
      }
    }
    drawStonePips(ctx, 980, rowY[0] + 4, 'ember', MATCH.stonesPerTeam - state.thrown.ember);
    drawStonePips(ctx, 980, rowY[1] + 2, 'slate', MATCH.stonesPerTeam - state.thrown.slate);
    text(ctx, 'STONES LEFT', 1118, rowY[0] + 4, 11, PALETTE.muted, 'left', 800);
    if (state.turn && !['banner','final','title'].includes(state.phase)) {
      text(ctx, `${TEAMS[state.turn].name} to throw`, 1246, 76, 13,
        TEAMS[state.turn].text, 'right', 900);
    }
  }

  function drawBottomBar(ctx, state) {
    panel(ctx, 14, 616, FIELD.width - 28, 94);
    // Turn / call message, large and readable.
    text(ctx, state.message, 32, 640, 19, PALETTE.text, 'left', 800);
    text(ctx, state.hint, 32, 668, 13.5, PALETTE.muted, 'left', 600);
    text(ctx, state.muted ? 'M unmute' : 'H help · R restart · M mute · 1/2/3 difficulty',
      32, 694, 12, PALETTE.muted, 'left', 600);

    drawLedgerStamps(ctx, 602, 652, state.ledger.stamps.ember, state.ledger.steadyHand.ember);
    text(ctx, `Slate stamps ${state.ledger.stamps.slate}/3`, 602, 694, 12, TEAMS.slate.text, 'left', 700);

    // Sweep stamina + live sweep effect readout.
    const stamX = 792, stamW = 164;
    text(ctx, 'SWEEP STAMINA', stamX, 632, 11, PALETTE.muted, 'left', 800);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    roundRect(ctx, stamX, 642, stamW, 14, 7); ctx.fill();
    ctx.fillStyle = state.sweep.stamina > 0.3 ? '#7fc7a8' : '#d95f43';
    if (state.sweep.stamina > 0.01) {
      roundRect(ctx, stamX, 642, stamW * state.sweep.stamina, 14, 7); ctx.fill();
    }
    if (state.phase === 'sliding') {
      text(ctx, `sweep +${state.sweep.extraMetres.toFixed(1)} m`, stamX, 674, 15, '#7fc7a8', 'left', 900);
    } else {
      text(ctx, 'hold + scrub to sweep', stamX, 674, 12.5, PALETTE.muted, 'left', 600);
    }

    drawPowerMeter(ctx, state);
    // Turn indicator buttons (Q/E).
    const turnX = 1186;
    text(ctx, 'TURN', turnX + 30, 632, 11, PALETTE.muted, 'center', 800);
    for (const [label, value, dx] of [['Q ↺', -1, 0], ['E ↻', 1, 62]]) {
      const active = state.turnDirection === value;
      ctx.fillStyle = active ? TEAMS.ember.stone : 'rgba(255,255,255,0.1)';
      roundRect(ctx, turnX + dx - 26, 644, 52, 34, 9); ctx.fill();
      text(ctx, label, turnX + dx, 662, 15, active ? '#fff' : PALETTE.muted, 'center', 900);
    }
    text(ctx, state.turnDirection === 1 ? 'in-turn' : 'out-turn', turnX + 31, 694, 12, PALETTE.muted, 'center', 700);
  }

  function drawPowerMeter(ctx, state) {
    const x = 978, y = 646, w = 166, h = 20;
    text(ctx, 'WEIGHT', x, 632, 11, PALETTE.muted, 'left', 800);
    const zoneColours = ['#7fa6ba', '#7fc7a8', '#e8d27a', '#d95f43'];
    POWER.zones.forEach((zone, i) => {
      ctx.fillStyle = zoneColours[i];
      ctx.globalAlpha = 0.32;
      ctx.fillRect(x + zone.from * w, y, (zone.to - zone.from) * w, h);
      ctx.globalAlpha = 1;
      text(ctx, zone.name, x + ((zone.from + zone.to) / 2) * w, y + h + 13, 10.5,
        zoneColours[i], 'center', 800);
    });
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.strokeRect(x, y, w, h);
    if (state.phase === 'power' || state.phase === 'aim') {
      const px = x + state.power * w;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px - 2.5, y - 5, 5, h + 10);
      ctx.beginPath();
      ctx.moveTo(px - 7, y - 12); ctx.lineTo(px + 7, y - 12); ctx.lineTo(px, y - 4);
      ctx.fill();
    }
  }

  function drawEndBanner(ctx, state) {
    const result = state.endResult;
    if (!result) return;
    ctx.fillStyle = 'rgba(16,22,28,0.55)';
    ctx.fillRect(0, 250, FIELD.width, 150);
    const headline = result.scorer
      ? `${TEAMS[result.scorer].name} scores ${result.points}!`
      : 'Blank end — hammer stays';
    text(ctx, `END ${state.end} COMPLETE`, FIELD.width / 2, 282, 17, PALETTE.gold, 'center', 900);
    text(ctx, headline, FIELD.width / 2, 322, 44,
      result.scorer ? TEAMS[result.scorer].text : PALETTE.text, 'center', 900);
    text(ctx, `Ember ${state.totals.ember} — ${state.totals.slate} Slate · gold rings mark the counting stones`,
      FIELD.width / 2, 362, 17, PALETTE.text, 'center', 700);
  }

  function drawTitle(ctx, state) {
    ctx.fillStyle = 'rgba(14,19,25,0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(ctx, 340, 150, 600, 400, 'rgba(24,33,42,0.96)');
    text(ctx, "THE SKIP'S CHALK", FIELD.width / 2, 212, 46, PALETTE.text, 'center', 900);
    text(ctx, 'Call your stone. Chalk the target, make the shot, stamp the ledger.',
      FIELD.width / 2, 254, 16.5, PALETTE.muted, 'center', 600);
    const lines = [
      '4 ends · 6 stones each · real curling scoring and hammer',
      'Aim with the mouse, Q/E for turn, hold Space or mouse for weight',
      'Scrub the brush to sweep — farther, straighter, trail on the ice',
      'Finish inside your chalk circle for a ledger stamp; 3 = Steady Hand',
      `Difficulty: ${state.difficultyName}  (1 Club · 2 Provincial · 3 National)`,
    ];
    lines.forEach((line, i) => text(ctx, line, FIELD.width / 2, 302 + i * 34, 15.5, PALETTE.text, 'center', 600));
    ctx.fillStyle = TEAMS.ember.stone;
    roundRect(ctx, FIELD.width / 2 - 150, 478, 300, 48, 12); ctx.fill();
    text(ctx, 'CLICK OR SPACE TO PLAY', FIELD.width / 2, 503, 18, '#ffffff', 'center', 900);
  }

  function drawHelp(ctx) {
    ctx.fillStyle = 'rgba(14,19,25,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(ctx, 300, 96, 680, 528, 'rgba(24,33,42,0.97)');
    text(ctx, 'HOW TO PLAY', FIELD.width / 2, 140, 32, PALETTE.text, 'center', 900);
    const rows = [
      ['Aim', 'Mouse, or ← → / A D for fine aim'],
      ['Turn', 'Q out-turn (curls up) · E in-turn (curls down)'],
      ['Weight', 'Hold Space / mouse, release in the Guard–Draw–Takeout zone'],
      ['Chalk', 'C then click (or right-click) to move your chalk circle'],
      ['Sweep', 'While your stone runs: hold mouse/Space and scrub, or S / Shift'],
      ['Scoring', 'Only the closest stone’s team scores, per stone inside the'],
      ['', 'opponent’s best. Outside the house never counts.'],
      ['Rules', 'Hog line, back line and free-guard-zone are enforced.'],
      ['Hammer', 'Last stone goes to the team that did not score. Blank = keep.'],
      ['Ledger', 'Finish in your chalk: stamp + full stamina. 3 stamps ='],
      ['', 'Steady Hand, an exact preview for your next delivery.'],
      ['Keys', 'H help · R restart · M mute · 1/2/3 difficulty'],
    ];
    rows.forEach(([key, value], i) => {
      text(ctx, key, 356, 190 + i * 34, 15, PALETTE.gold, 'left', 900);
      text(ctx, value, 452, 190 + i * 34, 15, PALETTE.text, 'left', 600);
    });
    text(ctx, 'Press H or click to close', FIELD.width / 2, 596, 14, PALETTE.muted, 'center', 700);
  }

  function drawFinal(ctx, state) {
    ctx.fillStyle = 'rgba(14,19,25,0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(ctx, 360, 150, 560, 420, 'rgba(24,33,42,0.96)');
    const winner = state.totals.ember > state.totals.slate ? 'ember' : 'slate';
    text(ctx, 'MATCH RESULT', FIELD.width / 2, 200, 17, PALETTE.gold, 'center', 900);
    text(ctx, `${TEAMS[winner].name} wins ${Math.max(state.totals.ember, state.totals.slate)}–${Math.min(state.totals.ember, state.totals.slate)}`,
      FIELD.width / 2, 246, 42, TEAMS[winner].text, 'center', 900);
    const ends = state.endScores.ember.length;
    for (let e = 0; e < ends; e++) {
      const cx = FIELD.width / 2 + (e - (ends - 1) / 2) * 74;
      text(ctx, `E${e + 1}`, cx, 308, 13, PALETTE.muted, 'center', 800);
      text(ctx, String(state.endScores.ember[e]), cx, 340, 26, TEAMS.ember.text, 'center', 900);
      text(ctx, String(state.endScores.slate[e]), cx, 378, 26, TEAMS.slate.text, 'center', 900);
    }
    text(ctx, `Ledger stamps — Ember ${state.ledger.stamps.ember} · Slate ${state.ledger.stamps.slate}`,
      FIELD.width / 2, 432, 15, PALETTE.muted, 'center', 700);
    ctx.fillStyle = TEAMS.ember.stone;
    roundRect(ctx, FIELD.width / 2 - 150, 472, 300, 48, 12); ctx.fill();
    text(ctx, 'PLAY AGAIN (R)', FIELD.width / 2, 497, 18, '#ffffff', 'center', 900);
  }

  return { drawTopBar, drawBottomBar, drawEndBanner, drawTitle, drawHelp, drawFinal };
}
