// Emberfall Hollow — entry point: game loop, screen wiring, screenshot mode.
// One clear job: run the world, draw it every frame, and translate events into sound.
import { VIEW_WIDTH, VIEW_HEIGHT, STEP, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './config.js';
import { createWorld, stepWorld, resetWorld } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { renderGame } from './render.js';
import { worldForShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_WIDTH;
canvas.height = VIEW_HEIGHT;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) && seedParam > 0 ? seedParam : 20261130;

const audio = createAudio();
const input = createInput(canvas);
let world = shotName ? worldForShot(shotName, seed) : createWorld(seed);

// Screenshot mode: draw one posed frame at once, no loop, no audio.
if (shotName) {
  world.camera = { x: 0, y: 0 };
  renderGame(ctx, world);
  document.title = `Emberfall Hollow — ${shotName}`;
  if (status) status.textContent = `Emberfall Hollow screenshot scene: ${shotName}.`;
} else {
  let last = performance.now();
  let accumulator = 0;
  let lastEvents = { chop: 0, pickup: 0, hurt: 0, howl: 0, craft: 0, cook: 0, fireLit: 0, nightfall: 0, dawn: 0, gameOver: 0, eat: 0, wolfDie: 0 };

  function playEventSounds() {
    const e = world.events;
    if (e.chop > lastEvents.chop) audio.chop();
    if (e.pickup > lastEvents.pickup) audio.pickup();
    if (e.hurt > lastEvents.hurt) audio.hurt();
    if (e.howl > lastEvents.howl) audio.howl();
    if (e.craft > lastEvents.craft) audio.craft();
    if (e.cook > lastEvents.cook) audio.cook();
    if (e.fireLit > lastEvents.fireLit) audio.fireLit();
    if (e.nightfall > lastEvents.nightfall) audio.nightfall();
    if (e.dawn > lastEvents.dawn) audio.dawn();
    if (e.gameOver > lastEvents.gameOver) audio.gameOver();
    if (e.eat > lastEvents.eat) audio.eat();
    if (e.wolfDie > lastEvents.wolfDie) audio.wolfDie();
    lastEvents = { ...e };
  }

  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    accumulator += dt;
    let guard = 0;
    while (accumulator >= STEP && guard < 8) {
      stepWorld(world, input, STEP);
      accumulator -= STEP;
      guard += 1;
    }
    playEventSounds();
    const nearFire = world.fires.some((f) => f.lit && Math.hypot(f.x - world.player.x, f.y - world.player.y) < 200);
    audio.updateAmbient(dt, world.time >= 110, nearFire, world.rain.active);
    renderGame(ctx, world);
    if (status) {
      if (world.screen === SCREEN_TITLE) status.textContent = 'Emberfall Hollow. Press Enter or click to begin.';
      else if (world.screen === SCREEN_OVER) status.textContent = `Game over. You survived ${world.night - 1} nights. Press R to try again.`;
      else status.textContent = `Night ${world.night}. Health ${Math.ceil(world.player.health)}, hunger ${Math.ceil(world.player.hunger)}.`;
    }
    requestAnimationFrame(frame);
  }

  function unlockAudio() {
    audio.unlock();
  }
  window.addEventListener('pointerdown', unlockAudio);
  window.addEventListener('keydown', unlockAudio);
  canvas.addEventListener('click', () => {
    if (world.screen === SCREEN_TITLE) {
      world.screen = SCREEN_PLAY;
      audio.unlock();
    }
  });
  requestAnimationFrame(frame);
}
