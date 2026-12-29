// The Skip's Chalk — every tuning number, colour and sheet measurement in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the window,
// so no rule below depends on the screen size. The sheet runs left (hack) to right (house).

export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;

// Sheet geometry in logical pixels. The house (target rings) sits at the right end.
export const SHEET = {
  left: 34, right: 1246, top: 104, bottom: 604,
  centreY: 354,
  hackX: 118,            // delivery starts here
  hogLineX: 716,         // far hog line: a stone must fully cross it to stay in play
  teeLineX: 1046,        // through the centre of the house
  backLineX: 1214,       // stones crossing this are removed
  houseX: 1046, houseY: 354,
  houseRadius: 148,      // outer (12-foot) ring
  ringRadii: [148, 98, 52], // 12-foot, 8-foot, 4-foot rings; the button is the centre
  buttonRadius: 15,
};

export const STONE = {
  radius: 17,
  friction: 40,          // ice deceleration, px/s^2 — pebble drag on keen ice
  curlStrength: 6.4,     // lateral acceleration from spin, grows as the stone slows
  restitution: 0.92,     // stone-on-stone elasticity (granite clicks, barely loses energy)
  stopSpeed: 4,          // below this a stone is at rest
  spinRate: 1.15,        // handle rotation, rad/s at full turn
};

export const MATCH = {
  ends: 4,
  stonesPerTeam: 6,
  freeGuardStones: 4,    // guards are protected until the 5th stone of the end
};

export const POWER = {
  minSpeed: 150, maxSpeed: 445,
  sweepSeconds: 1.15,    // power meter ping-pongs 0..1..0 with this half-period
  zones: [               // labelled weight zones on the power meter
    { name: 'Guard', from: 0.08, to: 0.34 },
    { name: 'Draw', from: 0.34, to: 0.50 },
    { name: 'Hit', from: 0.50, to: 0.68 },
    { name: 'Takeout', from: 0.68, to: 1.0 },
  ],
};

export const SWEEP = {
  maxFrictionCut: 0.46,  // vigorous sweeping cuts ice friction by up to this fraction
  maxCurlCut: 0.62,      // ...and straightens the curl by this fraction
  staminaDrain: 0.34,    // per second at full effort
  staminaRegen: 0.16,    // per second while not sweeping
  trailLife: 7,          // seconds a polished brush streak stays visible
};

export const CHALK = {
  radius: 47,            // the skip's chalk circle the stone must finish inside
  stampsForSteadyHand: 3,
};

export const TEAMS = {
  ember: { id: 'ember', name: 'Ember', stone: '#d95f43', stoneDark: '#a53e28', handle: '#f3c39a', text: '#ffb59d' },
  slate: { id: 'slate', name: 'Slate', stone: '#2e8b8b', stoneDark: '#1d5f63', handle: '#bfe6dd', text: '#9fd8d2' },
};

export const DIFFICULTY = {
  club: { name: 'Club', angleNoise: 0.011, powerNoise: 0.045, candidates: 5 },
  provincial: { name: 'Provincial', angleNoise: 0.0055, powerNoise: 0.024, candidates: 9 },
  national: { name: 'National', angleNoise: 0.0022, powerNoise: 0.010, candidates: 13 },
};

export const PALETTE = {
  backdrop: '#141a20',
  boards: '#3a2c22', boardsDark: '#2b2018', boardsLight: '#574233',
  ice: '#dfeaf0', iceShade: '#c9dde8', iceLine: '#7fa6ba',
  ringOuter: '#b7d3de', ringMid: '#eef4f6', ringInner: '#8fb8c9', button: '#e8d27a',
  hogLine: '#c2543e', chalk: '#fff6d8', chalkGlow: '#e8d27a',
  panel: '#1c242d', panelEdge: '#33414f',
  text: '#f2f5f7', muted: '#9db0bd', gold: '#e8d27a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'skips-chalk.best';
