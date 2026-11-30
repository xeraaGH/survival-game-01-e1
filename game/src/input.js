// Ember Tide — input: keyboard, mouse, and the camera that follows the keeper.
// One file, one job: turn hardware events into game intent.

import { VIEW_W, VIEW_H, WORLD_W, WORLD_H } from './config.js';
import { clamp } from './world.js';

export function makeInput(canvas) {
  const input = {
    keys: new Set(),
    mouse: { x: VIEW_W / 2, y: VIEW_H / 2, down: false },
    clicked: null, // {x, y} in screen space, consumed by the loop
    pressed: new Set(), // keys pressed this frame, consumed by the loop
  };
  const keyName = (e) => e.key.toLowerCase();
  window.addEventListener('keydown', (e) => {
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(keyName(e))) e.preventDefault();
    if (!e.repeat) input.pressed.add(keyName(e));
    input.keys.add(keyName(e));
  });
  window.addEventListener('keyup', (e) => input.keys.delete(keyName(e)));
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = ((e.clientX - rect.left) / rect.width) * VIEW_W;
    input.mouse.y = ((e.clientY - rect.top) / rect.height) * VIEW_H;
  });
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = ((e.clientX - rect.left) / rect.width) * VIEW_W;
    input.mouse.y = ((e.clientY - rect.top) / rect.height) * VIEW_H;
    input.mouse.down = true;
    input.clicked = { x: input.mouse.x, y: input.mouse.y };
  });
  window.addEventListener('mouseup', () => { input.mouse.down = false; });
  return input;
}

/** The camera keeps the keeper centred and never shows past the island edge. */
export function cameraFor(player, shake) {
  const cx = Math.round(clamp(player.x - VIEW_W / 2, 0, WORLD_W - VIEW_W));
  const cy = Math.round(clamp(player.y - VIEW_H / 2, 0, WORLD_H - VIEW_H));
  const sx = shake > 0 ? (Math.random() - 0.5) * shake : 0;
  const sy = shake > 0 ? (Math.random() - 0.5) * shake : 0;
  return { x: cx + sx, y: cy + sy };
}

export function screenToWorld(screen, camera) {
  return { x: screen.x + camera.x, y: screen.y + camera.y };
}
