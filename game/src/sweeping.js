// Sweeping: brushing the ice ahead of a running stone polishes it, so the stone
// travels farther and curls less. Effort comes from how fast the player scrubs the
// brush (mouse movement while held, or S/Shift for a steady keyboard sweep); the
// polished streak it leaves — the brush trail — fades over a few seconds.

import { SWEEP } from './config.js';

export function createSweepState() {
  return {
    effort: 0,          // 0..1 current sweeping intensity fed to the physics
    stamina: 1,         // 0..1, drains while sweeping, regens while resting
    brushX: 0, brushY: 0, brushVisible: false, brushAngle: 0,
    trail: [],          // { x, y, angle, life, width } polished-ice streak segments
    extraMetres: 0,     // estimated distance the sweeping has bought this delivery
    scrubEnergy: 0,     // recent mouse-scrub speed, decays quickly
  };
}

export function resetSweepForDelivery(sweep) {
  sweep.effort = 0;
  sweep.extraMetres = 0;
  sweep.scrubEnergy = 0;
  sweep.brushVisible = false;
}

// Mouse scrubbing: fast back-and-forth movement in front of the stone is effort.
export function feedBrushScrub(sweep, mouseX, mouseY, moveDistance) {
  sweep.brushX = mouseX;
  sweep.brushY = mouseY;
  sweep.scrubEnergy = Math.min(1.4, sweep.scrubEnergy + moveDistance / 260);
}

/**
 * Advance sweeping for one step. `wantSweep` is the player's input; `aiSweeping`
 * lets the Slate sweepers work their own stone. Returns the effort to hand physics.
 */
export function updateSweeping(sweep, dt, stone, wantSweep, aiSweeping, time) {
  sweep.scrubEnergy = Math.max(0, sweep.scrubEnergy - dt * 2.6);
  const active = stone && stone.moving && !stone.removed && (wantSweep || aiSweeping);
  if (active && sweep.stamina > 0.01) {
    const raw = aiSweeping ? 0.78 : Math.max(0.55, Math.min(1, sweep.scrubEnergy));
    sweep.effort = Math.min(1, sweep.effort + dt * 5) * raw + sweep.effort * 0.0;
    sweep.effort = raw * Math.min(1, sweep.effort + dt * 4);
    sweep.stamina = Math.max(0, sweep.stamina - SWEEP.staminaDrain * sweep.effort * dt);
    // The brush works just ahead of the stone, scrubbing side to side.
    const speed = Math.hypot(stone.vx, stone.vy) || 1;
    const aheadX = stone.x + (stone.vx / speed) * 34;
    const aheadY = stone.y + (stone.vy / speed) * 34;
    if (aiSweeping || !wantSweep) { sweep.brushX = aheadX; sweep.brushY = aheadY; }
    else {
      // Keep the player's brush near the stone's nose so the trail reads clearly.
      sweep.brushX += (aheadX - sweep.brushX) * Math.min(1, dt * 10);
      sweep.brushY += (aheadY - sweep.brushY) * Math.min(1, dt * 10);
    }
    sweep.brushAngle = Math.atan2(stone.vy, stone.vx) + Math.sin(time * 22) * 0.55;
    sweep.brushVisible = true;
    // Lay a polished streak segment; overlapping segments make the shiny trail.
    sweep.trail.push({
      x: stone.x + (stone.vx / speed) * 20,
      y: stone.y + (stone.vy / speed) * 20,
      angle: Math.atan2(stone.vy, stone.vx),
      life: SWEEP.trailLife,
      width: 15 + sweep.effort * 13,
    });
    if (sweep.trail.length > 420) sweep.trail.splice(0, sweep.trail.length - 420);
    // Rough running estimate of the distance bought, shown in the HUD.
    sweep.extraMetres += sweep.effort * dt * (speed / 95);
  } else {
    sweep.effort = Math.max(0, sweep.effort - dt * 4);
    sweep.brushVisible = false;
    sweep.stamina = Math.min(1, sweep.stamina + SWEEP.staminaRegen * dt);
  }
  for (const seg of sweep.trail) seg.life -= dt;
  sweep.trail = sweep.trail.filter((seg) => seg.life > 0);
  return sweep.effort;
}

export function refillSweepStamina(sweep) {
  sweep.stamina = 1;
}
