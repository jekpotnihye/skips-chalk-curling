// Screenshot staging (?shot=cover|aim|sweep|scoring&seed=N). Each preset builds a
// real mid-match state — stones, chalk, brush trail, scoreboard — through the same
// state the game itself uses, so screenshots show genuine gameplay, never a mock-up.

import { SHEET } from './config.js';
import { createStone } from './physics.js';
import { placeChalk } from './chalk-ledger.js';

function place(state, team, x, y, angle = 0.6) {
  const stone = createStone(team, x, y);
  stone.angle = angle;
  stone.delivered = true;
  state.stones.push(stone);
  return stone;
}

// A polished brush trail arcing along a delivered stone's path into the house.
function layBrushTrail(state, fromX, fromY, toX, toY, bend) {
  const segments = 46;
  for (let i = 0; i < segments; i++) {
    const t = i / (segments - 1);
    const x = fromX + (toX - fromX) * t;
    const y = fromY + (toY - fromY) * t + Math.sin(t * Math.PI) * bend;
    state.sweep.trail.push({
      x, y,
      angle: Math.atan2(toY - fromY, toX - fromX),
      life: 2.2 + t * 4.6, // fresher (brighter) near the stone
      width: 24,
    });
  }
}

function baseMatchState(state, end, emberEnds, slateEnds) {
  state.end = end;
  state.endScores = { ember: emberEnds, slate: slateEnds };
  state.totals = {
    ember: emberEnds.reduce((a, b) => a + b, 0),
    slate: slateEnds.reduce((a, b) => a + b, 0),
  };
  state.stones = [];
  state.sweep.trail = [];
  state.time = 12.4;
}

export function stageShot(name, state) {
  if (name === 'cover') {
    // Mid end 3: a crowded house, guards up, fresh brush trail, chalk called,
    // Ember to throw with the hammer, ledger two stamps deep.
    baseMatchState(state, 3, [2, 0], [0, 1]);
    state.hammer = 'ember';
    state.turn = 'ember';
    state.phase = 'aim';
    state.thrown = { ember: 3, slate: 4 };
    state.power = 0.42;
    state.turnDirection = 1;
    state.aimY = SHEET.houseY - 46;
    place(state, 'ember', SHEET.houseX - 8, SHEET.houseY + 26, 0.9);   // shot stone
    place(state, 'slate', SHEET.houseX + 38, SHEET.houseY - 30, 2.1);
    place(state, 'ember', SHEET.houseX - 66, SHEET.houseY - 52, 1.7);
    place(state, 'slate', SHEET.houseX + 84, SHEET.houseY + 58, 0.2);
    place(state, 'ember', SHEET.houseX - 118, SHEET.houseY + 74, 2.8);
    place(state, 'slate', SHEET.houseX - 40, SHEET.houseY + 96, 1.2);
    place(state, 'ember', SHEET.hogLineX + 128, SHEET.centreY - 96, 0.4); // centre guard
    place(state, 'slate', SHEET.hogLineX + 196, SHEET.centreY + 88, 2.4); // corner guard
    layBrushTrail(state, 560, 452, SHEET.houseX - 30, SHEET.houseY + 34, -52);
    placeChalk(state.ledger, 'ember', SHEET.houseX, SHEET.houseY);
    state.ledger.stamps.ember = 2;
    state.ledger.stamps.slate = 1;
    state.sweep.stamina = 0.82;
    state.message = 'End 3 — your stone, hammer in hand.';
    state.hint = 'Aim with mouse · Q/E turn · hold Space for weight · scrub to sweep';
  } else if (name === 'aim') {
    // Aiming a draw: dashed curl preview, chalk on the button, weight meter live.
    baseMatchState(state, 2, [1], [0]);
    state.hammer = 'slate';
    state.turn = 'ember';
    state.phase = 'power';
    state.thrown = { ember: 2, slate: 3 };
    state.power = 0.43;
    state.turnDirection = -1;
    state.aimY = SHEET.houseY + 46;
    place(state, 'slate', SHEET.houseX + 24, SHEET.houseY - 18, 1.9);
    place(state, 'ember', SHEET.houseX - 58, SHEET.houseY + 44, 0.7);
    place(state, 'slate', SHEET.hogLineX + 96, SHEET.centreY - 92, 2.6);
    layBrushTrail(state, 640, 300, SHEET.houseX - 84, SHEET.houseY + 52, 34);
    placeChalk(state.ledger, 'ember', SHEET.houseX, SHEET.houseY);
    state.ledger.stamps.ember = 1;
    state.sweep.stamina = 0.94;
    state.message = 'Draw weight — release in the green.';
    state.hint = 'Out-turn set (Q) · chalk called on the button · preview shows the curl';
  } else if (name === 'sweep') {
    // A stone running hot with the brush on it: long trail, stamina draining.
    baseMatchState(state, 2, [0], [2]);
    state.hammer = 'ember';
    state.turn = 'ember';
    state.phase = 'sliding';
    state.thrown = { ember: 2, slate: 3 };
    state.power = 0.46;
    place(state, 'slate', SHEET.houseX - 16, SHEET.houseY + 20, 2.2);
    place(state, 'ember', SHEET.houseX + 62, SHEET.houseY - 48, 0.5);
    place(state, 'slate', SHEET.hogLineX + 110, SHEET.centreY - 70, 1.4);
    const running = place(state, 'ember', 828, 402, 1.1);
    running.moving = true;
    running.vx = 168; running.vy = -22;
    state.deliveredStone = running;
    layBrushTrail(state, 430, 470, 806, 406, -38);
    state.sweep.brushVisible = true;
    state.sweep.brushX = 868;
    state.sweep.brushY = 392;
    state.sweep.brushAngle = -0.12;
    state.sweep.stamina = 0.56;
    state.sweep.extraMetres = 2.4;
    state.sweep.effort = 0.9;
    placeChalk(state.ledger, 'ember', SHEET.houseX - 30, SHEET.houseY + 10);
    state.ledger.stamps.ember = 2;
    state.message = 'Stone away — sweep it home!';
    state.hint = 'Hold mouse/Space and scrub, or S/Shift, to sweep: farther and straighter';
  } else if (name === 'scoring') {
    // End complete: counting stones ringed in gold under the scoring banner.
    baseMatchState(state, 2, [1, 2], [0, 0]);
    state.hammer = 'slate';
    state.turn = 'ember';
    state.phase = 'banner';
    state.thrown = { ember: 6, slate: 6 };
    const shot1 = place(state, 'ember', SHEET.houseX - 6, SHEET.houseY + 14, 0.8);
    const shot2 = place(state, 'ember', SHEET.houseX + 34, SHEET.houseY - 26, 2.0);
    place(state, 'slate', SHEET.houseX + 78, SHEET.houseY + 44, 1.1);
    place(state, 'ember', SHEET.houseX - 92, SHEET.houseY - 60, 2.9);
    place(state, 'slate', SHEET.houseX - 128, SHEET.houseY + 66, 0.3);
    place(state, 'ember', SHEET.hogLineX + 150, SHEET.centreY - 20, 1.6);
    layBrushTrail(state, 600, 440, SHEET.houseX - 40, SHEET.houseY + 26, -44);
    placeChalk(state.ledger, 'ember', SHEET.houseX, SHEET.houseY);
    state.ledger.stamps.ember = 2;
    state.ledger.stamps.slate = 1;
    state.sweep.stamina = 0.7;
    state.endResult = { scorer: 'ember', points: 2, countingIds: [shot1.id, shot2.id] };
    state.message = 'Ember scores 2 in end 2.';
    state.hint = 'Counting stones are ringed in gold.';
  } else {
    state.phase = 'title';
  }
}
