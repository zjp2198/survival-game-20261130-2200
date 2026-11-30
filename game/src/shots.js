// Emberfall Hollow — deterministic screenshot scenes for ?shot=<name>.
// One clear job: pose the real game in four vivid states, then let render.js draw them.
// The scenes set world state only; every pixel comes from the game's own renderer.
import { DAY_SECONDS, NIGHT_SECONDS, SCREEN_PLAY } from './config.js';
import { createWorld, addToast } from './world.js';

function placeWolves(world, positions) {
  world.wolves = positions.map(([x, y], i) => ({
    x, y, health: 3, state: 'circle', stateTimer: 3,
    angle: Math.atan2(world.player.y - y, world.player.x - x),
    speed: 132, attackCooldown: 0, lungeTimer: 0,
    howled: false, size: 0.95 + i * 0.08, phase: i * 1.7,
  }));
}

function lightFire(world, x, y, fuel) {
  world.fires.push({ x, y, fuel: fuel || 88, lit: true, flame: 1.3 });
}

function nearResource(world, kind, dx, dy) {
  for (const res of world.resources) {
    if (res.kind === kind && res.alive) {
      res.x = world.player.x + dx;
      res.y = world.player.y + dy;
      return res;
    }
  }
  return null;
}

/** Stage `world` into the named scene and return the screen to draw. */
export function stageShot(name, world) {
  const p = world.player;
  world.screen = SCREEN_PLAY;
  world.rain.active = false;
  world.toasts = [];
  world.floaters = [];
  world.wolves = [];
  world.fires = [];

  if (name === 'night') {
    world.time = DAY_SECONDS + NIGHT_SECONDS * 0.45;
    world.night = 2;
    p.x = 1300; p.y = 950;
    p.health = 74; p.hunger = 46; p.stamina = 61;
    p.aimAngle = -0.6;
    world.inventory = { wood: 7, stone: 4, berries: 5, cooked: 2, torch: 1, spear: 1, bandage: 1 };
    world.gathered = { wood: 21, stone: 9, berries: 14 };
    world.stats = { chopped: 14, wolvesDriven: 3, wolvesSlain: 1, mealsCooked: 2, firesBuilt: 1 };
    lightFire(world, p.x + 60, p.y - 30, 88);
    placeWolves(world, [
      [p.x - 210, p.y - 150],
      [p.x + 230, p.y - 90],
      [p.x - 60, p.y + 230],
      [p.x + 260, p.y + 140],
    ]);
    world.floaters.push({ x: p.x - 210, y: p.y - 190, text: '!', color: '#ff5252', life: 9 });
    addToast(world, 'Night falls — wolves are coming. Stay near the fire!');
    return SCREEN_PLAY;
  }

  if (name === 'craft') {
    world.time = DAY_SECONDS * 0.82;
    world.night = 1;
    p.x = 1300; p.y = 950;
    p.health = 92; p.hunger = 58; p.stamina = 84;
    p.aimAngle = 0.4;
    world.inventory = { wood: 12, stone: 8, berries: 9, cooked: 4, torch: 1, spear: 0, bandage: 2 };
    world.gathered = { wood: 26, stone: 12, berries: 18 };
    world.stats = { chopped: 17, wolvesDriven: 0, wolvesSlain: 0, mealsCooked: 4, firesBuilt: 1 };
    lightFire(world, p.x + 70, p.y - 40, 76);
    nearResource(world, 'tree', -160, -120);
    nearResource(world, 'rock', 200, 90);
    nearResource(world, 'bush', -220, 110);
    addToast(world, 'Cooked 2 roast berry meals — press 1 to eat');
    world.floaters.push({ x: p.x + 70, y: p.y - 90, text: '+2 meals', color: '#ffb347', life: 9 });
    return SCREEN_PLAY;
  }

  if (name === 'hud') {
    world.time = DAY_SECONDS * 0.12;
    world.night = 3;
    p.x = 1300; p.y = 950;
    p.health = 58; p.hunger = 34; p.stamina = 42;
    p.aimAngle = -0.9;
    p.swing = 0.2;
    p.swingAngle = -0.9;
    world.inventory = { wood: 9, stone: 6, berries: 4, cooked: 1, torch: 1, spear: 1, bandage: 0 };
    world.gathered = { wood: 34, stone: 15, berries: 22 };
    world.stats = { chopped: 22, wolvesDriven: 5, wolvesSlain: 2, mealsCooked: 3, firesBuilt: 2 };
    const tree = nearResource(world, 'tree', 60, -50);
    if (tree) tree.hits = 1;
    nearResource(world, 'bush', -180, 60);
    nearResource(world, 'rock', 220, -140);
    lightFire(world, p.x - 130, p.y + 150, 54);
    world.floaters.push({ x: p.x + 60, y: p.y - 100, text: '+1 Wood', color: '#d9a05b', life: 9 });
    addToast(world, 'Dawn of day 3 — you survived another night!');
    return SCREEN_PLAY;
  }

  // Default: 'day' — bright midday gathering.
  world.time = DAY_SECONDS * 0.45;
  world.night = 1;
  p.x = 1300; p.y = 950;
  p.health = 100; p.hunger = 82; p.stamina = 90;
  p.aimAngle = -0.7;
  world.inventory = { wood: 4, stone: 2, berries: 6, cooked: 0, torch: 0, spear: 0, bandage: 0 };
  world.gathered = { wood: 11, stone: 5, berries: 8 };
  world.stats = { chopped: 8, wolvesDriven: 0, wolvesSlain: 0, mealsCooked: 0, firesBuilt: 0 };
  nearResource(world, 'tree', 90, -70);
  nearResource(world, 'tree', -190, -40);
  nearResource(world, 'bush', 170, 80);
  nearResource(world, 'rock', -120, 140);
  nearResource(world, 'mushroom', 240, -120);
  world.floaters.push({ x: p.x + 90, y: p.y - 120, text: '+1 Wood', color: '#d9a05b', life: 9 });
  world.floaters.push({ x: p.x + 170, y: p.y + 30, text: '+2 Berries', color: '#e26d8d', life: 9 });
  addToast(world, 'Chop pines, crack rocks, pick the pink bushes');
  return SCREEN_PLAY;
}

/** Build a fresh world already posed for the named scene (used by ?shot=). */
export function worldForShot(name, seed) {
  const world = createWorld(seed || 20261130);
  stageShot(name, world);
  return world;
}
