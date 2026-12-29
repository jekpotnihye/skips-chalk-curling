// The Skip's Chalk — boot, match state machine and the one loop.
// A 4-end curling match: Ember (you) against the Slate AI skip, 6 stones each per
// end, real scoring, hammer, hog-line and free-guard-zone rules, sweeping that
// changes the shot, and the chalk-ledger mechanic: call your stone, stamp the book.
//
// ?seed=N fixes delivery noise and AI choices. ?shot=cover|aim|sweep|scoring stages
// a real gameplay state for screenshots and sets window.__shotReady when painted.

import { DIFFICULTY, FIELD, MATCH, POWER, SHEET, STEP, TEAMS } from './config.js';
import { createRandom } from './random.js';
import {
  anyStoneMoving, createStone, distanceToButton, launchStone, simulateDelivery, stepStones, stoneSpeed,
} from './physics.js';
import { countEndScore, applyHogLineRule, enforceFreeGuardZone, nextHammer, snapshotGuards } from './scoring.js';
import {
  awardLedgerStamp, consumeSteadyHand, createChalkLedger, placeChalk, resetChalkForTurn, stoneFinishedInChalk,
} from './chalk-ledger.js';
import { createSweepState, feedBrushScrub, refillSweepStamina, resetSweepForDelivery, updateSweeping } from './sweeping.js';
import { chooseAiShot } from './ai-skip.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createSheetRenderer } from './render-sheet.js';
import { createHudRenderer } from './render-hud.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const random = createRandom(seed);

const canvas = document.getElementById('game');
canvas.width = FIELD.width;
canvas.height = FIELD.height;
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const sheetRenderer = createSheetRenderer();
const hud = createHudRenderer();
const audio = createAudio();
const input = createInput(canvas);

const state = {
  phase: 'title', // title | aim | power | sliding | ai | banner | final
  helpOpen: false,
  end: 1, extraEnd: false,
  hammer: 'ember', turn: 'ember',
  stones: [], thrown: { ember: 0, slate: 0 },
  endScores: { ember: [], slate: [] },
  totals: { ember: 0, slate: 0 },
  endResult: null,
  aimY: SHEET.houseY - 46, turnDirection: 1,
  power: 0.42, powerTime: 0, powerSource: null,
  chalkMode: false,
  ledger: createChalkLedger(),
  sweep: createSweepState(),
  deliveredStone: null, guardSnapshot: [], deliveryIndex: 0,
  aiShot: null, aiTimer: 0, bannerTimer: 0,
  difficulty: 'provincial', difficultyName: DIFFICULTY.provincial.name,
  message: 'Welcome to the sheet.', hint: '', muted: false,
  sparks: [], time: 0, lastStampMessage: '',
};

function announce(message) { statusEl.textContent = message; }
function opponentOf(team) { return team === 'ember' ? 'slate' : 'ember'; }
function totalThrown() { return state.thrown.ember + state.thrown.slate; }

function resetMatch() {
  state.end = 1; state.extraEnd = false;
  state.hammer = random.next() > 0.5 ? 'ember' : 'slate';
  state.endScores = { ember: [], slate: [] };
  state.totals = { ember: 0, slate: 0 };
  state.ledger = createChalkLedger();
  state.sweep = createSweepState();
  startEnd();
}

function startEnd() {
  state.stones = [];
  state.thrown = { ember: 0, slate: 0 };
  state.endResult = null;
  state.deliveredStone = null;
  startTurn();
}

function startTurn() {
  if (state.thrown.ember >= MATCH.stonesPerTeam && state.thrown.slate >= MATCH.stonesPerTeam) {
    finishEnd();
    return;
  }
  const firstThrower = opponentOf(state.hammer);
  state.turn = totalThrown() % 2 === 0 ? firstThrower : state.hammer;
  resetChalkForTurn(state.ledger, state.turn);
  state.chalkMode = false;
  state.power = 0.42;
  if (state.turn === 'ember') {
    state.phase = 'aim';
    state.aimY = SHEET.houseY - state.turnDirection * 46;
    state.message = `End ${state.end} — your stone${state.hammer === 'ember' && state.thrown.ember === MATCH.stonesPerTeam - 1 ? ', hammer in hand' : ''}. Call it in chalk.`;
    state.hint = 'Aim with mouse · Q/E turn · C chalk · hold Space/mouse for weight, release to deliver';
  } else {
    state.phase = 'ai';
    state.aiTimer = 1.15;
    const remaining = MATCH.stonesPerTeam * 2 - totalThrown();
    state.aiShot = chooseAiShot(state.stones, 'slate', totalThrown(), remaining, state.difficulty, random);
    placeChalk(state.ledger, 'slate', state.aiShot.targetX, state.aiShot.targetY);
    state.message = state.aiShot.call;
    state.hint = 'Slate skip has chalked the call — watch the sweepers work.';
  }
  announce(state.message);
}

function aimAngle() {
  return Math.atan2(state.aimY - SHEET.centreY, SHEET.houseX - SHEET.hackX);
}

function powerToSpeed(power) {
  return POWER.minSpeed + power * (POWER.maxSpeed - POWER.minSpeed);
}

function throwStone(team, angle, speed, turn) {
  state.guardSnapshot = snapshotGuards(state.stones, opponentOf(team));
  state.deliveryIndex = totalThrown() + 1;
  const stone = createStone(team, SHEET.hackX, SHEET.centreY);
  launchStone(stone, angle, speed, turn);
  state.stones.push(stone);
  state.deliveredStone = stone;
  state.phase = 'sliding';
  resetSweepForDelivery(state.sweep);
  audio.release();
  state.message = team === 'ember' ? 'Stone away — sweep it home!' : 'Slate stone running…';
  state.hint = team === 'ember'
    ? 'Hold mouse/Space and scrub, or S/Shift, to sweep: farther and straighter'
    : 'The Slate sweepers are on it.';
}

function throwPlayerStone() {
  const exact = consumeSteadyHand(state.ledger, 'ember');
  const angle = aimAngle() + (exact ? 0 : random.gaussian() * 0.0024);
  const speed = powerToSpeed(state.power) * (exact ? 1 : 1 + random.gaussian() * 0.011);
  if (exact) state.lastStampMessage = 'Steady Hand — exact delivery.';
  throwStone('ember', angle, speed, state.turnDirection);
}

function settleDelivery() {
  const stone = state.deliveredStone;
  const team = stone.team;
  audio.setRumble(0, false);
  let note = '';
  if (applyHogLineRule(stone)) {
    note = 'Hogged — short of the hog line, stone removed.';
    audio.violation();
  }
  if (enforceFreeGuardZone(state.stones, stone, state.guardSnapshot, state.deliveryIndex)) {
    note = 'Free guard zone! Guard restored, delivered stone removed.';
    audio.violation();
  }
  state.thrown[team] += 1;
  state.deliveredStone = null;

  if (!stone.removed && stoneFinishedInChalk(state.ledger, stone)) {
    const { steadyHandEarned } = awardLedgerStamp(state.ledger, team);
    refillSweepStamina(state.sweep);
    audio.ledgerStamp();
    note = `${TEAMS[team].name} called it — ledger stamp! Stamina refilled.`;
    if (steadyHandEarned) {
      note += ' STEADY HAND earned!';
      audio.steadyHand();
    }
  }
  if (note) state.lastStampMessage = note;
  if (state.thrown.ember >= MATCH.stonesPerTeam && state.thrown.slate >= MATCH.stonesPerTeam) {
    finishEnd(note);
  } else {
    startTurn();
    if (note) state.message = `${note} ${state.message}`;
  }
}

function finishEnd(note = '') {
  const result = countEndScore(state.stones);
  state.endResult = result;
  state.endScores.ember.push(result.scorer === 'ember' ? result.points : 0);
  state.endScores.slate.push(result.scorer === 'slate' ? result.points : 0);
  state.totals.ember += result.scorer === 'ember' ? result.points : 0;
  state.totals.slate += result.scorer === 'slate' ? result.points : 0;
  state.phase = 'banner';
  state.bannerTimer = 3.8;
  state.message = note || (result.scorer
    ? `${TEAMS[result.scorer].name} scores ${result.points} in end ${state.end}.`
    : `Blank end ${state.end} — hammer stays with ${TEAMS[state.hammer].name}.`);
  state.hint = 'Counting stones are ringed in gold.';
  audio.endScored(result.points);
  announce(state.message);
}

function advanceAfterBanner() {
  const matchDone = state.end >= MATCH.ends && state.totals.ember !== state.totals.slate;
  if (matchDone) {
    state.phase = 'final';
    state.turn = null;
    state.message = 'Match complete.';
    state.hint = 'Press R to play again.';
    return;
  }
  state.hammer = nextHammer(state.hammer, state.endResult);
  state.end += 1;
  state.extraEnd = state.end > MATCH.ends;
  startEnd();
}

function handleInput(dt) {
  const click = input.takeClick();
  const released = input.takeReleased();
  if (input.state.anyGesture) audio.unlock();

  if (input.wasPressed('m')) { state.muted = audio.toggleMute(); }
  if (input.wasPressed('h')) state.helpOpen = !state.helpOpen;
  if (input.wasPressed('1')) setDifficulty('club');
  if (input.wasPressed('2')) setDifficulty('provincial');
  if (input.wasPressed('3')) setDifficulty('national');
  if (input.wasPressed('r') && state.phase !== 'title') { resetMatch(); return; }

  if (state.helpOpen) {
    if (click) state.helpOpen = false;
    return;
  }

  if (state.phase === 'title') {
    if (click || input.wasPressed('space', 'enter')) { audio.uiClick(); resetMatch(); }
    return;
  }
  if (state.phase === 'final') {
    if (click || input.wasPressed('space', 'enter')) resetMatch();
    return;
  }
  if (state.phase === 'banner') {
    if (click || input.wasPressed('space')) advanceAfterBanner();
    return;
  }

  if (state.phase === 'aim') {
    // Mouse aim: the aim point rides the house column; arrows give fine control.
    if (input.state.mouseY > 90 && input.state.mouseY < 630) state.aimY = input.state.mouseY;
    const fine = (input.isDown('arrowdown', 'd', 'arrowright') ? 1 : 0)
      - (input.isDown('arrowup', 'a', 'arrowleft') ? 1 : 0);
    state.aimY = Math.max(SHEET.top + 24, Math.min(SHEET.bottom - 24, state.aimY + fine * 130 * dt));
    if (input.wasPressed('q')) { state.turnDirection = -1; audio.uiClick(); }
    if (input.wasPressed('e')) { state.turnDirection = 1; audio.uiClick(); }
    if (input.wasPressed('c')) {
      state.chalkMode = !state.chalkMode;
      state.hint = state.chalkMode ? 'Chalk mode: click the ice to place your circle' : state.hint;
    }
    if (click) {
      if (click.button === 2 || state.chalkMode) {
        placeChalk(state.ledger, 'ember', click.x, click.y);
        state.chalkMode = false;
        audio.chalkMark();
        state.hint = 'Chalk placed. Finish inside it for a ledger stamp.';
      } else if (click.y > 640 && click.x > 1150) {
        state.turnDirection = click.x < 1216 ? -1 : 1; // Q/E buttons
        audio.uiClick();
      } else {
        state.phase = 'power';
        state.powerTime = 0;
        state.powerSource = 'mouse';
      }
    } else if (input.wasPressed('space')) {
      state.phase = 'power';
      state.powerTime = 0;
      state.powerSource = 'space';
    }
  } else if (state.phase === 'power') {
    state.powerTime += dt;
    const cycle = (state.powerTime / POWER.sweepSeconds) % 2;
    state.power = cycle < 1 ? cycle : 2 - cycle;
    const done = (state.powerSource === 'mouse' && released && !input.state.mouseDown)
      || (state.powerSource === 'space' && released && !input.isDown('space'));
    if (done) throwPlayerStone();
  }
}

function setDifficulty(id) {
  state.difficulty = id;
  state.difficultyName = DIFFICULTY[id].name;
  state.hint = `Difficulty: ${state.difficultyName} (Slate skip)`;
}

function update(dt) {
  state.time += dt;
  handleInput(dt);
  for (const spark of state.sparks) spark.life -= dt;
  state.sparks = state.sparks.filter((s) => s.life > 0);

  if (state.phase === 'ai') {
    state.aiTimer -= dt;
    if (state.aiTimer <= 0 && state.aiShot) {
      throwStone('slate', state.aiShot.angle, state.aiShot.speed, state.aiShot.turn);
      state.aiShot = null;
    }
  } else if (state.phase === 'sliding') {
    const stone = state.deliveredStone;
    const playerSweeping = stone && stone.team === 'ember'
      && (input.state.mouseDown || input.isDown('space', 's', 'shift'));
    if (playerSweeping) {
      feedBrushScrub(state.sweep, input.state.mouseX, input.state.mouseY, input.takeMouseMoved());
    }
    const aiSweeping = stone && stone.team === 'slate' && stoneSpeed(stone) < 240;
    const effort = updateSweeping(state.sweep, dt, stone, playerSweeping, aiSweeping, state.time);
    const events = stepStones(state.stones, dt, stone ? { stoneId: stone.id, effort } : null);
    for (const event of events) {
      audio.stoneClick(event.strength);
      state.sparks.push({ x: event.x, y: event.y, life: 0.4, seed: random.next() * 6 });
    }
    if (stone) audio.setRumble(Math.min(1, stoneSpeed(stone) / 380), effort > 0.1);
    if (!anyStoneMoving(state.stones)) settleDelivery();
  } else if (state.phase === 'banner') {
    state.bannerTimer -= dt;
    if (state.bannerTimer <= 0) advanceAfterBanner();
  } else {
    // Trails keep fading between deliveries.
    updateSweeping(state.sweep, dt, null, false, false, state.time);
  }
  input.endFrame();
}

function draw() {
  sheetRenderer.drawSheet(ctx);
  sheetRenderer.drawBrushTrail(ctx, state.sweep.trail);
  if (state.phase !== 'title') sheetRenderer.drawChalkCircle(ctx, state.ledger.chalk, state.time);

  if (state.phase === 'aim' || state.phase === 'power') {
    const exact = state.ledger.steadyHand.ember;
    const preview = simulateDelivery(
      state.stones, 'ember', aimAngle(), powerToSpeed(state.power), state.turnDirection,
      exact ? 1 : 0.985,
    );
    sheetRenderer.drawAimPreview(ctx, preview.path, exact);
  }

  const counting = state.phase === 'banner' && state.endResult
    ? new Set(state.endResult.countingIds) : new Set();
  for (const stone of state.stones) {
    if (!stone.removed) sheetRenderer.drawStone(ctx, stone, counting.has(stone.id), state.time);
  }
  // The stone about to be delivered waits in the hack.
  if (state.phase === 'aim' || state.phase === 'power' || state.phase === 'ai') {
    const waiting = createStone(state.turn, SHEET.hackX, SHEET.centreY);
    waiting.angle = state.turnDirection * 0.5;
    sheetRenderer.drawStone(ctx, waiting, false, state.time);
  }
  if (state.deliveredStone) {
    sheetRenderer.drawBrush(ctx, state.sweep, state.deliveredStone.team);
  }
  sheetRenderer.drawCollisionSparks(ctx, state.sparks);

  hud.drawTopBar(ctx, state);
  hud.drawBottomBar(ctx, state);
  if (state.phase === 'banner') hud.drawEndBanner(ctx, state);
  if (state.phase === 'title') hud.drawTitle(ctx, state);
  if (state.phase === 'final') hud.drawFinal(ctx, state);
  if (state.helpOpen) hud.drawHelp(ctx);
}

// Machine-readable state for playtesting and screen-reader tooling.
window.render_game_to_text = function renderGameToText() {
  const live = state.stones.filter((s) => !s.removed);
  const nearest = live.length
    ? live.reduce((a, b) => (distanceToButton(a) < distanceToButton(b) ? a : b)) : null;
  return JSON.stringify({
    game: "The Skip's Chalk",
    phase: state.phase, end: state.end, extraEnd: state.extraEnd,
    hammer: state.hammer, turn: state.turn,
    totals: state.totals, endScores: state.endScores,
    thrown: state.thrown, stonesOnSheet: live.length,
    nearestToButton: nearest ? { team: nearest.team, distance: Math.round(distanceToButton(nearest)) } : null,
    chalk: state.ledger.chalk, stamps: state.ledger.stamps,
    steadyHand: state.ledger.steadyHand,
    power: Number(state.power.toFixed(3)), turnDirection: state.turnDirection,
    sweepStamina: Number(state.sweep.stamina.toFixed(3)),
    sweepExtraMetres: Number(state.sweep.extraMetres.toFixed(2)),
    difficulty: state.difficulty, message: state.message,
    stones: live.map((s) => ({
      team: s.team, x: Math.round(s.x), y: Math.round(s.y), moving: s.moving,
    })),
  });
};
window.__skipsChalk = state;

if (shotName) {
  stageShot(shotName, state);
  let painted = 0;
  const paint = () => {
    draw();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  };
  requestAnimationFrame(paint);
} else {
  let accumulator = 0;
  let last = performance.now();
  const frame = (now) => {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, 0.25);
    last = now;
    while (accumulator >= STEP) {
      update(STEP);
      accumulator -= STEP;
    }
    draw();
  };
  announce("The Skip's Chalk. Click or press Space to play.");
  requestAnimationFrame(frame);
}
