// Ember Tide — demo states: deterministic scenes for the screenshots.
// One file, one job: set the game up so a screenshot shows a real, played state.
// Every shot is the game's own code running — the same update and draw path
// a player sees — with the clock, the keeper and the world arranged by hand.

import { WORLD_W } from './config.js';
import { makeHusk } from './entities.js';

function placeKeeperNear(state, kind) {
  const node = state.nodes.find((n) => n.kind === kind && n.amount > 0)
    || state.nodes.find((n) => n.kind === kind);
  if (node) {
    state.player.x = node.x + 60;
    state.player.y = node.y + 40;
    state.player.face = -1;
  }
  return node;
}

function lightFire(state, x, y) {
  state.fires.push({ x, y, lit: true, flame: 1.2 });
}

function stockInventory(state, items) {
  for (const [id, n] of Object.entries(items)) state.player.inventory[id] = n;
}

/** Day on the beach: gathering driftwood beside a lit signal fire. */
function shotDay(state) {
  state.clock = 0.22; // late morning
  state.day = 1;
  state.weather.rain = 0;
  state.weather.target = 0;
  // The southernmost driftwood on the open beach, so the sand and the sea
  // fill the frame — but not so far south the camera cannot centre the keeper.
  const woods = state.nodes.filter((n) => n.kind === 'wood' && n.amount > 0 && n.y > 1150 && n.y < 1500);
  const node = (woods.length ? woods : state.nodes.filter((n) => n.kind === 'wood')).sort((a, b) => b.y - a.y)[0];
  if (node) {
    node.amount = node.max;
    state.player.x = node.x - 50;
    state.player.y = node.y + 30;
    state.player.face = 1;
    lightFire(state, node.x + 20, node.y - 80);
    state.floats.push({ x: node.x, y: node.y - 30, text: '+1 Driftwood', t: 0, ttl: 3 });
  }
  stockInventory(state, { wood: 6, shell: 4, stone: 3, ember: 1, meal: 1, torch: 1 });
  state.player.torchLit = false;
  state.events.push({ text: 'Driftwood gathered. The fire is lit — tonight it earns its keep.', t: 0, ttl: 6 });
}

/** Night on the high tide: husks closing in, rain, the fire holding the dark. */
function shotNight(state) {
  state.clock = 0.75; // deep night
  state.day = 2;
  state.weather.rain = 0.8;
  state.weather.target = 0.8;
  state.player.x = 1200;
  state.player.y = 900;
  state.player.face = 1;
  state.player.hunger = 54;
  state.player.warmth = 71;
  state.player.health = 82;
  lightFire(state, 1130, 830);
  stockInventory(state, { wood: 3, shell: 2, stone: 1, ember: 2, meal: 1, torch: 1 });
  state.player.torchLit = true;
  const p = state.player;
  const spots = [
    [p.x + 210, p.y - 130, 3], [p.x + 260, p.y + 60, 5], [p.x - 230, p.y + 90, 7],
  ];
  for (const [x, y, seed] of spots) {
    const h = makeHusk(x, y, seed);
    h.burn = 0.9;
    state.husks.push(h);
  }
  state.events.push({ text: 'Something crawls out of the tide…', t: 0, ttl: 6 });
  state.events.push({ text: 'The fire burns them back. Hold the light.', t: 0, ttl: 6 });
}

/** Dusk at the workbench: crafting open, palisade raised, stores full. */
function shotCraft(state) {
  state.clock = 0.55; // dusk, the light going gold
  state.day = 3;
  state.weather.rain = 0;
  state.weather.target = 0;
  state.player.x = 1200;
  state.player.y = 900;
  state.player.face = 1;
  lightFire(state, 1130, 830);
  state.palisades.push({ x: 1290, y: 940, angle: 0, hp: 5 });
  state.palisades.push({ x: 1290, y: 860, angle: 0, hp: 5 });
  stockInventory(state, { wood: 9, shell: 6, stone: 4, ember: 3, meal: 2, torch: 1 });
  state.craftOpen = true;
  state.events.push({ text: 'Dusk. Craft now — the tide comes with the dark.', t: 0, ttl: 6 });
}

/** Dawn after a hard night: tide out, husks burning in the first light. */
function shotDawn(state) {
  state.clock = 0.97; // first light
  state.day = 4;
  state.weather.rain = 0.15;
  state.weather.target = 0.15;
  state.player.x = 1200;
  state.player.y = 980;
  state.player.face = -1;
  state.player.health = 64;
  state.player.hunger = 41;
  lightFire(state, 1130, 830);
  stockInventory(state, { wood: 2, shell: 3, stone: 0, ember: 4, meal: 0, torch: 1 });
  state.player.torchLit = true;
  const h = makeHusk(1420, 1010, 11);
  h.burn = 1.8;
  state.husks.push(h);
  const h2 = makeHusk(980, 1080, 13);
  h2.burn = 1.2;
  state.husks.push(h2);
  state.events.push({ text: 'Dawn. The last husk burns out in the light.', t: 0, ttl: 6 });
  state.floats.push({ x: 1420, y: 980, text: '+1 ember', t: 0, ttl: 3 });
}

const SHOTS = { day: shotDay, night: shotNight, craft: shotCraft, dawn: shotDawn };

/** Read ?shot=<name> and arrange that scene. Returns the shot name or null. */
export function applyShot(state) {
  const params = new URLSearchParams(window.location.search);
  const name = params.get('shot');
  if (!name || !SHOTS[name]) return null;
  state.phase = 'play';
  SHOTS[name](state);
  return name;
}
