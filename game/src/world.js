// Ember Tide — the island itself: terrain, tide, nodes, weather.
// One file, one job: where things are, and how the sea and sky change.

import { WORLD_W, WORLD_H, DAY_LENGTH, NIGHT_START, NIGHT_END } from './config.js';

/** Deterministic seeded random so a demo state always looks the same. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
export function lerp(a, b, t) { return a + (b - a) * t; }

/**
 * Island height map: 1 at the lighthouse hill, 0 at the open sea.
 * The shoreline is an ellipse with a wobble, so the tide can eat the beach.
 */
export function islandHeight(x, y) {
  const cx = WORLD_W / 2, cy = WORLD_H / 2;
  const nx = (x - cx) / (WORLD_W * 0.46);
  const ny = (y - cy) / (WORLD_H * 0.46);
  const wobble = 0.10 * Math.sin(x * 0.004 + 1.7) * Math.cos(y * 0.005 - 0.6)
    + 0.06 * Math.sin((x + y) * 0.0021);
  const r = Math.sqrt(nx * nx + ny * ny) + wobble;
  return clamp(1.25 - r, -0.35, 1);
}

/** 0 = deep night, 1 = noon. The tide is high at night: the sea takes the beach. */
export function daylightAt(clock) {
  if (clock < 0.5) return 0.55 + 0.45 * Math.sin((clock / 0.5) * Math.PI * 0.5);
  if (clock < NIGHT_START) return lerp(1, 0.12, (clock - 0.5) / (NIGHT_START - 0.5));
  if (clock < NIGHT_END) return 0.12;
  return lerp(0.12, 0.55, (clock - NIGHT_END) / (1 - NIGHT_END));
}

export function isNight(clock) { return clock >= NIGHT_START && clock < NIGHT_END; }

/** Waterline height: 0.02 by day, 0.16 on the night tide — the beach floods. */
export function tideLevel(clock) {
  return isNight(clock) ? 0.16 : 0.02;
}

export function clockLabel(clock) {
  const hour = Math.floor(clock * 24);
  const minute = Math.floor((clock * 24 - hour) * 60);
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

const NODE_DEFS = [
  { kind: 'wood', label: 'Driftwood', yields: 'wood', amount: 2, respawn: 45, color: '#8a6b46' },
  { kind: 'shell', label: 'Shellfish bed', yields: 'shell', amount: 2, respawn: 60, color: '#e8b7c9' },
  { kind: 'stone', label: 'Stone', yields: 'stone', amount: 2, respawn: 70, color: '#9aa0a8' },
  { kind: 'vent', label: 'Ember vent', yields: 'ember', amount: 1, respawn: 90, color: '#ff7a2f' },
];

/** Scatter gather nodes on the beach and the grass, never in the sea. */
export function scatterNodes(seed) {
  const rand = mulberry32(seed);
  const nodes = [];
  let id = 0;
  const spots = [
    ['wood', 26], ['shell', 18], ['stone', 14], ['vent', 8],
  ];
  for (const [kind, count] of spots) {
    const def = NODE_DEFS.find((d) => d.kind === kind);
    for (let i = 0; i < count; i++) {
      for (let tries = 0; tries < 40; tries++) {
        const x = 120 + rand() * (WORLD_W - 240);
        const y = 120 + rand() * (WORLD_H - 240);
        const h = islandHeight(x, y);
        const ok = kind === 'shell' ? h > 0.02 && h < 0.30 : h > 0.22;
        if (!ok) continue;
        if (dist(x, y, WORLD_W / 2, WORLD_H / 2 - 260) < 190) continue;
        if (nodes.some((n) => dist(n.x, n.y, x, y) < 90)) continue;
        nodes.push({ id: id++, ...def, x, y, amount: def.amount, max: def.amount, timer: 0, bob: rand() * 6.28 });
        break;
      }
    }
  }
  return nodes;
}

/** A rain squall: starts, pours, passes. Rain feeds the mood, not the meters. */
export function makeWeather(seed) {
  const rand = mulberry32(seed + 77);
  return {
    rain: 0, target: 0, nextChange: 18 + rand() * 20,
    drops: Array.from({ length: 260 }, () => ({
      x: rand() * WORLD_W, y: rand() * WORLD_H, speed: 520 + rand() * 260, len: 14 + rand() * 18,
    })),
    update(dt) {
      this.nextChange -= dt;
      if (this.nextChange <= 0) {
        this.target = this.target > 0.5 ? 0 : 0.55 + rand() * 0.45;
        this.nextChange = 20 + rand() * 30;
      }
      this.rain += (this.target - this.rain) * Math.min(1, dt * 0.4);
      for (const d of this.drops) {
        d.y += d.speed * dt; d.x -= d.speed * 0.22 * dt;
        if (d.y > WORLD_H + 20) { d.y = -20; d.x = rand() * (WORLD_W + 200); }
        if (d.x < -20) d.x = WORLD_W + 20;
      }
    },
  };
}

export { DAY_LENGTH };
