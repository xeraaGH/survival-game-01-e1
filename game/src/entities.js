// Ember Tide — the living things: the keeper, the tide husks, the embers.
// One file, one job: what moves, what it wants, and what it drops.

import {
  PLAYER_SPEED, PLAYER_RADIUS, MAX_HEALTH, MAX_HUNGER, MAX_WARMTH,
  HUNGER_DRAIN, STARVE_DRAIN, CHILL_DRAIN, HUSK_HIT, HUSK_BURN_SECONDS,
  WORLD_W, WORLD_H,
} from './config.js';
import { clamp, dist, islandHeight, isNight, tideLevel } from './world.js';

export function makePlayer(x, y) {
  return {
    x, y, vx: 0, vy: 0, face: 1, moving: false,
    health: MAX_HEALTH, hunger: MAX_HUNGER, warmth: MAX_WARMTH,
    inventory: { wood: 0, shell: 0, stone: 0, ember: 0, meal: 0, torch: 0 },
    torchLit: false, swing: 0, swingAngle: 0, hurtFlash: 0, gatherAnim: 0,
    steps: 0,
  };
}

/** A tide husk: a drowned glow-creature that crawls out of the night sea. */
export function makeHusk(x, y, seed) {
  return {
    kind: 'husk', x, y, hp: 3, speed: 62 + (seed % 30),
    radius: 16, burn: 0, wobble: seed * 1.7, hitCooldown: 0,
    glow: 0.6 + ((seed * 37) % 40) / 100, dead: false,
  };
}

export function inventoryCount(player) {
  return Object.values(player.inventory).reduce((a, b) => a + b, 0);
}

/** Husks spawn at the night waterline and shamble toward the keeper. */
export function spawnHusks(state, dt) {
  if (!isNight(state.clock)) return;
  state.huskTimer -= dt;
  const want = Math.min(2 + Math.floor(state.day / 1), 6);
  if (state.huskTimer <= 0 && state.husks.filter((h) => !h.dead).length < want) {
    state.huskTimer = 6 + Math.random() * 5;
    const angle = Math.random() * Math.PI * 2;
    const cx = WORLD_W / 2, cy = WORLD_H / 2;
    const x = cx + Math.cos(angle) * (WORLD_W * 0.44);
    const y = cy + Math.sin(angle) * (WORLD_H * 0.44);
    state.husks.push(makeHusk(clamp(x, 60, WORLD_W - 60), clamp(y, 60, WORLD_H - 60), state.husks.length + state.day * 7 + 1));
    state.events.push({ text: 'Something crawls out of the tide…', t: 0, ttl: 3 });
  }
}

export function updatePlayer(state, input, dt) {
  const p = state.player;
  const mx = (input.keys.has('d') || input.keys.has('arrowright') ? 1 : 0)
    - (input.keys.has('a') || input.keys.has('arrowleft') ? 1 : 0);
  const my = (input.keys.has('s') || input.keys.has('arrowdown') ? 1 : 0)
    - (input.keys.has('w') || input.keys.has('arrowup') ? 1 : 0);
  const len = Math.hypot(mx, my) || 1;
  p.vx = (mx / len) * PLAYER_SPEED * (mx || my ? 1 : 0);
  p.vy = (my / len) * PLAYER_SPEED * (mx || my ? 1 : 0);
  p.moving = Boolean(mx || my);
  if (mx !== 0) p.face = mx > 0 ? 1 : -1;
  const nx = clamp(p.x + p.vx * dt, 40, WORLD_W - 40);
  const ny = clamp(p.y + p.vy * dt, 40, WORLD_H - 40);
  // The keeper wades, never swims: the night tide pushes back on deep water.
  const h = islandHeight(nx, ny);
  const tide = tideLevel(state.clock);
  if (h > tide - 0.06) { p.x = nx; p.y = ny; }
  if (p.moving) p.steps += dt * 9;

  // Meters: hunger always falls; starving and freezing cost health.
  p.hunger = clamp(p.hunger - HUNGER_DRAIN * dt, 0, MAX_HUNGER);
  const nearFire = state.fires.some((f) => dist(p.x, p.y, f.x, f.y) < 300);
  const warm = nearFire || p.torchLit;
  if (isNight(state.clock) && !warm) p.warmth = clamp(p.warmth - 2.4 * dt, 0, MAX_WARMTH);
  else p.warmth = clamp(p.warmth + (nearFire ? 14 : 4) * dt, 0, MAX_WARMTH);
  if (p.hunger <= 0) p.health = clamp(p.health - STARVE_DRAIN * dt, 0, MAX_HEALTH);
  if (p.warmth <= 0) p.health = clamp(p.health - CHILL_DRAIN * dt, 0, MAX_HEALTH);
  if (p.hurtFlash > 0) p.hurtFlash -= dt;
  if (p.swing > 0) p.swing -= dt;
  if (p.gatherAnim > 0) p.gatherAnim -= dt;
  if (p.health <= 0 && state.phase === 'play') {
    state.phase = 'over';
    state.events.push({ text: 'The tide takes the keeper…', t: 0, ttl: 4 });
  }
}

export function updateHusks(state, dt) {
  const p = state.player;
  const fireLights = state.fires.filter((f) => f.lit).map((f) => ({ x: f.x, y: f.y, r: 260 }));
  for (const h of state.husks) {
    if (h.dead) continue;
    const d = dist(h.x, h.y, p.x, p.y);
    const angle = Math.atan2(p.y - h.y, p.x - h.x);
    h.wobble += dt * 2;
    const wob = Math.sin(h.wobble) * 14;
    h.x += (Math.cos(angle) * h.speed + Math.cos(angle + 1.57) * wob * 0.4) * dt;
    h.y += (Math.sin(angle) * h.speed + Math.sin(angle + 1.57) * wob * 0.4) * dt;
    // Firelight and torchlight burn a husk out; the dark is its armour.
    const inLight = fireLights.some((f) => dist(h.x, h.y, f.x, f.y) < f.r)
      || (p.torchLit && d < 170);
    h.burn = inLight ? h.burn + dt : Math.max(0, h.burn - dt * 0.5);
    if (h.burn >= HUSK_BURN_SECONDS) {
      h.dead = true;
      state.floats.push({ x: h.x, y: h.y, text: '+1 ember', t: 0, ttl: 1.6 });
      p.inventory.ember = Math.min(99, p.inventory.ember + 1);
      state.kills += 1;
      continue;
    }
    if (h.hitCooldown > 0) h.hitCooldown -= dt;
    if (d < h.radius + PLAYER_RADIUS + 4 && h.hitCooldown <= 0) {
      h.hitCooldown = 1.1;
      p.health = clamp(p.health - HUSK_HIT, 0, MAX_HEALTH);
      p.hurtFlash = 0.5;
      state.floats.push({ x: p.x, y: p.y - 30, text: `-${HUSK_HIT}`, t: 0, ttl: 1.2 });
      state.shake = 6;
    }
  }
  state.husks = state.husks.filter((h) => !h.dead);
}

/** The keeper's lantern swing: hits husks in an arc in front of her. */
export function swingLantern(state, worldX, worldY) {
  const p = state.player;
  if (p.swing > 0 || state.phase !== 'play') return;
  p.swing = 0.34;
  p.swingAngle = Math.atan2(worldY - p.y, worldX - p.x);
  let hitAny = false;
  for (const h of state.husks) {
    if (h.dead) continue;
    const d = dist(p.x, p.y, h.x, h.y);
    if (d > 92) continue;
    const a = Math.atan2(h.y - p.y, h.x - p.x);
    let diff = Math.abs(a - p.swingAngle);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff < 1.15) {
      h.hp -= 1;
      hitAny = true;
      state.floats.push({ x: h.x, y: h.y - 22, text: 'crack!', t: 0, ttl: 0.9 });
      if (h.hp <= 0) {
        h.dead = true;
        state.floats.push({ x: h.x, y: h.y, text: '+1 ember', t: 0, ttl: 1.6 });
        p.inventory.ember = Math.min(99, p.inventory.ember + 1);
        state.kills += 1;
      }
    }
  }
  state.husks = state.husks.filter((h) => !h.dead);
  return hitAny;
}
