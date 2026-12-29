// The Skip's Chalk — the game's original mechanic. Before each delivery the skip
// chalks a target circle on the ice and calls the stone: finish inside your own
// chalk and the ledger stamps it, refilling sweep stamina. Three stamps earn a
// Steady Hand — an exact trajectory preview for the next delivery.

import { CHALK, SHEET, STONE } from './config.js';

export function createChalkLedger() {
  return {
    chalk: { x: SHEET.houseX, y: SHEET.houseY, team: 'ember', placed: true },
    stamps: { ember: 0, slate: 0 },
    steadyHand: { ember: false, slate: false },
    lastStampAt: 0,
  };
}

// The chalk defaults to the button at the start of every turn; the player may move
// it anywhere on the sheet (C toggles chalk mode, click places, right-click too).
export function resetChalkForTurn(ledger, team) {
  ledger.chalk = { x: SHEET.houseX, y: SHEET.houseY, team, placed: true };
}

export function placeChalk(ledger, team, x, y) {
  ledger.chalk = {
    x: Math.max(SHEET.left + 30, Math.min(SHEET.right - 30, x)),
    y: Math.max(SHEET.top + 30, Math.min(SHEET.bottom - 30, y)),
    team, placed: true,
  };
}

export function stoneFinishedInChalk(ledger, stone) {
  if (!stone || stone.removed || ledger.chalk.team !== stone.team) return false;
  const dist = Math.hypot(stone.x - ledger.chalk.x, stone.y - ledger.chalk.y);
  return dist <= CHALK.radius + STONE.radius * 0.5;
}

/**
 * Award a ledger stamp for a called stone. Returns { stamped, steadyHandEarned }.
 * The third stamp converts into a Steady Hand and the ledger page turns over.
 */
export function awardLedgerStamp(ledger, team) {
  ledger.stamps[team] += 1;
  ledger.lastStampAt = performance.now();
  let steadyHandEarned = false;
  if (ledger.stamps[team] >= CHALK.stampsForSteadyHand) {
    ledger.stamps[team] = 0;
    ledger.steadyHand[team] = true;
    steadyHandEarned = true;
  }
  return { stamped: true, steadyHandEarned };
}

export function consumeSteadyHand(ledger, team) {
  const had = ledger.steadyHand[team];
  ledger.steadyHand[team] = false;
  return had;
}
