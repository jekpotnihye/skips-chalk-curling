// Real curling scoring and sheet rules: only the team with the stone closest to the
// button scores, one point per stone closer than the opponent's best; stones outside
// the house never count; the hog-line and free-guard-zone rules are enforced here.

import { MATCH, SHEET, STONE } from './config.js';
import { distanceToButton, isGuardStone, isInHouse } from './physics.js';

export function liveStones(stones) {
  return stones.filter((s) => !s.removed);
}

export function stonesInHouse(stones, team = null) {
  return liveStones(stones)
    .filter((s) => isInHouse(s) && (team === null || s.team === team))
    .sort((a, b) => distanceToButton(a) - distanceToButton(b));
}

export function bestStoneOf(stones, team) {
  const inHouse = stonesInHouse(stones, team);
  return inHouse.length ? inHouse[0] : null;
}

/**
 * Count an end. Returns { scorer, points, countingIds } — scorer is null for a blank
 * end. Counting stones are the scorer's stones nearer the button than the opponent's
 * best stone in the house.
 */
export function countEndScore(stones) {
  const inHouse = stonesInHouse(stones);
  if (!inHouse.length) return { scorer: null, points: 0, countingIds: [] };
  const scorer = inHouse[0].team;
  const opponentBest = inHouse.find((s) => s.team !== scorer);
  const limit = opponentBest ? distanceToButton(opponentBest) : Infinity;
  const counting = inHouse.filter((s) => s.team === scorer && distanceToButton(s) < limit);
  return { scorer, points: counting.length, countingIds: counting.map((s) => s.id) };
}

// Hammer for the next end: the team that did not score; a blank end keeps the hammer.
export function nextHammer(currentHammer, endResult) {
  if (!endResult.scorer) return currentHammer;
  return endResult.scorer === 'ember' ? 'slate' : 'ember';
}

/**
 * Hog-line rule: a delivered stone that stops short of the far hog line without
 * touching another stone is removed from play.
 */
export function applyHogLineRule(deliveredStone) {
  if (!deliveredStone || deliveredStone.removed) return false;
  const crossed = deliveredStone.x - STONE.radius > SHEET.hogLineX;
  if (!crossed && !deliveredStone.touched) {
    deliveredStone.removed = true;
    return true;
  }
  return false;
}

export function snapshotGuards(stones, defendingTeam) {
  return liveStones(stones)
    .filter((s) => s.team === defendingTeam && isGuardStone(s))
    .map((s) => ({ id: s.id, x: s.x, y: s.y }));
}

/**
 * Free guard zone: before the 5th stone of the end, an opponent guard may not be
 * removed from play. If the delivery did remove one, the guard is restored to its
 * snapshot spot and the delivered stone is taken off — the real rule's remedy.
 * Returns true when a violation was repaired.
 */
export function enforceFreeGuardZone(stones, deliveredStone, guardSnapshot, stonesThrownThisEnd) {
  if (stonesThrownThisEnd > MATCH.freeGuardStones || !guardSnapshot.length) return false;
  let violated = false;
  for (const snap of guardSnapshot) {
    const guard = stones.find((s) => s.id === snap.id);
    if (!guard) continue;
    const stillGuarding = !guard.removed && guard.x > SHEET.hogLineX && guard.x < SHEET.teeLineX;
    if (!stillGuarding) {
      guard.removed = false;
      guard.x = snap.x; guard.y = snap.y;
      guard.vx = 0; guard.vy = 0; guard.moving = false;
      violated = true;
    }
  }
  if (violated && deliveredStone) {
    deliveredStone.removed = true;
    deliveredStone.moving = false;
  }
  return violated;
}
