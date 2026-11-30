// Ember Tide — gathering and crafting: the loop that answers the night.
// One file, one job: recipes, what they cost, and what they build.

import { GATHER_RANGE } from './config.js';
import { dist } from './world.js';

export const RECIPES = [
  {
    id: 'fire', name: 'Signal Fire', cost: { wood: 4, stone: 2 },
    hint: 'A beacon the husks cannot stand. Place it near the lighthouse.',
    verb: 'Build fire',
  },
  {
    id: 'torch', name: 'Storm Torch', cost: { wood: 2, ember: 1 },
    hint: 'Carried light. Burns husks that come too close, keeps the chill off.',
    verb: 'Craft torch',
  },
  {
    id: 'meal', name: 'Cooked Clam', cost: { shell: 1 },
    hint: 'Needs a lit signal fire. Restores 38 hunger. Eat with Q.',
    verb: 'Cook clam',
    needsFire: true,
  },
  {
    id: 'palisade', name: 'Driftwood Palisade', cost: { wood: 6 },
    hint: 'A fence of lashed driftwood. Husks cannot cross it.',
    verb: 'Build palisade',
  },
];

export function canAfford(player, cost) {
  return Object.entries(cost).every(([id, n]) => (player.inventory[id] || 0) >= n);
}

export function payCost(player, cost) {
  for (const [id, n] of Object.entries(cost)) player.inventory[id] -= n;
}

export function fireLit(state) {
  return state.fires.some((f) => f.lit);
}

/** Try to craft a recipe. Returns a message for the event feed, or null. */
export function craft(state, recipeId) {
  const recipe = RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return null;
  const p = state.player;
  if (recipe.needsFire && !fireLit(state)) return 'No lit signal fire to cook at.';
  if (!canAfford(p, recipe.cost)) return `Need ${Object.entries(recipe.cost).map(([k, n]) => `${n} ${k}`).join(', ')}.`;
  payCost(p, recipe.cost);
  if (recipeId === 'fire') {
    const angle = Math.random() * Math.PI * 2;
    const fx = p.x + Math.cos(angle) * 90;
    const fy = p.y + Math.sin(angle) * 90;
    state.fires.push({ x: fx, y: fy, lit: true, flame: Math.random() * 6 });
    return 'Signal fire built — its light holds the tide back.';
  }
  if (recipeId === 'palisade') {
    state.palisades.push({ x: p.x + p.face * 70, y: p.y, angle: p.face > 0 ? 0 : Math.PI, hp: 5 });
    return 'Palisade raised. The husks will have to go around.';
  }
  if (recipeId === 'torch') {
    p.inventory.torch = Math.min(99, p.inventory.torch + 1);
    p.torchLit = true;
    return 'Storm torch lit. Carry the light with you.';
  }
  if (recipeId === 'meal') {
    p.inventory.meal = Math.min(99, p.inventory.meal + 1);
    return 'Clam cooked over the fire. Smells like survival.';
  }
  return null;
}

export function eatMeal(state) {
  const p = state.player;
  if ((p.inventory.meal || 0) <= 0) return 'Nothing cooked to eat — gather shellfish, cook at a fire.';
  p.inventory.meal -= 1;
  p.hunger = Math.min(100, p.hunger + 38);
  p.health = Math.min(100, p.health + 6);
  return 'Ate a cooked clam. +38 hunger.';
}

/** Click a node in reach: gather it, with a swing and a floating label. */
export function tryGather(state, worldX, worldY) {
  const p = state.player;
  let best = null;
  let bestD = GATHER_RANGE;
  for (const n of state.nodes) {
    if (n.amount <= 0) continue;
    const d = dist(p.x, p.y, n.x, n.y);
    if (d < bestD) { best = n; bestD = d; }
  }
  if (!best) return null;
  p.gatherAnim = 0.3;
  best.amount -= 1;
  best.timer = best.respawn;
  p.inventory[best.yields] = Math.min(99, (p.inventory[best.yields] || 0) + 1);
  const label = best.kind === 'wood' ? '+1 Driftwood' : best.kind === 'shell' ? '+1 Shellfish'
    : best.kind === 'stone' ? '+1 Stone' : '+1 Ember';
  state.floats.push({ x: best.x, y: best.y - 26, text: label, t: 0, ttl: 1.4 });
  if (best.amount <= 0) state.events.push({ text: `${best.label} gathered out — it grows back.`, t: 0, ttl: 2.5 });
  return label;
}

export function updateNodes(state, dt) {
  for (const n of state.nodes) {
    if (n.amount <= 0) {
      n.timer -= dt;
      if (n.timer <= 0) n.amount = n.max;
    }
  }
}
