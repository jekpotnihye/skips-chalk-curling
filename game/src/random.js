// A tiny seeded random generator (mulberry32) so a ?seed=N game is reproducible:
// delivery noise, AI choices and ice pebble all draw from streams seeded at boot.

export function createRandom(seed) {
  let state = (seed >>> 0) || 1;
  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    range(min, max) { return min + next() * (max - min); },
    // Approximately normal noise in [-1, 1], for delivery and AI error.
    gaussian() { return (next() + next() + next() - 1.5) / 1.5; },
  };
}
