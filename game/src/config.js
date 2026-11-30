// Ember Tide — tuning constants and the shared palette.
// One file, one job: every number the rest of the game balances against.

export const WORLD_W = 2400;
export const WORLD_H = 1800;
export const VIEW_W = 1280;
export const VIEW_H = 800;

// A full day is 150 seconds of play: long enough to gather, short enough
// that night always feels near. Day 0.00-0.52, dusk to 0.62, night to 0.94.
export const DAY_LENGTH = 150;
export const NIGHT_START = 0.60;
export const NIGHT_END = 0.94;

export const PLAYER_SPEED = 235;
export const PLAYER_RADIUS = 17;
export const GATHER_RANGE = 92;
export const STRIKE_RANGE = 78;
export const STRIKE_ARC = 1.15;

export const MAX_HEALTH = 100;
export const MAX_HUNGER = 100;
export const MAX_WARMTH = 100;

// Hunger falls ~1 point every 2.2 s; eating a cooked clam restores 38.
export const HUNGER_DRAIN = 0.45;
// Starving drains health; a lit fire or a torch keeps the night chill off.
export const STARVE_DRAIN = 2.2;
export const CHILL_DRAIN = 1.6;
export const HUSK_HIT = 13;

// A tide husk burns out after this long inside firelight or torchlight.
export const HUSK_BURN_SECONDS = 2.5;

export const FIRE_LIGHT_RADIUS = 260;
export const TORCH_LIGHT_RADIUS = 170;
export const LANTERN_LIGHT_RADIUS = 110;

export const INVENTORY_SLOTS = [
  { id: 'wood', name: 'Driftwood', icon: '🪵', color: '#8a6b46' },
  { id: 'shell', name: 'Shellfish', icon: '🐚', color: '#e8b7c9' },
  { id: 'stone', name: 'Stone', icon: '🪨', color: '#9aa0a8' },
  { id: 'ember', name: 'Ember', icon: '🔥', color: '#ff7a2f' },
  { id: 'meal', name: 'Cooked clam', icon: '🍲', color: '#f2c14e' },
  { id: 'torch', name: 'Torch', icon: '🕯️', color: '#ffb347' },
];

// The island palette: deep teal sea, warm sand, ember orange. The HUD
// draws from the same inks so the interface reads as part of the world.
export const PALETTE = {
  seaDeep: '#123f57',
  sea: '#1d7a94',
  seaFoam: '#bfe8d8',
  sand: '#e0bd8a',
  sandDark: '#c9a26e',
  grass: '#6d8f52',
  grassDark: '#64854c',
  rock: '#8a8172',
  rockDark: '#6e675c',
  wood: '#8a6b46',
  ink: '#2b2118',
  parchment: '#f3e6c8',
  parchmentDim: '#d8c9a3',
  ember: '#ff7a2f',
  flame: '#ffc53d',
  night: '#0a1226',
};
