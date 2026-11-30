// Ember Tide — the main loop: state, time, and the frame.
// One file, one job: own the game state, advance it, and draw it.

import { VIEW_W, VIEW_H, DAY_LENGTH, NIGHT_START } from './config.js';
import { scatterNodes, makeWeather, isNight } from './world.js';
import { makePlayer, updatePlayer, updateHusks, spawnHusks, swingLantern } from './entities.js';
import { craft, eatMeal, tryGather, updateNodes, RECIPES } from './crafting.js';
import { makeInput, cameraFor, screenToWorld } from './input.js';
import { drawScreen } from './render.js';
import { applyShot } from './shots.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function newGame() {
  return {
    phase: 'title', // title | play | over
    day: 1,
    clock: 0.08, // just after dawn
    nodes: scatterNodes(20261130),
    weather: makeWeather(20261130),
    fires: [],
    palisades: [],
    husks: [],
    huskTimer: 8,
    floats: [],
    events: [{ text: 'Day 1. The tide will rise tonight — gather while you can.', t: 0, ttl: 6 }],
    player: makePlayer(1200, 980),
    craftOpen: false,
    kills: 0,
    shake: 0,
    time: 0,
    wasNight: false,
  };
}

let state = newGame();
const input = makeInput(canvas);
const shot = applyShot(state);
if (shot) state.craftOpen = state.craftOpen; // shots may open the workbench

function restart() {
  state = newGame();
  state.phase = 'play';
}

function advanceClock(dt) {
  const before = state.clock;
  state.clock += dt / DAY_LENGTH;
  if (state.clock >= 1) {
    state.clock -= 1;
    state.day += 1;
    state.events.push({ text: `Day ${state.day}. The island is yours again — for now.`, t: 0, ttl: 5 });
  }
  const nightNow = isNight(state.clock);
  if (nightNow && !state.wasNight) {
    state.events.push({ text: `Night ${state.day}. The tide is high — stay in the light.`, t: 0, ttl: 5 });
    sfx.night();
  }
  state.wasNight = nightNow;
  // The lighthouse keeper's first fire: a free one, so night one is fair.
  if (state.day === 1 && state.clock >= 0.1 && state.fires.length === 0) {
    state.fires.push({ x: 1130, y: 830, lit: true, flame: 0.4 });
  }
  return before;
}

function handleKeys() {
  for (const key of input.pressed) {
    if (state.phase === 'title' && (key === 'enter' || key === ' ')) {
      state.phase = 'play';
      sfx.click();
    } else if (state.phase === 'over' && key === 'r') {
      restart();
    } else if (state.phase === 'play') {
      if (key === 'e') {
        state.craftOpen = !state.craftOpen;
        sfx.click();
      } else if (key === 'q') {
        const msg = eatMeal(state);
        if (msg) state.events.push({ text: msg, t: 0, ttl: 3 });
        sfx.pickup();
      } else if (state.craftOpen && ['1', '2', '3', '4'].includes(key)) {
        const recipe = RECIPES[Number(key) - 1];
        if (recipe) {
          const msg = craft(state, recipe.id);
          if (msg) state.events.push({ text: msg, t: 0, ttl: 3.5 });
          sfx.craft();
        }
      } else if (key === 't' && state.player.inventory.torch > 0) {
        state.player.torchLit = !state.player.torchLit;
        state.events.push({ text: state.player.torchLit ? 'Torch lit.' : 'Torch doused.', t: 0, ttl: 2 });
      }
    }
  }
  input.pressed.clear();
}

function handleClick() {
  const click = input.clicked;
  input.clicked = null;
  if (!click) return;
  if (state.phase === 'title') { state.phase = 'play'; sfx.click(); return; }
  if (state.phase !== 'play') return;
  if (state.craftOpen) {
    // Clicking anywhere closes the workbench; the keeper gets back to work.
    state.craftOpen = false;
    return;
  }
  const camera = cameraFor(state.player, 0);
  const world = screenToWorld(click, camera);
  const gathered = tryGather(state, world.x, world.y);
  if (gathered) { sfx.gather(); return; }
  const hit = swingLantern(state, world.x, world.y);
  if (hit) sfx.hit();
}

function update(dt) {
  state.time += dt;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 18);
  for (const f of state.floats) f.t += dt;
  state.floats = state.floats.filter((f) => f.t < f.ttl);
  for (const ev of state.events) ev.t += dt;
  state.events = state.events.filter((ev) => ev.t < ev.ttl);
  state.weather.update(dt);
  if (state.phase !== 'play') return;
  advanceClock(dt);
  updateNodes(state, dt);
  updatePlayer(state, input, dt);
  spawnHusks(state, dt);
  updateHusks(state, dt);
  for (const f of state.fires) if (f.lit) f.flame += dt;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  handleKeys();
  handleClick();
  update(dt);
  const camera = cameraFor(state.player, state.shake);
  drawScreen(ctx, state, camera, state.time);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
