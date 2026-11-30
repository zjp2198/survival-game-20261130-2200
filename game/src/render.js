// Emberfall Hollow — everything the player sees, drawn on one canvas.
// One clear job: turn the world state into a vivid picture and a readable HUD.
import {
  VIEW_WIDTH, VIEW_HEIGHT, WORLD_WIDTH, WORLD_HEIGHT,
  PLAYER_RADIUS, FIRE_LIGHT_RADIUS,
  KIND_TREE, KIND_ROCK, KIND_BUSH, KIND_MUSHROOM, KIND_FLOWER,
  SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER,
  GAME_TITLE, GAME_TAGLINE,
} from './config.js';
import { daylight, isNight, clockLabel, nightLabel, scoreOf, recipeList, fireLightAt } from './world.js';

export const SCREEN_TITLE_ID = SCREEN_TITLE;
export const SCREEN_PLAY_ID = SCREEN_PLAY;
export const SCREEN_OVER_ID = SCREEN_OVER;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function mixColor(c1, c2, t) {
  return [
    Math.round(lerp(c1[0], c2[0], t)),
    Math.round(lerp(c1[1], c2[1], t)),
    Math.round(lerp(c1[2], c2[2], t)),
  ];
}

function css(rgb, alpha) {
  return alpha === undefined ? `rgb(${rgb[0]},${rgb[1]},${rgb[2]})` : `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha})`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPine(ctx, x, y, size, sway, night) {
  const s = size;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(sway) * 0.02);
  ctx.fillStyle = night ? '#4a3220' : '#6b4423';
  ctx.fillRect(-4 * s, -26 * s, 8 * s, 28 * s);
  const layers = [
    { w: 62, y: -18, c: night ? '#1d4a2a' : '#2e7d32' },
    { w: 50, y: -38, c: night ? '#22603a' : '#388e3c' },
    { w: 36, y: -56, c: night ? '#2a7a44' : '#43a047' },
    { w: 22, y: -72, c: night ? '#358f52' : '#66bb6a' },
  ];
  for (const layer of layers) {
    ctx.fillStyle = layer.c;
    ctx.beginPath();
    ctx.moveTo(0, layer.y - 16 * s);
    ctx.lineTo(layer.w / 2 * s, layer.y + 8 * s);
    ctx.lineTo(-layer.w / 2 * s, layer.y + 8 * s);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawRock(ctx, x, y, size, night) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = night ? '#5a6472' : '#8d9aa8';
  ctx.beginPath();
  ctx.moveTo(-22 * size, 8);
  ctx.lineTo(-14 * size, -16 * size);
  ctx.lineTo(6 * size, -20 * size);
  ctx.lineTo(22 * size, -4 * size);
  ctx.lineTo(16 * size, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = night ? '#6e7a88' : '#aab6c2';
  ctx.beginPath();
  ctx.moveTo(-14 * size, -16 * size);
  ctx.lineTo(6 * size, -20 * size);
  ctx.lineTo(10 * size, -8 * size);
  ctx.lineTo(-6 * size, -4 * size);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBush(ctx, x, y, size, night, phase) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = night ? '#1e4d2b' : '#2f7a3d';
  for (const [ox, oy, r] of [[-14, -8, 16], [10, -10, 18], [0, -18, 17]]) {
    ctx.beginPath();
    ctx.arc(ox * size, oy * size, r * size, 0, Math.PI * 2);
    ctx.fill();
  }
  const bob = Math.sin(phase) * 1.5;
  ctx.fillStyle = night ? '#a33a55' : '#e26d8d';
  for (const [ox, oy] of [[-12, -14], [4, -22], [14, -10], [-2, -6]]) {
    ctx.beginPath();
    ctx.arc(ox * size, (oy + bob) * size, 4.2 * size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawMushroom(ctx, x, y, size, night) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#e8e0c8';
  ctx.fillRect(-2.5 * size, -10 * size, 5 * size, 12 * size);
  ctx.fillStyle = night ? '#8a3a4a' : '#d94f5c';
  ctx.beginPath();
  ctx.arc(0, -10 * size, 11 * size, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff3e0';
  for (const [ox, oy] of [[-5, -14], [3, -17], [6, -12]]) {
    ctx.beginPath();
    ctx.arc(ox * size, oy * size, 2 * size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFlower(ctx, x, y, size, night, phase) {
  const sway = Math.sin(phase) * 2;
  ctx.save();
  ctx.translate(x + sway, y);
  ctx.strokeStyle = night ? '#2c5a34' : '#3d8a46';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -14 * size);
  ctx.stroke();
  ctx.fillStyle = night ? '#b98a3a' : '#ffd54f';
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 5 * size, -14 * size + Math.sin(a) * 5 * size, 3.4 * size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ff8a65';
  ctx.beginPath();
  ctx.arc(0, -14 * size, 3 * size, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCampfire(ctx, fire, night, time) {
  const flick = Math.sin(fire.flame * 9) * 0.12 + Math.sin(fire.flame * 23) * 0.06;
  ctx.save();
  ctx.translate(fire.x, fire.y);
  ctx.fillStyle = '#7a7f88';
  for (const [ox, oy] of [[-16, 4], [16, 4], [0, 8], [-8, 8], [9, 7]]) {
    ctx.beginPath();
    ctx.arc(ox, oy, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#5d3a1e';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-14, 6);
  ctx.lineTo(14, -2);
  ctx.moveTo(14, 6);
  ctx.lineTo(-14, -2);
  ctx.stroke();
  if (fire.lit) {
    const glow = ctx.createRadialGradient(0, -10, 4, 0, -10, FIRE_LIGHT_RADIUS * 0.55);
    glow.addColorStop(0, 'rgba(255,170,60,0.5)');
    glow.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-FIRE_LIGHT_RADIUS * 0.55, -FIRE_LIGHT_RADIUS * 0.55, FIRE_LIGHT_RADIUS * 1.1, FIRE_LIGHT_RADIUS * 1.1);
    const h = 34 * (0.85 + flick) * (0.5 + fire.fuel / 200);
    ctx.fillStyle = '#ff6d00';
    ctx.beginPath();
    ctx.moveTo(0, -10 - h);
    ctx.quadraticCurveTo(14, -18, 10, -4);
    ctx.quadraticCurveTo(4, 2, 0, 0);
    ctx.quadraticCurveTo(-5, 2, -10, -4);
    ctx.quadraticCurveTo(-13, -18, 0, -10 - h);
    ctx.fill();
    ctx.fillStyle = '#ffca28';
    ctx.beginPath();
    ctx.moveTo(0, -8 - h * 0.55);
    ctx.quadraticCurveTo(8, -14, 5, -2);
    ctx.quadraticCurveTo(0, 2, -5, -2);
    ctx.quadraticCurveTo(-8, -14, 0, -8 - h * 0.55);
    ctx.fill();
  } else {
    ctx.fillStyle = '#3a3f46';
    ctx.beginPath();
    ctx.arc(0, -2, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawWolf(ctx, wolf, night) {
  ctx.save();
  ctx.translate(wolf.x, wolf.y);
  const facing = wolf.angle !== undefined ? wolf.angle : 0;
  ctx.rotate(facing);
  const s = wolf.size;
  const bob = Math.sin(wolf.phase + performance.now() / 300) * 1.5;
  ctx.fillStyle = night ? '#4a4f5e' : '#6d7386';
  ctx.beginPath();
  ctx.ellipse(0, bob, 30 * s, 13 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-26 * s, bob - 2, 10 * s, 7 * s, 0.5, 0, Math.PI * 2);
  ctx.fill();
  // Head with ears and snout.
  ctx.beginPath();
  ctx.arc(28 * s, bob, 13 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(20 * s, bob - 10 * s);
  ctx.lineTo(24 * s, bob - 20 * s);
  ctx.lineTo(29 * s, bob - 10 * s);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(30 * s, bob - 10 * s);
  ctx.lineTo(34 * s, bob - 20 * s);
  ctx.lineTo(38 * s, bob - 10 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = night ? '#3a3f4e' : '#565b6d';
  ctx.beginPath();
  ctx.ellipse(40 * s, bob + 2, 7 * s, 5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  // Eyes: red at night, amber by day.
  ctx.fillStyle = night ? '#ff2e2e' : '#ffb300';
  ctx.beginPath();
  ctx.arc(30 * s, bob - 4 * s, 2.6 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(30 * s, bob + 6 * s, 2.6 * s, 0, Math.PI * 2);
  ctx.fill();
  // Legs.
  ctx.strokeStyle = night ? '#3f4456' : '#5d6274';
  ctx.lineWidth = 4 * s;
  ctx.lineCap = 'round';
  const legSwing = Math.sin(wolf.phase * 2 + performance.now() / 140) * 5;
  for (const [lx, ly] of [[-16, 8], [-8, -9], [12, 8], [18, -9]]) {
    ctx.beginPath();
    ctx.moveTo(lx * s, ly * s);
    ctx.lineTo(lx * s + legSwing, ly * s + 12 * s);
    ctx.stroke();
  }
  ctx.restore();
  if (wolf.state === 'circle') {
    ctx.fillStyle = '#ff5252';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', wolf.x, wolf.y - 34);
  }
}

function drawPlayer(ctx, player, world, night) {
  const p = player;
  const bob = p.moving ? Math.abs(Math.sin(p.walkCycle)) * 3 : Math.sin(world.elapsed * 2) * 1;
  ctx.save();
  ctx.translate(p.x, p.y - bob);
  if (p.hurtFlash > 0) ctx.globalAlpha = 0.6 + Math.sin(p.hurtFlash * 30) * 0.3;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak body.
  ctx.fillStyle = night ? '#7a4a2b' : '#a06a35';
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.quadraticCurveTo(15, -6, 13, 12);
  ctx.quadraticCurveTo(0, 16, -13, 12);
  ctx.quadraticCurveTo(-15, -6, 0, -20);
  ctx.fill();
  // Hooded head.
  ctx.fillStyle = night ? '#8a5a34' : '#b57a42';
  ctx.beginPath();
  ctx.arc(0, -22, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = night ? '#5d3a1e' : '#8a5a2e';
  ctx.beginPath();
  ctx.arc(0, -24, 10, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  // Face.
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath();
  ctx.arc(2 * p.facing, -21, 6.5, 0, Math.PI * 2);
  ctx.fill();
  // Axe or spear in hand, swinging.
  const swingT = p.swing > 0 ? 1 - p.swing / 0.28 : 0;
  const armAngle = p.swing > 0
    ? p.swingAngle - 1.2 + swingT * 2.4
    : p.aimAngle;
  const hx = Math.cos(armAngle) * 18;
  const hy = Math.sin(armAngle) * 18 - 6;
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(hx + Math.cos(armAngle) * 16, hy + Math.sin(armAngle) * 16);
  ctx.stroke();
  if (world.inventory.spear > 0) {
    ctx.strokeStyle = '#c8ccd4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(hx - Math.cos(armAngle) * 8, hy - Math.sin(armAngle) * 8);
    ctx.lineTo(hx + Math.cos(armAngle) * 26, hy + Math.sin(armAngle) * 26);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#9aa4b0';
    ctx.beginPath();
    ctx.arc(hx + Math.cos(armAngle) * 20, hy + Math.sin(armAngle) * 20, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  if (p.swing > 0) {
    ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - swingT)})`;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, -6, PLAYER_RADIUS + 26, p.swingAngle - 1.1, p.swingAngle + 1.1);
    ctx.stroke();
  }
  // Torch glow on the player.
  if (world.inventory.torch > 0) {
    ctx.fillStyle = '#ffca28';
    ctx.beginPath();
    ctx.arc(-hx * 0.4, -hy * 0.4 - 4, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBar(ctx, x, y, w, h, frac, fill, label, valueText) {
  ctx.fillStyle = 'rgba(10,14,20,0.72)';
  roundRect(ctx, x, y, w, h, 7);
  ctx.fill();
  ctx.fillStyle = fill;
  const inner = Math.max(0, Math.min(1, frac)) * (w - 4);
  if (inner > 2) {
    roundRect(ctx, x + 2, y + 2, inner, h - 4, 5);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, h, 7);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 8, y + h / 2 + 0.5);
  ctx.textAlign = 'right';
  ctx.fillText(valueText, x + w - 8, y + h / 2 + 0.5);
}

function drawHud(ctx, world) {
  const p = world.player;
  const night = isNight(world);
  // Top-left: vitals panel.
  ctx.save();
  ctx.fillStyle = 'rgba(12,18,26,0.66)';
  roundRect(ctx, 14, 14, 268, 118, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1;
  roundRect(ctx, 14, 14, 268, 118, 12);
  ctx.stroke();
  drawBar(ctx, 26, 26, 244, 22, p.health / 100, '#e5484d', '♥ HEALTH', `${Math.ceil(p.health)}`);
  drawBar(ctx, 26, 56, 244, 22, p.hunger / 100, '#f5a623', '🍖 HUNGER', `${Math.ceil(p.hunger)}`);
  drawBar(ctx, 26, 86, 244, 22, p.stamina / 100, '#43a047', '⚡ STAMINA', `${Math.ceil(p.stamina)}`);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(nightLabel(world), 26, 122);
  ctx.restore();

  // Top-center: day/night dial.
  ctx.save();
  const cx = VIEW_WIDTH / 2;
  ctx.fillStyle = 'rgba(12,18,26,0.66)';
  roundRect(ctx, cx - 150, 14, 300, 72, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  roundRect(ctx, cx - 150, 14, 300, 72, 12);
  ctx.stroke();
  const cycleFrac = world.time / 185;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, 56, 13, Math.PI, 0);
  ctx.stroke();
  const sunAngle = Math.PI + cycleFrac * Math.PI;
  const sunX = cx + Math.cos(sunAngle) * 13;
  const sunY = 56 + Math.sin(sunAngle) * 13;
  ctx.fillStyle = night ? '#e8eaf6' : '#ffd54f';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(clockLabel(world), cx, 32);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = night ? '#b0b8ff' : '#ffe082';
  ctx.fillText(night ? '🌙 Night — wolves hunt' : '☀ Day — gather & build', cx, 80);
  ctx.restore();

  // Top-right: score panel.
  ctx.save();
  ctx.fillStyle = 'rgba(12,18,26,0.66)';
  roundRect(ctx, VIEW_WIDTH - 214, 14, 200, 86, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  roundRect(ctx, VIEW_WIDTH - 214, 14, 200, 86, 12);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`SCORE ${scoreOf(world)}`, VIEW_WIDTH - 200, 36);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#ffd54f';
  ctx.fillText(`Nights survived: ${world.night - 1}`, VIEW_WIDTH - 200, 58);
  ctx.fillStyle = '#ff8a80';
  ctx.fillText(`Wolves slain: ${world.stats.wolvesSlain}`, VIEW_WIDTH - 200, 78);
  ctx.restore();

  // Bottom-left: inventory.
  const inv = world.inventory;
  const slots = [
    { key: 'wood', label: 'Wood', icon: '🪵', count: inv.wood },
    { key: 'stone', label: 'Stone', icon: '🪨', count: inv.stone },
    { key: 'berries', label: 'Berries', icon: '🫐', count: inv.berries },
    { key: 'cooked', label: 'Meals', icon: '🍲', count: inv.cooked },
    { key: 'torch', label: 'Torch', icon: '🔥', count: inv.torch },
    { key: 'spear', label: 'Spear', icon: '🗡', count: inv.spear },
    { key: 'bandage', label: 'Bandage', icon: '🩹', count: inv.bandage },
  ];
  ctx.save();
  const invW = slots.length * 62 + 16;
  ctx.fillStyle = 'rgba(12,18,26,0.66)';
  roundRect(ctx, 14, VIEW_HEIGHT - 78, invW, 64, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  roundRect(ctx, 14, VIEW_HEIGHT - 78, invW, 64, 12);
  ctx.stroke();
  slots.forEach((slot, i) => {
    const x = 22 + i * 62;
    const y = VIEW_HEIGHT - 70;
    ctx.fillStyle = slot.count > 0 ? 'rgba(255,213,79,0.16)' : 'rgba(255,255,255,0.06)';
    roundRect(ctx, x, y, 52, 48, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    roundRect(ctx, x, y, 52, 48, 8);
    ctx.stroke();
    ctx.font = '20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(slot.icon, x + 26, y + 22);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(`${slot.count}`, x + 26, y + 40);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '9px system-ui, sans-serif';
    ctx.fillText(slot.label, x + 26, y + 58);
  });
  ctx.restore();

  // Bottom-right: crafting panel.
  const recipes = recipeList(world);
  ctx.save();
  const panelW = 300;
  const panelH = 30 + recipes.length * 30;
  const px = VIEW_WIDTH - panelW - 14;
  const py = VIEW_HEIGHT - panelH - 14;
  ctx.fillStyle = 'rgba(12,18,26,0.72)';
  roundRect(ctx, px, py, panelW, panelH, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  roundRect(ctx, px, py, panelW, panelH, 12);
  ctx.stroke();
  ctx.fillStyle = '#ffd54f';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🛠 CRAFT  (click or press key)', px + 12, py + 19);
  recipes.forEach((r, i) => {
    const y = py + 30 + i * 30;
    ctx.fillStyle = r.has ? '#7ddc8a' : r.ok ? '#fff' : 'rgba(255,255,255,0.45)';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`[${r.keys}] ${r.label}`, px + 12, y + 12);
    ctx.textAlign = 'right';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(r.has ? '✓ owned' : r.cost, px + panelW - 12, y + 12);
    if (r.ok && !r.has) {
      ctx.fillStyle = 'rgba(125,220,138,0.25)';
      roundRect(ctx, px + 6, y, panelW - 12, 24, 6);
      ctx.fill();
    }
  });
  ctx.restore();

  // Controls hint, left-aligned just above the inventory bar.
  ctx.save();
  ctx.fillStyle = 'rgba(12,18,26,0.55)';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const hint = 'WASD move · Shift sprint · Click / Space chop · 1 eat · C cook · Q feed fire · R restart';
  const tw = ctx.measureText(hint).width;
  roundRect(ctx, 14, VIEW_HEIGHT - 102, tw + 20, 20, 10);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText(hint, 24, VIEW_HEIGHT - 88);
  ctx.restore();

  // Toasts.
  ctx.save();
  ctx.textAlign = 'center';
  world.toasts.forEach((toast, i) => {
    const alpha = Math.min(1, toast.life);
    ctx.fillStyle = `rgba(12,18,26,${0.75 * alpha})`;
    ctx.font = 'bold 14px system-ui, sans-serif';
    const w = ctx.measureText(toast.text).width + 24;
    roundRect(ctx, VIEW_WIDTH / 2 - w / 2, 88 + i * 32, w, 26, 13);
    ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    ctx.fillText(toast.text, VIEW_WIDTH / 2, 88 + i * 32 + 17);
  });
  ctx.restore();
}

function drawTitleScreen(ctx, world) {
  ctx.save();
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  grad.addColorStop(0, '#1b2f4a');
  grad.addColorStop(0.55, '#2c4a2e');
  grad.addColorStop(1, '#0e1a12');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  // Moon and pines silhouette.
  ctx.fillStyle = '#f5e9c8';
  ctx.beginPath();
  ctx.arc(VIEW_WIDTH - 220, 130, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0a140d';
  for (let x = 0; x < VIEW_WIDTH; x += 90) {
    const h = 120 + ((x * 37) % 90);
    ctx.beginPath();
    ctx.moveTo(x, VIEW_HEIGHT);
    ctx.lineTo(x + 45, VIEW_HEIGHT - h);
    ctx.lineTo(x + 90, VIEW_HEIGHT);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(VIEW_WIDTH / 2, VIEW_HEIGHT - 130, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff6d00';
  ctx.beginPath();
  ctx.moveTo(VIEW_WIDTH / 2, VIEW_HEIGHT - 190);
  ctx.quadraticCurveTo(VIEW_WIDTH / 2 + 22, VIEW_HEIGHT - 150, VIEW_WIDTH / 2, VIEW_HEIGHT - 118);
  ctx.quadraticCurveTo(VIEW_WIDTH / 2 - 22, VIEW_HEIGHT - 150, VIEW_WIDTH / 2, VIEW_HEIGHT - 190);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText(GAME_TITLE, VIEW_WIDTH / 2, 190);
  ctx.fillStyle = '#fff';
  ctx.font = '20px Georgia, serif';
  ctx.fillText(GAME_TAGLINE, VIEW_WIDTH / 2, 232);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  const lines = [
    'Gather wood, stone and berries by day — chop pines, crack rocks, pick the pink bushes.',
    'Craft a campfire (3), cook your berries (C), forge a spear (5) before dark.',
    'Wolves hunt at night and fear firelight. Eat (1), keep the fire fed (Q), survive.',
    '',
    'WASD / arrows to move · Shift to sprint · Click or Space to chop & fight',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_WIDTH / 2, 300 + i * 30));
  ctx.fillStyle = '#ffd54f';
  ctx.font = 'bold 22px system-ui, sans-serif';
  const pulse = 0.6 + Math.sin(world.elapsed * 3) * 0.4;
  ctx.globalAlpha = pulse;
  ctx.fillText('— Press ENTER or click to begin —', VIEW_WIDTH / 2, 520);
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawGameOver(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,10,16,0.78)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff8a80';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText('The hollow claims you…', VIEW_WIDTH / 2, 240);
  ctx.fillStyle = '#fff';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(`You survived ${world.night - 1} night${world.night - 1 === 1 ? '' : 's'} · Score ${scoreOf(world)}`, VIEW_WIDTH / 2, 300);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText(`Wood gathered ${world.gathered.wood} · Stone ${world.gathered.stone} · Berries ${world.gathered.berries}`, VIEW_WIDTH / 2, 340);
  ctx.fillText(`Campfires built ${world.stats.firesBuilt} · Meals cooked ${world.stats.mealsCooked} · Wolves slain ${world.stats.wolvesSlain}`, VIEW_WIDTH / 2, 368);
  ctx.fillStyle = '#ffd54f';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Press R to try again — the wolves are waiting.', VIEW_WIDTH / 2, 440);
  ctx.restore();
}

export function renderGame(ctx, world) {
  const p = world.player;
  const night = isNight(world);
  const light = daylight(world);
  const camX = clamp(p.x - VIEW_WIDTH / 2, 0, WORLD_WIDTH - VIEW_WIDTH);
  const camY = clamp(p.y - VIEW_HEIGHT / 2, 0, WORLD_HEIGHT - VIEW_HEIGHT);
  world.camera = { x: camX, y: camY };

  if (world.screen === SCREEN_TITLE) {
    drawTitleScreen(ctx, world);
    return;
  }

  // Sky-tinted ground.
  const dayGrass = [111, 174, 78];
  const duskGrass = [146, 122, 74];
  const nightGrass = [26, 48, 44];
  let grass = mixColor(dayGrass, duskGrass, clamp(1 - light, 0, 1) * 0.7);
  grass = mixColor(grass, nightGrass, night ? 0.75 : 0);
  const ground = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  ground.addColorStop(0, css(mixColor(grass, [255, 255, 255], 0.06)));
  ground.addColorStop(1, css(mixColor(grass, [0, 0, 0], 0.18)));
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  ctx.save();
  ctx.translate(-camX, -camY);

  // Mown clearing around the spawn.
  ctx.fillStyle = css(mixColor(grass, [255, 255, 255], 0.1), 0.8);
  ctx.beginPath();
  ctx.ellipse(world.clearing.x, world.clearing.y, world.clearing.r, world.clearing.r * 0.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pond.
  ctx.fillStyle = night ? '#16324a' : '#4a90c2';
  ctx.beginPath();
  ctx.ellipse(world.pond.x, world.pond.y, world.pond.rx, world.pond.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = night ? '#1d4258' : '#6fb3dd';
  ctx.beginPath();
  ctx.ellipse(world.pond.x - 20, world.pond.y - 12, world.pond.rx * 0.7, world.pond.ry * 0.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(world.pond.x, world.pond.y, world.pond.rx, world.pond.ry, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Grass tufts (deterministic pseudo-random from position).
  ctx.strokeStyle = css(mixColor(grass, [0, 0, 0], 0.25));
  ctx.lineWidth = 2;
  for (let gx = 40; gx < WORLD_WIDTH; gx += 74) {
    for (let gy = 40; gy < WORLD_HEIGHT; gy += 68) {
      const hash = ((gx * 73856093) ^ (gy * 19349663)) >>> 0;
      if (hash % 5 !== 0) continue;
      const x = gx + (hash % 40);
      const y = gy + ((hash >> 5) % 36);
      if (x < camX - 40 || x > camX + VIEW_WIDTH + 40 || y < camY - 40 || y > camY + VIEW_HEIGHT + 40) continue;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 3, y - 9);
      ctx.moveTo(x + 3, y);
      ctx.lineTo(x + 5, y - 10);
      ctx.stroke();
    }
  }

  // Entities sorted by y so nearer things overlap farther ones.
  const drawables = [];
  for (const res of world.resources) {
    if (!res.alive) continue;
    if (res.x < camX - 80 || res.x > camX + VIEW_WIDTH + 80 || res.y < camY - 120 || res.y > camY + VIEW_HEIGHT + 80) continue;
    drawables.push({ y: res.y, draw: () => {
      if (res.kind === KIND_TREE) drawPine(ctx, res.x, res.y, res.size, res.phase, night);
      else if (res.kind === KIND_ROCK) drawRock(ctx, res.x, res.y, res.size, night);
      else if (res.kind === KIND_BUSH) drawBush(ctx, res.x, res.y, res.size, night, res.phase);
      else if (res.kind === KIND_MUSHROOM) drawMushroom(ctx, res.x, res.y, res.size, night);
      else if (res.kind === KIND_FLOWER) drawFlower(ctx, res.x, res.y, res.size, night, res.phase);
      if ((res.kind === KIND_TREE || res.kind === KIND_ROCK || res.kind === KIND_BUSH) && res.hits < (res.kind === KIND_BUSH ? 2 : 3)) {
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${res.hits} left`, res.x, res.y - 84 * res.size);
      }
    }});
  }
  for (const fire of world.fires) {
    drawables.push({ y: fire.y + 4, draw: () => drawCampfire(ctx, fire, night, world.elapsed) });
  }
  for (const wolf of world.wolves) {
    if (wolf.health <= 0 && wolf.state !== 'flee') continue;
    drawables.push({ y: wolf.y, draw: () => drawWolf(ctx, wolf, night) });
  }
  drawables.push({ y: p.y, draw: () => drawPlayer(ctx, p, world, night) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();

  // Particles and floaters.
  for (const pt of world.particles) {
    ctx.globalAlpha = clamp(pt.life / pt.max, 0, 1);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const f of world.floaters) {
    ctx.globalAlpha = clamp(f.life, 0, 1);
    ctx.fillStyle = f.color;
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;

  // Fireflies at night.
  if (night) {
    for (const fly of world.fireflies) {
      const fx = fly.x + Math.sin(world.elapsed * fly.speed + fly.phase) * 24;
      const fy = fly.y + Math.cos(world.elapsed * fly.speed * 0.8 + fly.phase) * 18;
      if (fx < camX - 20 || fx > camX + VIEW_WIDTH + 20 || fy < camY - 20 || fy > camY + VIEW_HEIGHT + 20) continue;
      const glow = 0.4 + 0.6 * Math.abs(Math.sin(world.elapsed * 2 + fly.phase));
      ctx.fillStyle = `rgba(190,255,120,${glow})`;
      ctx.beginPath();
      ctx.arc(fx, fy, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();

  // Rain streaks over the world.
  if (world.rain.active) {
    ctx.save();
    ctx.strokeStyle = 'rgba(180,200,230,0.4)';
    ctx.lineWidth = 1.5;
    for (const drop of world.rain.drops) {
      const sx = drop.x - camX;
      const sy = drop.y - camY;
      if (sx < -20 || sx > VIEW_WIDTH + 20 || sy < -20 || sy > VIEW_HEIGHT + 20) continue;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - 6, sy + 18);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Night darkness with warm cut-outs around every fire and the player torch.
  if (night || light < 0.95) {
    const darkness = night ? 0.62 : (1 - light) * 0.45;
    const overlay = document.createElement('canvas');
    overlay.width = VIEW_WIDTH;
    overlay.height = VIEW_HEIGHT;
    const octx = overlay.getContext('2d');
    octx.fillStyle = `rgba(6,10,26,${darkness})`;
    octx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    octx.globalCompositeOperation = 'destination-out';
    const cut = (wx, wy, r) => {
      const g = octx.createRadialGradient(wx - camX, wy - camY, 10, wx - camX, wy - camY, r);
      g.addColorStop(0, 'rgba(0,0,0,0.95)');
      g.addColorStop(0.6, 'rgba(0,0,0,0.6)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      octx.fillStyle = g;
      octx.beginPath();
      octx.arc(wx - camX, wy - camY, r, 0, Math.PI * 2);
      octx.fill();
    };
    for (const fire of world.fires) {
      if (fire.lit) cut(fire.x, fire.y, FIRE_LIGHT_RADIUS);
    }
    cut(p.x, p.y, world.inventory.torch > 0 ? 190 : 120);
    ctx.drawImage(overlay, 0, 0);
  }

  // Stars at night.
  if (night) {
    ctx.save();
    for (const star of world.stars) {
      const sx = star.x - camX;
      const sy = star.y - camY;
      if (sx < 0 || sx > VIEW_WIDTH || sy < 0 || sy > VIEW_HEIGHT) continue;
      ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(world.elapsed + star.twinkle));
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(sx, sy, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Low-health red vignette.
  if (p.health < 30 && world.screen === SCREEN_PLAY) {
    const pulse = 0.18 + 0.12 * Math.sin(world.elapsed * 4);
    const vg = ctx.createRadialGradient(VIEW_WIDTH / 2, VIEW_HEIGHT / 2, VIEW_HEIGHT * 0.35, VIEW_WIDTH / 2, VIEW_HEIGHT / 2, VIEW_HEIGHT * 0.75);
    vg.addColorStop(0, 'rgba(200,0,0,0)');
    vg.addColorStop(1, `rgba(200,0,0,${pulse})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  }

  if (world.screen === SCREEN_PLAY) drawHud(ctx, world);
  if (world.screen === SCREEN_OVER) {
    drawHud(ctx, world);
    drawGameOver(ctx, world);
  }
}
