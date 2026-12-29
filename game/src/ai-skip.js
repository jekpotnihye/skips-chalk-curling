// The Slate skip: a simulating AI. For each turn it builds candidate shots — draw to
// the button, centre guard, takeout of the opponent's best stone, freeze onto it,
// draw to the side of the house — runs each through the real physics on a cloned
// sheet, scores the resting position, and calls the best. Difficulty sets how many
// candidates it considers and how much execution noise its thrower adds.

import { DIFFICULTY, MATCH, SHEET } from './config.js';
import { distanceToButton, isGuardStone, simulateDelivery, speedForDistance } from './physics.js';
import { bestStoneOf, countEndScore, liveStones, stonesInHouse } from './scoring.js';

function aimAngleAt(x, y) {
  return Math.atan2(y - SHEET.centreY, x - SHEET.hackX);
}

// Curl bends a draw sideways late; aim off-line against the turn to compensate.
function drawCandidate(label, targetX, targetY, turn, speedScale = 1) {
  const curlCompensation = -turn * 46;
  return {
    label, turn, targetX, targetY,
    angle: aimAngleAt(targetX, targetY + curlCompensation),
    speed: speedForDistance(Math.hypot(targetX - SHEET.hackX, targetY - SHEET.centreY)) * speedScale,
  };
}

export function buildCandidateShots(stones, team, stonesThrownThisEnd) {
  const opponent = team === 'ember' ? 'slate' : 'ember';
  const candidates = [];
  const oppBest = bestStoneOf(stones, opponent);
  const myBest = bestStoneOf(stones, team);
  const earlyEnd = stonesThrownThisEnd < MATCH.freeGuardStones;

  candidates.push(drawCandidate('draw to the button', SHEET.houseX, SHEET.houseY, 1));
  candidates.push(drawCandidate('draw to the button', SHEET.houseX, SHEET.houseY, -1));
  candidates.push(drawCandidate('draw top of the house', SHEET.houseX - 62, SHEET.houseY - 58, -1));
  candidates.push(drawCandidate('draw top of the house', SHEET.houseX - 62, SHEET.houseY + 58, 1));
  candidates.push(drawCandidate('centre guard', SHEET.hogLineX + 118, SHEET.centreY, 1));
  candidates.push(drawCandidate('corner guard', SHEET.hogLineX + 150, SHEET.centreY - 96, -1));
  candidates.push(drawCandidate('corner guard', SHEET.hogLineX + 150, SHEET.centreY + 96, 1));

  if (oppBest) {
    // Takeout: hit weight straight at the opponent's counting stone.
    candidates.push({
      label: 'takeout', turn: oppBest.y > SHEET.centreY ? -1 : 1,
      targetX: oppBest.x, targetY: oppBest.y,
      angle: aimAngleAt(oppBest.x, oppBest.y + (oppBest.y > SHEET.centreY ? 20 : -20)),
      speed: speedForDistance(oppBest.x - SHEET.hackX) * 1.38,
    });
    // Freeze: draw weight that stops touching the opponent's stone.
    candidates.push(drawCandidate('freeze', oppBest.x - 36, oppBest.y, oppBest.y > SHEET.centreY ? 1 : -1, 1.0));
    // Hit-and-roll toward the button.
    candidates.push({
      label: 'hit and roll', turn: 1, targetX: oppBest.x, targetY: oppBest.y,
      angle: aimAngleAt(oppBest.x - 8, oppBest.y - 14),
      speed: speedForDistance(oppBest.x - SHEET.hackX) * 1.18,
    });
  }
  if (myBest && !earlyEnd) {
    candidates.push(drawCandidate('draw behind cover', myBest.x - 44, myBest.y + 30, 1));
  }
  if (earlyEnd && !oppBest) {
    candidates.push(drawCandidate('long guard', SHEET.hogLineX + 210, SHEET.centreY + 40, -1));
  }
  return candidates;
}

/**
 * Score a resting position from `team`'s point of view: counting stones dominate,
 * then shot stone distance, guards in front of counting stones, and opponent threats.
 */
export function evaluatePosition(stones, team, stonesRemaining) {
  const opponent = team === 'ember' ? 'slate' : 'ember';
  const result = countEndScore(stones);
  let score = 0;
  if (result.scorer === team) score += 120 + result.points * 55;
  else if (result.scorer === opponent) score -= 120 + result.points * 55;

  const myBest = bestStoneOf(stones, team);
  const oppBest = bestStoneOf(stones, opponent);
  if (myBest) score += Math.max(0, 60 - distanceToButton(myBest) * 0.45);
  if (oppBest) score -= Math.max(0, 60 - distanceToButton(oppBest) * 0.45);

  const myInHouse = stonesInHouse(stones, team).length;
  const oppInHouse = stonesInHouse(stones, opponent).length;
  score += myInHouse * 9 - oppInHouse * 9;

  // Guards protecting a counting stone are gold; naked counting stones are fragile.
  const myGuards = liveStones(stones).filter((s) => s.team === team && isGuardStone(s));
  const oppGuards = liveStones(stones).filter((s) => s.team === opponent && isGuardStone(s));
  score += myGuards.length * (myBest ? 16 : 6);
  score -= oppGuards.length * (oppBest ? 13 : 4);

  // Late in the end, position points matter more than setup.
  if (stonesRemaining <= 2 && result.scorer === team) score += 40;
  return score;
}

export function chooseAiShot(stones, team, stonesThrownThisEnd, stonesRemaining, difficultyId, random) {
  const difficulty = DIFFICULTY[difficultyId];
  const candidates = buildCandidateShots(stones, team, stonesThrownThisEnd)
    .slice(0, difficulty.candidates + 4);
  let best = null;
  for (const candidate of candidates) {
    // Try the called weight and a touch either side; the skip picks the best line.
    for (const speedScale of [0.985, 1, 1.015]) {
      const sim = simulateDelivery(stones, team, candidate.angle, candidate.speed * speedScale, candidate.turn);
      const value = evaluatePosition(sim.stones, team, stonesRemaining)
        + random.range(0, 3); // tiny tie-break jitter so equal shots vary
      if (!best || value > best.value) {
        best = { ...candidate, speed: candidate.speed * speedScale, value };
      }
    }
  }
  // Execution noise: the thrower is human, scaled by difficulty.
  best.angle += random.gaussian() * difficulty.angleNoise;
  best.speed *= 1 + random.gaussian() * difficulty.powerNoise;
  best.call = `Slate calls: ${best.label}`;
  return best;
}
