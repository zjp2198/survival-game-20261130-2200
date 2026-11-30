// Emberfall Hollow — the simulation: world, player, wolves, fire, crafting.
// One clear job: everything that happens in the hollow, step by step, no drawing.
import {
  WORLD_WIDTH, WORLD_HEIGHT, STEP, DAY_SECONDS, NIGHT_SECONDS, CYCLE_SECONDS,
  PLAYER_RADIUS, PLAYER_WALK_SPEED, PLAYER_SPRINT_SPEED, PLAYER_AXE_RANGE,
  WOLF_SPEED, WOLF_LUNGE_SPEED, WOLF_ATTACK_RANGE, WOLF_HEALTH, WOLF_BITE_DAMAGE,
  FIRE_LIGHT_RADIUS, FIRE_MAX_FUEL, FIRE_FUEL_BURN_PER_SECOND, FIRE_RAIN_BURN_MULTIPLIER,
  HUNGER_DRAIN_PER_SECOND, HEALTH_REGEN_PER_SECOND, STARVING_DAMAGE_PER_SECOND,
  STAMINA_MAX, STAMINA_SPRINT_DRAIN, STAMINA_CHOP_COST, STAMINA_REGEN_PER_SECOND,
  RECIPE_CAMPFIRE, RECIPE_TORCH, RECIPE_SPEAR, RECIPE_COOKED_MEAL, RECIPE_BANDAGE,
  KIND_TREE, KIND_ROCK, KIND_BUSH, KIND_MUSHROOM, KIND_FLOWER,
  SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, DAY_PHASE, NIGHT_PHASE,
} from './config.js';
import { mulberry32, pickInRange, pickInt, pickOne } from './random.js';

export const EVENT_OVER = 1;
export const EVENT_NIGHT = 2;
export const EVENT_DAWN = 4;

export function createWorld(seed) {
  const random = mulberry32(seed);
  const resources = [];
  const scatter = (kind, count, minGap) => {
    let placed = 0;
    let guard = 0;
    while (placed < count && guard < count * 40) {
      guard += 1;
      const x = pickInRange(random, 90, WORLD_WIDTH - 90);
      const y = pickInRange(random, 90, WORLD_HEIGHT - 90);
      if (Math.hypot(x - WORLD_WIDTH / 2, y - WORLD_HEIGHT / 2) < 190) continue;
      let clear = true;
      for (const other of resources) {
        if (Math.hypot(other.x - x, other.y - y) < minGap) { clear = false; break; }
      }
      if (!clear) continue;
      const base = { id: resources.length, kind, x, y, phase: random() * Math.PI * 2, sway: 0.4 + random() * 0.8 };
      if (kind === KIND_TREE) Object.assign(base, { hits: 3, amount: 3, size: 0.85 + random() * 0.5, alive: true });
      if (kind === KIND_ROCK) Object.assign(base, { hits: 3, amount: 3, size: 0.8 + random() * 0.5, alive: true });
      if (kind === KIND_BUSH) Object.assign(base, { hits: 2, amount: 4, size: 0.9 + random() * 0.4, alive: true, regrow: 0 });
      if (kind === KIND_MUSHROOM) Object.assign(base, { hits: 1, amount: 2, size: 0.7 + random() * 0.5, alive: true });
      if (kind === KIND_FLOWER) Object.assign(base, { hits: 0, amount: 0, size: 0.7 + random() * 0.6, alive: true });
      resources.push(base);
      placed += 1;
    }
  };
  scatter(KIND_TREE, 64, 95);
  scatter(KIND_ROCK, 30, 110);
  scatter(KIND_BUSH, 26, 120);
  scatter(KIND_MUSHROOM, 22, 100);
  scatter(KIND_FLOWER, 60, 60);

  const pond = { x: WORLD_WIDTH * 0.78, y: WORLD_HEIGHT * 0.72, rx: 190, ry: 120 };
  const clearing = { x: WORLD_WIDTH / 2, y: WORLD_HEIGHT / 2, r: 210 };
  const rain = { active: false, timer: pickInRange(random, 40, 90), drops: [] };
  for (let i = 0; i < 160; i += 1) {
    rain.drops.push({ x: random() * WORLD_WIDTH, y: random() * WORLD_HEIGHT, speed: 520 + random() * 260 });
  }

  const world = {
    seed,
    time: 8,
    night: 1,
    screen: SCREEN_TITLE,
    player: {
      x: WORLD_WIDTH / 2, y: WORLD_HEIGHT / 2 + 40, vx: 0, vy: 0,
      facing: 1, aimAngle: -Math.PI / 2, moving: false, sprinting: false,
      health: 100, hunger: 82, stamina: STAMINA_MAX,
      swing: 0, swingAngle: 0, hurtFlash: 0, walkCycle: 0,
    },
    inventory: { wood: 0, stone: 0, berries: 0, cooked: 0, torch: 0, spear: 0, bandage: 0 },
    gathered: { wood: 0, stone: 0, berries: 0 },
    fires: [],
    wolves: [],
    floaters: [],
    toasts: [],
    particles: [],
    resources,
    pond,
    clearing,
    rain,
    stats: { chopped: 0, wolvesDriven: 0, wolvesSlain: 0, mealsCooked: 0, firesBuilt: 0 },
    events: { chop: 0, pickup: 0, hurt: 0, howl: 0, craft: 0, cook: 0, fireLit: 0, nightfall: 0, dawn: 0, gameOver: 0, eat: 0, wolfDie: 0 },
    elapsed: 0,
    message: '',
    messageTimer: 0,
    fireflies: [],
    stars: [],
  };
  for (let i = 0; i < 90; i += 1) {
    world.fireflies.push({ x: random() * WORLD_WIDTH, y: random() * WORLD_HEIGHT, phase: random() * Math.PI * 2, speed: 0.3 + random() * 0.7 });
  }
  for (let i = 0; i < 140; i += 1) {
    world.stars.push({ x: random() * WORLD_WIDTH, y: random() * WORLD_HEIGHT, r: 0.6 + random() * 1.4, twinkle: random() * Math.PI * 2 });
  }
  return world;
}

export function isNight(world) {
  return world.time >= DAY_SECONDS;
}

export function phaseOf(world) {
  return isNight(world) ? NIGHT_PHASE : DAY_PHASE;
}

export function daylight(world) {
  // 0 = deep night, 1 = full day. Soft dawn/dusk ramps at the edges.
  if (!isNight(world)) {
    const t = world.time / DAY_SECONDS;
    if (t < 0.04) return 0.25 + (t / 0.04) * 0.75;
    if (t > 0.94) return 1 - ((t - 0.94) / 0.06) * 0.65;
    return 1;
  }
  const t = (world.time - DAY_SECONDS) / NIGHT_SECONDS;
  if (t < 0.05) return 0.35 - (t / 0.05) * 0.35;
  if (t > 0.92) return (t - 0.92) / 0.08 * 0.25;
  return 0;
}

export function nearestFire(world, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const fire of world.fires) {
    if (!fire.lit || fire.fuel <= 0) continue;
    const d = Math.hypot(fire.x - x, fire.y - y);
    if (d < bestDist) { bestDist = d; best = fire; }
  }
  return best ? { fire: best, dist: bestDist } : null;
}

export function fireLightAt(world, x, y) {
  let light = 0;
  for (const fire of world.fires) {
    if (!fire.lit || fire.fuel <= 0) continue;
    const d = Math.hypot(fire.x - x, fire.y - y);
    if (d < FIRE_LIGHT_RADIUS) light = Math.max(light, 1 - d / FIRE_LIGHT_RADIUS);
  }
  const p = world.player;
  if (world.inventory.torch > 0) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < 150) light = Math.max(light, (1 - d / 150) * 0.7);
  }
  return light;
}

export function addToast(world, text) {
  world.toasts.push({ text, life: 3.2 });
  if (world.toasts.length > 4) world.toasts.shift();
}

export function addFloater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color: color || '#ffe9a8', life: 1.4 });
}

export function burstParticles(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.8);
    world.particles.push({ x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - 30, life: 0.5 + Math.random() * 0.5, max: 1, color, size: 2 + Math.random() * 3 });
  }
}

function canAfford(world, recipe) {
  for (const key of Object.keys(recipe)) {
    if ((world.inventory[key] || 0) < recipe[key]) return false;
  }
  return true;
}

function payRecipe(world, recipe) {
  for (const key of Object.keys(recipe)) world.inventory[key] -= recipe[key];
}

function spawnWolf(world, random) {
  const p = world.player;
  const angle = random() * Math.PI * 2;
  const dist = 700 + random() * 300;
  const x = Math.max(60, Math.min(WORLD_WIDTH - 60, p.x + Math.cos(angle) * dist));
  const y = Math.max(60, Math.min(WORLD_HEIGHT - 60, p.y + Math.sin(angle) * dist));
  world.wolves.push({
    x, y, health: WOLF_HEALTH, state: 'stalk', stateTimer: 1 + random() * 2,
    angle, speed: WOLF_SPEED * (0.9 + random() * 0.25), attackCooldown: 0,
    lungeTimer: 0, howled: false, size: 0.9 + random() * 0.3, phase: random() * Math.PI * 2,
  });
}

function harvestResource(world, res, amount, label, color) {
  res.hits -= 1;
  world.events.pickup += 1;
  burstParticles(world, res.x, res.y - 20, color, 10, 120);
  if (res.hits <= 0) {
    res.alive = false;
    if (res.kind === KIND_BUSH) res.regrow = 55;
    addFloater(world, res.x, res.y - 40, `+${amount} ${label}`, color);
    world.stats.chopped += 1;
  } else {
    addFloater(world, res.x, res.y - 40, `+${amount} ${label}`, color);
  }
}

function swingAxe(world, aimAngle) {
  const p = world.player;
  if (p.stamina < STAMINA_CHOP_COST) {
    addToast(world, 'Too tired to swing — stamina low');
    return;
  }
  p.stamina -= STAMINA_CHOP_COST;
  p.swing = 0.28;
  p.swingAngle = aimAngle;
  world.events.chop += 1;
  const reachX = p.x + Math.cos(aimAngle) * PLAYER_AXE_RANGE * 0.7;
  const reachY = p.y + Math.sin(aimAngle) * PLAYER_AXE_RANGE * 0.7;
  // Wolves first: a swing that connects drives them off or slays them.
  for (const wolf of world.wolves) {
    const d = Math.hypot(wolf.x - p.x, wolf.y - p.y);
    if (d > PLAYER_AXE_RANGE + 14) continue;
    const angleTo = Math.atan2(wolf.y - p.y, wolf.x - p.x);
    let diff = Math.abs(angleTo - aimAngle);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff > 1.4) continue;
    const damage = world.inventory.spear > 0 ? 2 : 1;
    wolf.health -= damage;
    wolf.state = 'flee';
    wolf.stateTimer = 1.6;
    burstParticles(world, wolf.x, wolf.y, '#c94f4f', 12, 160);
    if (wolf.health <= 0) {
      world.events.wolfDie += 1;
      world.stats.wolvesSlain += 1;
      addFloater(world, wolf.x, wolf.y - 30, 'Wolf driven off!', '#ffb3b3');
      addToast(world, 'Wolf slain — the pack keeps its distance tonight');
    } else {
      addFloater(world, wolf.x, wolf.y - 30, 'Hit!', '#ffb3b3');
    }
  }
  // Then the nearest harvestable thing inside the swing arc.
  let best = null;
  let bestDist = Infinity;
  for (const res of world.resources) {
    if (!res.alive || res.hits <= 0) continue;
    const d = Math.hypot(res.x - reachX, res.y - reachY);
    if (d < 62 && d < bestDist) { bestDist = d; best = res; }
  }
  if (best) {
    if (best.kind === KIND_TREE) {
      world.inventory.wood += 1; world.gathered.wood += 1;
      harvestResource(world, best, 1, 'Wood', '#d9a05b');
    } else if (best.kind === KIND_ROCK) {
      world.inventory.stone += 1; world.gathered.stone += 1;
      harvestResource(world, best, 1, 'Stone', '#b8c0cc');
    } else if (best.kind === KIND_BUSH) {
      world.inventory.berries += 2; world.gathered.berries += 2;
      harvestResource(world, best, 2, 'Berries', '#e26d8d');
    } else if (best.kind === KIND_MUSHROOM) {
      world.inventory.berries += 1; world.gathered.berries += 1;
      harvestResource(world, best, 1, 'Mushroom', '#e8b4d8');
    }
    return;
  }
  // A whiff still rustles the grass.
  burstParticles(world, reachX, reachY, '#8fae6b', 4, 60);
}

function craftCampfire(world) {
  const p = world.player;
  if (!canAfford(world, RECIPE_CAMPFIRE)) {
    addToast(world, 'Campfire needs 5 wood + 3 stone');
    return;
  }
  payRecipe(world, RECIPE_CAMPFIRE);
  world.fires.push({ x: p.x + Math.cos(p.aimAngle) * 52, y: p.y + Math.sin(p.aimAngle) * 52, fuel: FIRE_MAX_FUEL, lit: true, flame: Math.random() * 10 });
  world.events.craft += 1;
  world.events.fireLit += 1;
  world.stats.firesBuilt += 1;
  burstParticles(world, p.x, p.y - 20, '#ffb347', 18, 140);
  addToast(world, 'Campfire lit! Wolves fear the firelight — keep it fed (Q)');
}

function craftTorch(world) {
  if (!canAfford(world, RECIPE_TORCH)) { addToast(world, 'Torch needs 2 wood + 1 berry'); return; }
  payRecipe(world, RECIPE_TORCH);
  world.inventory.torch += 1;
  world.events.craft += 1;
  addToast(world, 'Torch crafted — a small light that follows you');
}

function craftSpear(world) {
  if (world.inventory.spear > 0) { addToast(world, 'You already carry a spear'); return; }
  if (!canAfford(world, RECIPE_SPEAR)) { addToast(world, 'Spear needs 4 wood + 2 stone'); return; }
  payRecipe(world, RECIPE_SPEAR);
  world.inventory.spear = 1;
  world.events.craft += 1;
  addToast(world, 'Spear crafted — your axe swings hit wolves twice as hard');
}

function craftBandage(world) {
  if (!canAfford(world, RECIPE_BANDAGE)) { addToast(world, 'Bandage needs 2 berries + 1 wood'); return; }
  payRecipe(world, RECIPE_BANDAGE);
  world.inventory.bandage += 1;
  world.events.craft += 1;
  addToast(world, 'Bandage crafted — press 2 to use it (+25 health)');
}

function useBandage(world) {
  if (world.inventory.bandage <= 0) { addToast(world, 'No bandage — craft one with 2 berries + 1 wood'); return; }
  if (world.player.health >= 100) { addToast(world, 'Already at full health'); return; }
  world.inventory.bandage -= 1;
  world.player.health = Math.min(100, world.player.health + 25);
  world.events.eat += 1;
  addFloater(world, world.player.x, world.player.y - 44, '+25 HP', '#7ddc8a');
}

function eatBerries(world) {
  const p = world.player;
  if (world.inventory.cooked > 0) {
    world.inventory.cooked -= 1;
    p.hunger = Math.min(100, p.hunger + 34);
    p.health = Math.min(100, p.health + 6);
    world.events.eat += 1;
    addFloater(world, p.x, p.y - 44, '+34 food', '#ffb347');
    return;
  }
  if (world.inventory.berries > 0) {
    world.inventory.berries -= 1;
    p.hunger = Math.min(100, p.hunger + 9);
    world.events.eat += 1;
    addFloater(world, p.x, p.y - 44, '+9 food', '#e26d8d');
    return;
  }
  addToast(world, 'Nothing to eat — gather berries from the pink bushes');
}

function cookMeal(world) {
  const near = nearestFire(world, world.player.x, world.player.y);
  if (!near || near.dist > 120) { addToast(world, 'Stand by your campfire to cook (C)'); return; }
  if (!canAfford(world, RECIPE_COOKED_MEAL)) { addToast(world, 'Cooking needs 3 berries'); return; }
  payRecipe(world, RECIPE_COOKED_MEAL);
  world.inventory.cooked += 2;
  world.events.cook += 1;
  world.stats.mealsCooked += 1;
  burstParticles(world, near.fire.x, near.fire.y - 16, '#ffb347', 12, 90);
  addToast(world, 'Cooked 2 roast berry meals — press 1 to eat');
}

function feedFire(world) {
  const near = nearestFire(world, world.player.x, world.player.y);
  if (!near || near.dist > 130) { addToast(world, 'No lit campfire nearby to feed'); return; }
  if (world.inventory.wood <= 0) { addToast(world, 'No wood to feed the fire — chop a pine'); return; }
  world.inventory.wood -= 1;
  near.fire.fuel = Math.min(FIRE_MAX_FUEL, near.fire.fuel + 34);
  world.events.fireLit += 1;
  addFloater(world, near.fire.x, near.fire.y - 40, '+fuel', '#ffb347');
}

export function resetWorld(world) {
  const fresh = createWorld(world.seed);
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
  world.screen = SCREEN_PLAY;
}

export function stepWorld(world, input, dt) {
  const p = world.player;
  const queues = input.consumeQueues();
  if (world.screen === SCREEN_TITLE) {
    if (queues.start || queues.swing || input.anyKey) {
      world.screen = SCREEN_PLAY;
      input.anyKey = false;
    }
    world.elapsed += dt;
    return 0;
  }
  if (world.screen === SCREEN_OVER) {
    if (queues.restart || queues.start) resetWorld(world);
    world.elapsed += dt;
    return 0;
  }

  let events = 0;
  const wasNight = isNight(world);
  world.time += dt;
  if (world.time >= CYCLE_SECONDS) {
    world.time -= CYCLE_SECONDS;
    world.night += 1;
    world.events.dawn += 1;
    events |= EVENT_DAWN;
    addToast(world, `Dawn of day ${world.night} — you survived another night!`);
  }
  const nightNow = isNight(world);
  if (nightNow && !wasNight) {
    world.events.nightfall += 1;
    events |= EVENT_NIGHT;
    addToast(world, 'Night falls — wolves are coming. Stay near the fire!');
    const count = Math.min(2 + world.night, 6);
    for (let i = 0; i < count; i += 1) spawnWolf(world, Math.random);
    if (world.fires.length === 0) addToast(world, 'No campfire yet! Craft one with 3 — 5 wood, 3 stone');
  }

  // Rain comes and goes.
  world.rain.timer -= dt;
  if (world.rain.timer <= 0) {
    world.rain.active = !world.rain.active;
    world.rain.timer = world.rain.active ? pickInRange(Math.random, 12, 30) : pickInRange(Math.random, 50, 110);
  }
  if (world.rain.active) {
    for (const drop of world.rain.drops) {
      drop.y += drop.speed * dt;
      drop.x -= drop.speed * 0.25 * dt;
      if (drop.y > WORLD_HEIGHT) { drop.y = -10; drop.x = Math.random() * WORLD_WIDTH; }
    }
  }

  // Movement.
  let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const mag = Math.hypot(mx, my);
  if (mag > 0) { mx /= mag; my /= mag; }
  const wantSprint = input.sprint && p.stamina > 1 && mag > 0;
  const speed = wantSprint ? PLAYER_SPRINT_SPEED : PLAYER_WALK_SPEED;
  p.x = Math.max(PLAYER_RADIUS + 8, Math.min(WORLD_WIDTH - PLAYER_RADIUS - 8, p.x + mx * speed * dt));
  p.y = Math.max(PLAYER_RADIUS + 8, Math.min(WORLD_HEIGHT - PLAYER_RADIUS - 8, p.y + my * speed * dt));
  p.moving = mag > 0;
  p.sprinting = wantSprint;
  if (p.moving) {
    p.walkCycle += dt * (wantSprint ? 13 : 9);
    p.facing = mx !== 0 ? Math.sign(mx) : p.facing;
  }
  if (wantSprint) p.stamina = Math.max(0, p.stamina - STAMINA_SPRINT_DRAIN * dt);
  else p.stamina = Math.min(STAMINA_MAX, p.stamina + STAMINA_REGEN_PER_SECOND * dt);
  // Aim follows the mouse in world space; the renderer supplies the camera.
  if (input.mouseX !== undefined && world.camera) {
    const wx = world.camera.x + input.mouseX;
    const wy = world.camera.y + input.mouseY;
    p.aimAngle = Math.atan2(wy - p.y, wx - p.x);
  }

  // Actions.
  if (queues.swing) swingAxe(world, p.aimAngle);
  if (queues.interact) {
    const near = nearestFire(world, p.x, p.y);
    if (near && near.dist < 120) feedFire(world);
    else swingAxe(world, p.aimAngle);
  }
  if (queues.eat) eatBerries(world);
  if (queues.cook) cookMeal(world);
  if (queues.craftFire) craftCampfire(world);
  if (queues.craftTorch) craftTorch(world);
  if (queues.craftSpear) craftSpear(world);
  if (queues.craftBandage) useBandage(world);
  if (queues.feedFire) feedFire(world);

  // Hunger, health, stamina.
  p.hunger = Math.max(0, p.hunger - HUNGER_DRAIN_PER_SECOND * dt);
  if (p.hunger <= 0) {
    p.health -= STARVING_DAMAGE_PER_SECOND * dt;
    if (Math.random() < dt * 0.5) addFloater(world, p.x, p.y - 44, 'Starving!', '#ff7a6b');
  } else if (p.hunger > 55 && p.health < 100) {
    p.health = Math.min(100, p.health + HEALTH_REGEN_PER_SECOND * dt);
  }
  if (p.swing > 0) p.swing -= dt;
  if (p.hurtFlash > 0) p.hurtFlash -= dt;
  if (world.messageTimer > 0) world.messageTimer -= dt;

  // Bushes regrow.
  for (const res of world.resources) {
    if (res.kind === KIND_BUSH && !res.alive) {
      res.regrow -= dt;
      if (res.regrow <= 0) { res.alive = true; res.hits = 2; }
    }
    res.phase += dt * res.sway * 0.4;
  }

  // Campfires burn down; a dead fire leaves cold stones.
  for (const fire of world.fires) {
    if (!fire.lit) continue;
    const burn = FIRE_FUEL_BURN_PER_SECOND * (world.rain.active ? FIRE_RAIN_BURN_MULTIPLIER : 1);
    fire.fuel -= burn * dt;
    fire.flame += dt;
    if (fire.fuel <= 0) {
      fire.fuel = 0;
      fire.lit = false;
      addToast(world, 'Your campfire burned out! Feed it wood (Q) before dark');
    }
    if (fire.lit && Math.random() < dt * 6) {
      world.particles.push({
        x: fire.x + (Math.random() - 0.5) * 22, y: fire.y - 8,
        vx: (Math.random() - 0.5) * 14, vy: -46 - Math.random() * 40,
        life: 0.7 + Math.random() * 0.5, max: 1.2,
        color: pickOne(Math.random, ['#ffb347', '#ff7a2a', '#ffd97a']), size: 2 + Math.random() * 3,
      });
    }
  }

  // Wolves: stalk, lunge, bite, flee from firelight.
  const fireNear = nearestFire(world, p.x, p.y);
  const playerSafe = fireNear && fireNear.dist < FIRE_LIGHT_RADIUS * 0.62;
  for (const wolf of world.wolves) {
    wolf.stateTimer -= dt;
    wolf.attackCooldown -= dt;
    const d = Math.hypot(p.x - wolf.x, p.y - wolf.y);
    const wolfLight = fireLightAt(world, wolf.x, wolf.y);
    if (wolf.health <= 0) continue;
    if (wolf.state === 'flee') {
      const away = Math.atan2(wolf.y - p.y, wolf.x - p.x);
      wolf.x += Math.cos(away) * WOLF_SPEED * 1.4 * dt;
      wolf.y += Math.sin(away) * WOLF_SPEED * 1.4 * dt;
      if (wolf.stateTimer <= 0) wolf.state = 'stalk';
    } else if (wolfLight > 0.45) {
      // Firelight frightens wolves: they circle the edge and snarl.
      wolf.state = 'circle';
      const angleToPlayer = Math.atan2(p.y - wolf.y, p.x - wolf.x);
      const tangent = angleToPlayer + Math.PI / 2;
      wolf.x += Math.cos(tangent) * WOLF_SPEED * 0.55 * dt;
      wolf.y += Math.sin(tangent) * WOLF_SPEED * 0.55 * dt;
      const toward = Math.hypot(p.x - wolf.x, p.y - wolf.y);
      if (toward < FIRE_LIGHT_RADIUS * 0.8) {
        wolf.x -= Math.cos(angleToPlayer) * WOLF_SPEED * 0.5 * dt;
        wolf.y -= Math.sin(angleToPlayer) * WOLF_SPEED * 0.5 * dt;
      }
      if (!wolf.howled && Math.random() < dt * 0.25) { wolf.howled = true; world.events.howl += 1; }
    } else if (d < WOLF_ATTACK_RANGE && wolf.attackCooldown <= 0) {
      wolf.attackCooldown = 1.1;
      p.health -= WOLF_BITE_DAMAGE;
      p.hurtFlash = 0.5;
      world.events.hurt += 1;
      const kb = Math.atan2(p.y - wolf.y, p.x - wolf.x);
      p.x += Math.cos(kb) * 26;
      p.y += Math.sin(kb) * 26;
      burstParticles(world, p.x, p.y, '#c94f4f', 10, 140);
      addFloater(world, p.x, p.y - 44, `-${WOLF_BITE_DAMAGE} HP`, '#ff7a6b');
      if (p.health <= 0) {
        p.health = 0;
        world.screen = SCREEN_OVER;
        world.events.gameOver += 1;
        events |= EVENT_OVER;
        return events;
      }
    } else if (d < 320) {
      wolf.state = 'lunge';
      const angleToPlayer = Math.atan2(p.y - wolf.y, p.x - wolf.x);
      wolf.x += Math.cos(angleToPlayer) * WOLF_LUNGE_SPEED * dt;
      wolf.y += Math.sin(angleToPlayer) * WOLF_LUNGE_SPEED * dt;
      wolf.angle = angleToPlayer;
    } else {
      wolf.state = 'stalk';
      const angleToPlayer = Math.atan2(p.y - wolf.y, p.x - wolf.x);
      wolf.x += Math.cos(angleToPlayer) * wolf.speed * dt;
      wolf.y += Math.sin(angleToPlayer) * wolf.speed * dt;
      wolf.angle = angleToPlayer;
      if (!wolf.howled && Math.random() < dt * 0.06) { wolf.howled = true; world.events.howl += 1; }
    }
    wolf.x = Math.max(30, Math.min(WORLD_WIDTH - 30, wolf.x));
    wolf.y = Math.max(30, Math.min(WORLD_HEIGHT - 30, wolf.y));
  }
  world.wolves = world.wolves.filter((w) => w.health > 0 || w.state === 'flee');
  // A few stragglers drift in late at night.
  if (nightNow && world.wolves.length < 2 + world.night && Math.random() < dt * 0.12) {
    spawnWolf(world, Math.random);
    world.events.howl += 1;
  }

  // Floaters, toasts, particles.
  for (const f of world.floaters) { f.y -= 34 * dt; f.life -= dt; }
  world.floaters = world.floaters.filter((f) => f.life > 0);
  for (const t of world.toasts) t.life -= dt;
  world.toasts = world.toasts.filter((t) => t.life > 0);
  for (const pt of world.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy -= 12 * dt;
    pt.life -= dt;
  }
  world.particles = world.particles.filter((pt) => pt.life > 0);

  world.elapsed += dt;
  return events;
}

export function nightLabel(world) {
  return `Night ${world.night}`;
}

export function clockLabel(world) {
  const total = world.time;
  const phase = isNight(world) ? 'Night' : 'Day';
  const span = isNight(world) ? NIGHT_SECONDS : DAY_SECONDS;
  const frac = isNight(world) ? (total - DAY_SECONDS) / span : total / span;
  const hour = isNight(world) ? 20 + frac * 10 : 6 + frac * 14;
  const h = Math.floor(hour) % 24;
  const m = Math.floor((hour - Math.floor(hour)) * 60);
  return `${phase} ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function scoreOf(world) {
  return world.night * 100 + world.gathered.wood * 2 + world.gathered.stone * 2 + world.gathered.berries + world.stats.wolvesSlain * 25 + world.stats.mealsCooked * 10;
}

export function recipeList(world) {
  return [
    { key: 'fire', label: 'Campfire', keys: '3', cost: '5 wood · 3 stone', ok: canAfford(world, RECIPE_CAMPFIRE), has: world.fires.filter((f) => f.lit).length > 0 },
    { key: 'cook', label: 'Cook meal', keys: 'C', cost: '3 berries → 2 meals', ok: canAfford(world, RECIPE_COOKED_MEAL) && !!nearestFire(world, world.player.x, world.player.y), has: false },
    { key: 'spear', label: 'Spear', keys: '5', cost: '4 wood · 2 stone', ok: canAfford(world, RECIPE_SPEAR), has: world.inventory.spear > 0 },
    { key: 'torch', label: 'Torch', keys: '4', cost: '2 wood · 1 berry', ok: canAfford(world, RECIPE_TORCH), has: world.inventory.torch > 0 },
    { key: 'bandage', label: 'Bandage', keys: '2', cost: '2 berries · 1 wood', ok: canAfford(world, RECIPE_BANDAGE), has: world.inventory.bandage > 0 },
  ];
}
