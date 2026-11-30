// Ember Tide — rendering: the island, the light, and the HUD, all in one ink.
// One file, one job: everything the player sees, drawn from the same palette.

import { VIEW_W, VIEW_H, PALETTE, INVENTORY_SLOTS, FIRE_LIGHT_RADIUS, TORCH_LIGHT_RADIUS, LANTERN_LIGHT_RADIUS } from './config.js';
import { clamp, lerp, daylightAt, isNight, islandHeight, tideLevel, clockLabel } from './world.js';
import { RECIPES, canAfford, fireLit } from './crafting.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, label, icon) {
  ctx.fillStyle = 'rgba(20,16,10,0.72)';
  roundRect(ctx, x, y, w, h, 7);
  ctx.fill();
  ctx.fillStyle = fill;
  const inner = Math.max(0, Math.min(1, frac)) * (w - 4);
  if (inner > 2) { roundRect(ctx, x + 2, y + 2, inner, h - 4, 5); ctx.fill(); }
  ctx.strokeStyle = PALETTE.parchment;
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 7);
  ctx.stroke();
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${icon} ${label}`, x + 8, y + h / 2 + 0.5);
}

export function drawWorld(ctx, state, camera, time) {
  const { x: cx, y: cy } = camera;
  const tile = 120;
  const x0 = Math.max(0, Math.floor(cx / tile) * tile);
  const y0 = Math.max(0, Math.floor(cy / tile) * tile);
  const tide = tideLevel(state.clock);
  for (let y = y0; y < Math.min(1800, cy + VIEW_H + tile); y += tile) {
    for (let x = x0; x < Math.min(2400, cx + VIEW_W + tile); x += tile) {
      const h = islandHeight(x + tile / 2, y + tile / 2);
      const sx = x - cx, sy = y - cy;
      if (h < tide) {
        // Sea: deep teal with a slow swell.
        const swell = Math.sin((x + y) * 0.01 + time * 0.7) * 0.5 + 0.5;
        ctx.fillStyle = h < -0.05 ? PALETTE.seaDeep : `rgb(${18 + swell * 8},${86 + swell * 14},${110 + swell * 12})`;
        ctx.fillRect(sx, sy, tile + 1, tile + 1);
        if (h > tide - 0.05) {
          ctx.strokeStyle = 'rgba(191,232,216,0.5)';
          ctx.lineWidth = 2;
          const wave = Math.sin(x * 0.02 + time * 1.4) * 3;
          ctx.beginPath();
          ctx.moveTo(sx, sy + tile / 2 + wave);
          ctx.lineTo(sx + tile, sy + tile / 2 - wave);
          ctx.stroke();
        }
      } else if (h < 0.24) {
        ctx.fillStyle = PALETTE.sand;
        ctx.fillRect(sx, sy, tile + 1, tile + 1);
        ctx.fillStyle = 'rgba(160,120,70,0.35)';
        for (let i = 0; i < 3; i++) {
          const px = sx + ((x * 7 + y * 13 + i * 47) % tile);
          const py = sy + ((x * 11 + y * 5 + i * 29) % tile);
          ctx.fillRect(px, py, 3, 2);
        }
      } else if (h < 1.0) {
        ctx.fillStyle = (Math.floor(x / tile) + Math.floor(y / tile)) % 2 ? PALETTE.grass : PALETTE.grassDark;
        ctx.fillRect(sx, sy, tile + 1, tile + 1);
        ctx.fillStyle = 'rgba(30,50,25,0.4)';
        for (let i = 0; i < 4; i++) {
          const px = sx + ((x * 5 + y * 17 + i * 53) % tile);
          const py = sy + ((x * 9 + y * 3 + i * 31) % tile);
          ctx.fillRect(px, py, 2, 6);
        }
      } else {
        ctx.fillStyle = PALETTE.rockDark;
        ctx.fillRect(sx, sy, tile + 1, tile + 1);
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(sx, sy, tile, 4);
      }
    }
  }
  drawLighthouse(ctx, state, camera, time);
}

function drawLighthouse(ctx, state, camera, time) {
  const lx = 1200 - camera.x, ly = 640 - camera.y;
  // The lighthouse stands on the hill at the island's heart.
  ctx.fillStyle = '#3d3428';
  ctx.beginPath();
  ctx.ellipse(lx, ly + 62, 74, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8dcc0';
  ctx.beginPath();
  ctx.moveTo(lx - 26, ly + 58);
  ctx.lineTo(lx - 15, ly - 78);
  ctx.lineTo(lx + 15, ly - 78);
  ctx.lineTo(lx + 26, ly + 58);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b3402e';
  ctx.fillRect(lx - 21, ly + 8, 42, 20);
  ctx.fillRect(lx - 17, ly - 42, 34, 18);
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(lx - 19, ly - 96, 38, 20);
  const beam = isNight(state.clock);
  const glow = beam ? 0.85 + Math.sin(time * 2.2) * 0.15 : 0.55;
  ctx.fillStyle = `rgba(255,197,61,${glow})`;
  ctx.beginPath();
  ctx.arc(lx, ly - 86, 9, 0, Math.PI * 2);
  ctx.fill();
  if (beam) {
    const sweep = time * 0.5;
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = '#ffd977';
    ctx.beginPath();
    ctx.moveTo(lx, ly - 86);
    ctx.arc(lx, ly - 86, 420, sweep - 0.16, sweep + 0.16);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#2b2118';
  ctx.beginPath();
  ctx.moveTo(lx - 19, ly - 96);
  ctx.lineTo(lx, ly - 112);
  ctx.lineTo(lx + 19, ly - 96);
  ctx.closePath();
  ctx.fill();
}

function drawNode(ctx, node, camera, time) {
  const sx = node.x - camera.x, sy = node.y - camera.y;
  const bob = Math.sin(time * 1.6 + node.bob) * 2;
  ctx.save();
  ctx.translate(sx, sy + bob);
  if (node.kind === 'wood') {
    ctx.rotate(0.5);
    ctx.fillStyle = '#6d5233';
    roundRect(ctx, -22, -7, 44, 14, 6);
    ctx.fill();
    ctx.fillStyle = '#8a6b46';
    roundRect(ctx, -18, -10, 36, 8, 4);
    ctx.fill();
    ctx.fillStyle = '#5d452a';
    ctx.fillRect(-22, -2, 4, 8);
  } else if (node.kind === 'shell') {
    for (const [dx, dy, s] of [[-12, 4, 9], [8, -4, 8], [0, 8, 7]]) {
      ctx.fillStyle = '#e8b7c9';
      ctx.beginPath();
      ctx.arc(dx, dy, s, Math.PI, 0);
      ctx.fill();
      ctx.strokeStyle = '#c98ba2';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  } else if (node.kind === 'stone') {
    ctx.fillStyle = '#6b7280';
    ctx.beginPath();
    ctx.moveTo(-14, 8); ctx.lineTo(-8, -12); ctx.lineTo(6, -14); ctx.lineTo(15, 4); ctx.lineTo(8, 10);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#9aa0a8';
    ctx.beginPath();
    ctx.moveTo(-8, -12); ctx.lineTo(6, -14); ctx.lineTo(10, -2); ctx.lineTo(-4, 0);
    ctx.closePath(); ctx.fill();
  } else {
    // Ember vent: a crack in the rock, breathing orange.
    ctx.fillStyle = '#3a2a22';
    ctx.beginPath();
    ctx.ellipse(0, 4, 16, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    const pulse = 0.6 + Math.sin(time * 3 + node.bob) * 0.4;
    ctx.fillStyle = `rgba(255,122,47,${pulse})`;
    ctx.beginPath();
    ctx.ellipse(0, 2, 9, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  if (node.amount > 0) {
    ctx.fillStyle = 'rgba(243,230,200,0.9)';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(node.label, sx, sy - 46 + bob);
  }
}

function drawFire(ctx, fire, camera, time) {
  const sx = fire.x - camera.x, sy = fire.y - camera.y;
  ctx.fillStyle = '#4b5563';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 12, 34, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6d5233';
  ctx.lineWidth = 5;
  for (const a of [-0.6, 0.6]) {
    ctx.beginPath();
    ctx.moveTo(sx - 20, sy + 8);
    ctx.lineTo(sx + 20, sy - 2);
    ctx.stroke();
    ctx.save(); ctx.translate(sx, sy + 4); ctx.rotate(a); ctx.restore();
  }
  if (fire.lit) {
    const f = 1 + Math.sin(time * 9 + fire.flame) * 0.12;
    ctx.fillStyle = '#ff7a2f';
    ctx.beginPath();
    ctx.moveTo(sx - 14 * f, sy + 6);
    ctx.quadraticCurveTo(sx - 8, sy - 26 * f, sx, sy - 34 * f);
    ctx.quadraticCurveTo(sx + 8, sy - 26 * f, sx + 14 * f, sy + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffc53d';
    ctx.beginPath();
    ctx.moveTo(sx - 8, sy + 6);
    ctx.quadraticCurveTo(sx - 4, sy - 16 * f, sx, sy - 22 * f);
    ctx.quadraticCurveTo(sx + 4, sy - 16 * f, sx + 8, sy + 6);
    ctx.closePath();
    ctx.fill();
  }
}

function drawPalisade(ctx, pal, camera) {
  const sx = pal.x - camera.x, sy = pal.y - camera.y;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(pal.angle);
  ctx.fillStyle = '#6d5233';
  for (let i = -2; i <= 2; i++) {
    ctx.fillRect(i * 12 - 5, -22, 10, 44);
    ctx.beginPath();
    ctx.moveTo(i * 12 - 5, -22);
    ctx.lineTo(i * 12, -30);
    ctx.lineTo(i * 12 + 5, -22);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#8a6b46';
  ctx.fillRect(-32, -6, 64, 5);
  ctx.restore();
}

function drawPlayer(ctx, p, camera, time) {
  const sx = p.x - camera.x, sy = p.y - camera.y;
  const bob = p.moving ? Math.sin(p.steps) * 2.5 : Math.sin(time * 2) * 1;
  ctx.save();
  ctx.translate(sx, sy + bob);
  if (p.hurtFlash > 0) ctx.globalAlpha = 0.55 + Math.sin(time * 30) * 0.25;
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 16 - bob, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Oilskin coat, keeper's yellow.
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.moveTo(-13, 14);
  ctx.quadraticCurveTo(-15, -6, -8, -10);
  ctx.lineTo(8, -10);
  ctx.quadraticCurveTo(15, -6, 13, 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b9822e';
  ctx.fillRect(-13, 2, 26, 3);
  // Head + sou'wester hat
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath();
  ctx.arc(0, -16, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.arc(0, -19, 11, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(-14, -21, 28, 4);
  // Lantern in hand, swinging when striking
  const arm = p.swing > 0 ? -0.9 + (0.34 - p.swing) * 4 : 0.15;
  ctx.strokeStyle = '#2b2118';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(8 * p.face, -2);
  ctx.lineTo(8 * p.face + Math.cos(arm * p.face) * 16, -2 + Math.sin(arm) * 14 + 8);
  ctx.stroke();
  ctx.fillStyle = `rgba(255,197,61,${0.75 + Math.sin(time * 4) * 0.15})`;
  ctx.beginPath();
  ctx.arc(8 * p.face + Math.cos(arm * p.face) * 16, -2 + Math.sin(arm) * 14 + 8, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2b2118';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  if (p.gatherAnim > 0) {
    ctx.fillStyle = 'rgba(243,230,200,0.95)';
    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('gather…', 0, -38);
  }
  ctx.restore();
}

function drawHusk(ctx, h, camera, time) {
  const sx = h.x - camera.x, sy = h.y - camera.y;
  const wob = Math.sin(h.wobble) * 3;
  ctx.save();
  ctx.translate(sx, sy + wob);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 15, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // A drowned, glowing body: pale blue-green, barnacled, unmistakable.
  const burnGlow = h.burn > 0 ? h.burn / 2.5 : 0;
  ctx.fillStyle = burnGlow > 0 ? `rgb(${120 + burnGlow * 120},${190},${170})` : '#7fb5a3';
  ctx.beginPath();
  ctx.ellipse(0, 0, 15, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5d8f7d';
  ctx.beginPath();
  ctx.ellipse(-6, 12, 7, 6, 0.4, 0, Math.PI * 2);
  ctx.ellipse(7, 12, 7, 6, -0.4, 0, Math.PI * 2);
  ctx.fill();
  // Two glowing eyes, the thing you see first in the dark.
  ctx.fillStyle = `rgba(120,255,200,${0.7 + h.glow * 0.3})`;
  ctx.beginPath();
  ctx.arc(-5, -8, 3.4, 0, Math.PI * 2);
  ctx.arc(5, -8, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0a1226';
  ctx.beginPath();
  ctx.arc(-5, -8, 1.4, 0, Math.PI * 2);
  ctx.arc(5, -8, 1.4, 0, Math.PI * 2);
  ctx.fill();
  if (h.burn > 0) {
    ctx.fillStyle = `rgba(255,122,47,${0.4 + burnGlow * 0.5})`;
    ctx.beginPath();
    ctx.arc(0, -4, 10 + burnGlow * 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawLighting(ctx, state, camera, time) {
  const day = daylightAt(state.clock);
  const night = 1 - day;
  if (night < 0.05) return;
  const lights = [];
  for (const f of state.fires) if (f.lit) lights.push({ x: f.x - camera.x, y: f.y - camera.y, r: FIRE_LIGHT_RADIUS });
  const p = state.player;
  lights.push({ x: p.x - camera.x, y: p.y - camera.y, r: p.torchLit ? TORCH_LIGHT_RADIUS : LANTERN_LIGHT_RADIUS });
  const lx = 1200 - camera.x, ly = 640 - camera.y;
  if (lx > -100 && lx < VIEW_W + 100 && ly > -100 && ly < VIEW_H + 100) lights.push({ x: lx, y: ly - 86, r: 150 });
  const off = document.createElement('canvas');
  off.width = VIEW_W; off.height = VIEW_H;
  const o = off.getContext('2d');
  o.fillStyle = `rgba(6,10,30,${0.62 * night})`;
  o.fillRect(0, 0, VIEW_W, VIEW_H);
  o.globalCompositeOperation = 'destination-out';
  for (const l of lights) {
    const g = o.createRadialGradient(l.x, l.y, 10, l.x, l.y, l.r);
    g.addColorStop(0, 'rgba(0,0,0,0.95)');
    g.addColorStop(0.6, 'rgba(0,0,0,0.55)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    o.fillStyle = g;
    o.beginPath();
    o.arc(l.x, l.y, l.r, 0, Math.PI * 2);
    o.fill();
  }
  ctx.drawImage(off, 0, 0);
}

function drawRain(ctx, state, camera) {
  if (state.weather.rain < 0.05) return;
  ctx.save();
  ctx.strokeStyle = `rgba(190,210,225,${0.35 * state.weather.rain})`;
  ctx.lineWidth = 1;
  for (const d of state.weather.drops) {
    const sx = d.x - camera.x, sy = d.y - camera.y;
    if (sx < -20 || sx > VIEW_W + 20 || sy < -20 || sy > VIEW_H + 20) continue;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx - 4, sy + d.len);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFloats(ctx, state, camera) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 14px Georgia, serif';
  for (const f of state.floats) {
    const a = 1 - f.t / f.ttl;
    ctx.fillStyle = `rgba(243,230,200,${a})`;
    ctx.fillText(f.text, f.x - camera.x, f.y - camera.y - f.t * 22);
  }
}

export function drawGame(ctx, state, camera, time) {
  drawWorld(ctx, state, camera, time);
  for (const n of state.nodes) {
    if (n.amount <= 0) continue;
    if (n.x < camera.x - 60 || n.x > camera.x + VIEW_W + 60) continue;
    if (n.y < camera.y - 60 || n.y > camera.y + VIEW_H + 60) continue;
    drawNode(ctx, n, camera, time);
  }
  for (const pal of state.palisades) drawPalisade(ctx, pal, camera);
  for (const f of state.fires) drawFire(ctx, f, camera, time);
  for (const h of state.husks) drawHusk(ctx, h, camera, time);
  drawPlayer(ctx, state.player, camera, time);
  drawRain(ctx, state, camera);
  drawLighting(ctx, state, camera, time);
  drawFloats(ctx, state, camera);
}

// ---- HUD: the same parchment ink as the world ----

function drawHud(ctx, state) {
  const p = state.player;
  ctx.save();
  ctx.fillStyle = 'rgba(20,16,10,0.55)';
  roundRect(ctx, 12, 12, 300, 96, 10);
  ctx.fill();
  bar(ctx, 24, 24, 276, 20, p.health / 100, '#c94f3d', `Health ${Math.round(p.health)}`, '♥');
  bar(ctx, 24, 50, 276, 20, p.hunger / 100, '#d9a441', `Hunger ${Math.round(p.hunger)}`, '🍖');
  bar(ctx, 24, 76, 276, 20, p.warmth / 100, '#ff7a2f', `Warmth ${Math.round(p.warmth)}`, '🔥');

  // Day dial: sun and moon on one arc, so the rhythm reads at a glance.
  ctx.fillStyle = 'rgba(20,16,10,0.55)';
  roundRect(ctx, VIEW_W / 2 - 110, 12, 220, 78, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Day ${state.day} · ${clockLabel(state.clock)}`, VIEW_W / 2, 32);
  const arcX = VIEW_W / 2, arcY = 74, arcR = 22;
  ctx.strokeStyle = PALETTE.parchmentDim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(arcX, arcY, arcR, Math.PI, 0);
  ctx.stroke();
  const a = Math.PI + state.clock * Math.PI;
  const bx = arcX + Math.cos(a) * arcR, by = arcY - Math.sin(a - Math.PI) * arcR;
  ctx.fillStyle = isNight(state.clock) ? '#cfd8ff' : '#ffc53d';
  ctx.beginPath();
  ctx.arc(bx, by, 6, 0, Math.PI * 2);
  ctx.fill();

  // Objective, top right.
  ctx.fillStyle = 'rgba(20,16,10,0.55)';
  roundRect(ctx, VIEW_W - 312, 12, 300, 52, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Keep the signal fire lit.', VIEW_W - 300, 30);
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = PALETTE.parchmentDim;
  const fires = state.fires.filter((f) => f.lit).length;
  ctx.fillText(`Fires lit: ${fires} · Nights survived: ${state.day - 1} · Husks burned: ${state.kills}`, VIEW_W - 300, 50);

  // Inventory hotbar, bottom centre.
  const slotW = 86, gap = 8;
  const totalW = INVENTORY_SLOTS.length * slotW + (INVENTORY_SLOTS.length - 1) * gap;
  let x = (VIEW_W - totalW) / 2;
  const y = VIEW_H - 66;
  ctx.textAlign = 'center';
  for (let i = 0; i < INVENTORY_SLOTS.length; i++) {
    const slot = INVENTORY_SLOTS[i];
    const count = p.inventory[slot.id] || 0;
    ctx.fillStyle = 'rgba(20,16,10,0.66)';
    roundRect(ctx, x, y, slotW, 54, 8);
    ctx.fill();
    ctx.strokeStyle = count > 0 ? slot.color : 'rgba(243,230,200,0.25)';
    ctx.lineWidth = count > 0 ? 2 : 1;
    roundRect(ctx, x, y, slotW, 54, 8);
    ctx.stroke();
    ctx.font = '20px Georgia, serif';
    ctx.fillText(slot.icon, x + slotW / 2, y + 24);
    ctx.fillStyle = PALETTE.parchment;
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText(`${slot.name} ×${count}`, x + slotW / 2, y + 44);
    ctx.restore();
    ctx.save();
    x += slotW + gap;
  }
  ctx.restore();

  // Event feed, bottom left.
  ctx.save();
  ctx.textAlign = 'left';
  ctx.font = 'italic 14px Georgia, serif';
  let ey = VIEW_H - 84;
  for (const ev of state.events.slice(-3)) {
    ctx.fillStyle = `rgba(243,230,200,${Math.max(0, 1 - ev.t / ev.ttl)})`;
    ctx.fillText(ev.text, 16, ey);
    ey -= 20;
  }
  ctx.restore();
}

function drawCraftPanel(ctx, state) {
  const p = state.player;
  const w = 560, h = 300;
  const x = (VIEW_W - w) / 2, y = (VIEW_H - h) / 2 - 20;
  ctx.fillStyle = 'rgba(10,8,6,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#f3e6c8';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = '#2b2118';
  ctx.lineWidth = 2.5;
  roundRect(ctx, x, y, w, h, 12);
  ctx.stroke();
  ctx.fillStyle = '#2b2118';
  ctx.textAlign = 'center';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText("The Keeper's Workbench", VIEW_W / 2, y + 34);
  ctx.font = 'italic 14px Georgia, serif';
  ctx.fillStyle = '#6b5a3e';
  ctx.fillText('What you gather by day answers what comes by night.  (E or click to close)', VIEW_W / 2, y + 56);
  let ry = y + 84;
  ctx.textAlign = 'left';
  for (let i = 0; i < RECIPES.length; i++) {
    const r = RECIPES[i];
    const afford = canAfford(p, r.cost) && (!r.needsFire || fireLit(state));
    const costText = Object.entries(r.cost).map(([k, n]) => `${n} ${k}`).join(' + ');
    ctx.fillStyle = afford ? '#2b2118' : '#9a8a6a';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText(`${i + 1}. ${r.name} — ${costText}`, x + 24, ry);
    ctx.font = '13px Georgia, serif';
    ctx.fillStyle = '#6b5a3e';
    ctx.fillText(r.hint, x + 24, ry + 18);
    if (r.needsFire && !fireLit(state)) {
      ctx.fillStyle = '#b3402e';
      ctx.fillText('needs a lit signal fire', x + 400, ry);
    }
    ry += 48;
  }
  ctx.fillStyle = '#6b5a3e';
  ctx.font = 'italic 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Press 1–4 to craft. Driftwood burns, shellfish feed, embers light the dark.', VIEW_W / 2, y + h - 16);
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(10,18,32,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f3e6c8';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('EMBER TIDE', VIEW_W / 2, 250);
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillStyle = '#ffc53d';
  ctx.fillText('A lighthouse keeper. A rising tide. Five nights to keep the light.', VIEW_W / 2, 292);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = '#f3e6c8';
  const lines = [
    'By day, gather driftwood, shellfish and stone on the beach.',
    'Build a signal fire, cook your catch, raise a palisade.',
    'By night the tide rises and the husks crawl ashore —',
    'only firelight and your lantern burn them back.',
    '',
    'WASD to walk · click to gather and strike · E to craft · Q to eat',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 350 + i * 26));
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillStyle = '#ffc53d';
  ctx.fillText('— click or press Enter to begin —', VIEW_W / 2, 560);
  ctx.font = 'italic 14px Georgia, serif';
  ctx.fillStyle = 'rgba(243,230,200,0.75)';
  ctx.fillText('Survive 5 nights. Keep the signal fire lit.', VIEW_W / 2, 592);
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(6,10,20,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f3e6c8';
  ctx.font = 'bold 48px Georgia, serif';
  ctx.fillText('The tide takes the keeper.', VIEW_W / 2, 320);
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillStyle = '#ffc53d';
  ctx.fillText(`You kept the light for ${state.day - 1} night${state.day - 1 === 1 ? '' : 's'} and burned ${state.kills} husk${state.kills === 1 ? '' : 's'}.`, VIEW_W / 2, 366);
  ctx.font = '18px Georgia, serif';
  ctx.fillStyle = '#f3e6c8';
  ctx.fillText('Press R to keep again — the tide always comes back.', VIEW_W / 2, 420);
}

export function drawScreen(ctx, state, camera, time) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawGame(ctx, state, camera, time);
  if (state.phase === 'play' || state.phase === 'over') drawHud(ctx, state);
  if (state.craftOpen) drawCraftPanel(ctx, state);
  if (state.phase === 'title') drawTitle(ctx, state);
  if (state.phase === 'over') drawGameOver(ctx, state);
}
