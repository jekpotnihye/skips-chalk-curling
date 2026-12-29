// Stone physics: pebbled-ice friction, spin curl that bites as the stone slows,
// and elastic granite-on-granite collisions with momentum transfer. The same stepper
// drives the live game, the aim preview and the AI skip's shot simulations, so what
// the preview shows is what the ice does.

import { SHEET, STONE, SWEEP } from './config.js';

let nextStoneId = 1;

export function createStone(team, x, y) {
  return {
    id: nextStoneId++, team, x, y,
    vx: 0, vy: 0, spin: 0, angle: 0,
    moving: false, removed: false, touched: false, delivered: false,
  };
}

export function cloneStones(stones) {
  return stones.map((s) => ({ ...s }));
}

export function stoneSpeed(stone) {
  return Math.hypot(stone.vx, stone.vy);
}

export function distanceToButton(stone) {
  return Math.hypot(stone.x - SHEET.houseX, stone.y - SHEET.houseY);
}

export function isInHouse(stone) {
  return distanceToButton(stone) <= SHEET.houseRadius + STONE.radius;
}

// A guard: between the far hog line and the tee line, outside the house.
export function isGuardStone(stone) {
  return !stone.removed && stone.x > SHEET.hogLineX && stone.x < SHEET.teeLineX && !isInHouse(stone);
}

export function launchStone(stone, angle, speed, turn) {
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  stone.spin = turn; // +1 in-turn (curls down-screen), -1 out-turn (curls up-screen)
  stone.angle = angle;
  stone.moving = true;
  stone.delivered = true;
  stone.touched = false;
}

/**
 * Advance every stone one fixed step. `sweep` is { stoneId, effort } for the stone
 * currently being swept (0..1); sweeping polishes the ice ahead of it, cutting both
 * friction and curl. Returns collision events [{ x, y, strength }] for sound/particles.
 */
export function stepStones(stones, dt, sweep = null) {
  const events = [];
  for (const stone of stones) {
    if (stone.removed || !stone.moving) continue;
    const speed = stoneSpeed(stone);
    if (speed <= STONE.stopSpeed) {
      stone.vx = 0; stone.vy = 0; stone.moving = false;
      continue;
    }
    const swept = sweep && sweep.stoneId === stone.id ? Math.min(1, sweep.effort) : 0;
    const friction = STONE.friction * (1 - SWEEP.maxFrictionCut * swept);
    const ux = stone.vx / speed, uy = stone.vy / speed;

    // Curl: lateral acceleration perpendicular to travel, in the spin direction,
    // strengthening as the stone slows — the late break that makes curling curling.
    const curl = stone.spin * STONE.curlStrength * (1 - Math.min(1, speed / 420))
      * (1 - SWEEP.maxCurlCut * swept);
    stone.vx += (-uy * curl - ux * friction) * dt;
    stone.vy += (ux * curl - uy * friction) * dt;

    stone.x += stone.vx * dt;
    stone.y += stone.vy * dt;
    stone.angle += stone.spin * STONE.spinRate * dt * Math.min(1, speed / 160);

    // Side boards and back line: the stone leaves play.
    if (stone.y < SHEET.top + STONE.radius * 0.4 || stone.y > SHEET.bottom - STONE.radius * 0.4
      || stone.x > SHEET.backLineX + STONE.radius || stone.x < SHEET.left - 30) {
      stone.removed = true; stone.moving = false; stone.vx = 0; stone.vy = 0;
    }
  }

  // Pairwise elastic collisions between equal-mass stones.
  for (let i = 0; i < stones.length; i++) {
    const a = stones[i];
    if (a.removed) continue;
    for (let j = i + 1; j < stones.length; j++) {
      const b = stones[j];
      if (b.removed) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const minDist = STONE.radius * 2;
      const distSq = dx * dx + dy * dy;
      if (distSq >= minDist * minDist || distSq === 0) continue;
      const dist = Math.sqrt(distSq);
      const nx = dx / dist, ny = dy / dist;
      // Separate the overlap so stones never interpenetrate.
      const push = (minDist - dist) / 2;
      a.x -= nx * push; a.y -= ny * push;
      b.x += nx * push; b.y += ny * push;
      // Exchange the normal velocity components (equal mass), scaled by restitution.
      const aNormal = a.vx * nx + a.vy * ny;
      const bNormal = b.vx * nx + b.vy * ny;
      const relative = aNormal - bNormal;
      if (relative <= 0) continue;
      const impulse = relative * STONE.restitution;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      a.moving = stoneSpeed(a) > STONE.stopSpeed;
      b.moving = true;
      a.touched = true; b.touched = true;
      // A struck stone picks up a whisper of the striker's turn.
      b.spin = a.spin * 0.35;
      events.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, strength: Math.min(1, relative / 260) });
    }
  }
  return events;
}

export function anyStoneMoving(stones) {
  return stones.some((s) => s.moving && !s.removed);
}

/**
 * Simulate a delivery on a clone of the sheet and return the path points plus the
 * resting stones. Used for the dashed aim preview and by the AI skip. `frictionScale`
 * lets the non-Steady-Hand preview be honestly approximate.
 */
export function simulateDelivery(stones, team, angle, speed, turn, frictionScale = 1) {
  const sim = cloneStones(stones).filter((s) => !s.removed);
  const thrown = createStone(team, SHEET.hackX, SHEET.centreY);
  thrown.id = -1;
  launchStone(thrown, angle, speed, turn);
  sim.push(thrown);
  const path = [{ x: thrown.x, y: thrown.y }];
  const dt = 1 / 60;
  const savedFriction = STONE.friction;
  STONE.friction = savedFriction * frictionScale;
  let guard = 0;
  while (anyStoneMoving(sim) && guard < 60 * 16) {
    stepStones(sim, dt);
    guard++;
    if (guard % 4 === 0) path.push({ x: thrown.x, y: thrown.y });
  }
  STONE.friction = savedFriction;
  path.push({ x: thrown.x, y: thrown.y });
  return { path, stones: sim, thrown };
}

// Speed needed, on this ice, for a stone to slide `distance` px and stop.
export function speedForDistance(distance) {
  return Math.sqrt(2 * STONE.friction * Math.max(0, distance));
}
