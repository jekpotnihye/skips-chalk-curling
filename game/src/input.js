// Mouse and keyboard input, normalised to logical 1280x720 coordinates.
// Keyboard is a full alternative: arrows/A-D aim, Q/E turn, Space power and sweep,
// C chalk mode, S/Shift sweep, H help, R restart, M mute, 1/2/3 difficulty.

import { FIELD } from './config.js';

export function createInput(canvas) {
  const state = {
    mouseX: FIELD.width / 2, mouseY: FIELD.height / 2,
    mouseDown: false, mouseMoved: 0,
    keys: new Set(),
    pressed: new Set(),       // keys pressed since last frame (edge-triggered)
    clicked: null,            // { x, y, button } since last frame
    released: false,          // mouse or Space released since last frame
    anyGesture: false,
  };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toLogical(event);
    state.mouseMoved += Math.hypot(p.x - state.mouseX, p.y - state.mouseY);
    state.mouseX = p.x; state.mouseY = p.y;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toLogical(event);
    state.mouseX = p.x; state.mouseY = p.y;
    state.mouseDown = true;
    state.anyGesture = true;
    state.clicked = { x: p.x, y: p.y, button: event.button };
    canvas.setPointerCapture?.(event.pointerId);
  });
  canvas.addEventListener('pointerup', () => {
    state.mouseDown = false;
    state.released = true;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
    if (!event.repeat) state.pressed.add(key === ' ' ? 'space' : key);
    state.keys.add(key === ' ' ? 'space' : key);
    state.anyGesture = true;
  });
  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    state.keys.delete(key === ' ' ? 'space' : key);
    if (key === ' ') state.released = true;
  });

  return {
    state,
    isDown(...keys) { return keys.some((k) => state.keys.has(k)); },
    wasPressed(...keys) { return keys.some((k) => state.pressed.has(k)); },
    takeClick() { const c = state.clicked; state.clicked = null; return c; },
    takeReleased() { const r = state.released; state.released = false; return r; },
    takeMouseMoved() { const m = state.mouseMoved; state.mouseMoved = 0; return m; },
    endFrame() { state.pressed.clear(); },
  };
}
