# The Skip's Chalk

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/jekpotnihye/skips-chalk-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/jekpotnihye/skips-chalk-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

A call-your-stone curling game. You skip **Ember** (coral) against the **Slate**
(teal) AI skip over 4 ends, 6 stones each, with real curling scoring, hammer,
hog-line and free-guard-zone rules — plus one original twist: before every
delivery you chalk a target circle on the ice and call your stone. Finish inside
your own chalk and the ledger stamps it, refilling your sweep stamina. Three
stamps earn a **Steady Hand**: an exact trajectory preview for your next delivery.
The Slate skip chalks its calls too, and it can stamp its own ledger.

## How to play

- **Aim** with the mouse (or ← → / A D for fine aim). The dashed preview shows
  the curl; it is honestly approximate until you earn a Steady Hand.
- **Turn**: Q = out-turn (curls up-screen), E = in-turn (curls down-screen),
  or click the TURN buttons.
- **Weight**: hold Space or the mouse button and release in the labelled zone —
  Guard, Draw, Hit or Takeout.
- **Chalk**: press C then click the ice (or right-click) to move your chalk
  circle; it defaults to the button.
- **Sweep**: while your stone runs, hold the mouse/Space and scrub the brush in
  front of it (or hold S / Shift). Sweeping cuts friction and curl, leaves a
  polished brush trail, and drains stamina — the HUD shows the metres bought.
- **Rules**: only the team with the stone closest to the button scores, one
  point per stone inside the opponent's best; stones outside the house never
  count. Short of the hog line untouched = removed. Opponent guards are
  protected until the 5th stone of the end. The hammer (last stone) goes to the
  team that did not score; a blank end keeps it. Tied after 4 ends = extra end.
- **Keys**: H help · R restart · M mute · 1/2/3 difficulty (Club / Provincial /
  National — how many candidate shots the AI skip simulates, and how steady its
  thrower's hand is).

The AI skip genuinely simulates: for each turn it builds candidate shots (draw
to the button, centre/corner guard, takeout, freeze, hit-and-roll), runs each
through the same physics on a cloned sheet, scores the resting position, and
calls the best — its call is shown on screen ("Slate calls: takeout").

Everything is procedural: pebbled ice, stones with rotating handles, brush
trails and WebAudio sound (granite rumble, clicks, stamp) are all generated in
code. No assets, no network — the game runs fully offline.

## Layout

- `game/index.html` — page shell and canvas.
- `game/src/main.js` — match state machine, the loop, `render_game_to_text()`.
- `game/src/config.js` — sheet geometry, tuning, palette, teams, difficulties.
- `game/src/physics.js` — ice friction, spin curl, elastic collisions, shot simulation.
- `game/src/scoring.js` — end counting, hammer, hog-line and free-guard-zone rules.
- `game/src/chalk-ledger.js` — the chalk circle, ledger stamps, Steady Hand.
- `game/src/sweeping.js` — brush effort, stamina, polished-ice trail.
- `game/src/ai-skip.js` — candidate shots, position evaluation, AI choice.
- `game/src/render-sheet.js` — boards, pebbled ice, house, stones, brush, preview.
- `game/src/render-hud.js` — scoreboard, hammer, weight meter, stamps, banners.
- `game/src/input.js` — mouse + full keyboard control.
- `game/src/audio.js` — procedural WebAudio sound.
- `game/src/shots.js` — `?shot=cover|aim|sweep|scoring` screenshot staging.
- `game/src/random.js` — seeded RNG (`?seed=N` reproduces a match).

Run locally with `node serve.ts` and open http://localhost:8080.
