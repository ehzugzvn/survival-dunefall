// main.js — boot and the game loop for Dunefall. It wires the twelve
// modules together: input, world, player, resources, crafting, creatures,
// render and hud, with the staged screenshot states from shots.js.
import { CONFIG } from './config.js';
import { makeRng, hashSeed } from './random.js';
import { createInput } from './input.js';
import { buildWorld, updateWorld, heatAt, isNight } from './world.js';
import { createPlayer, updatePlayer, eatDates, eatCactus, drinkWater, useBandage, toggleTorch, addLog } from './player.js';
import { spawnNodes, updateNodes, nearestNodeInRange, startGather, finishGather, drinkAtSource } from './resources.js';
import { craftRecipe, updateStructures, findRecipe } from './crafting.js';
import { spawnViper, spawnScorpion, updateCreatures, attackNearest } from './creatures.js';
import { render, cameraFor } from './render.js';
import { drawHUD } from './hud.js';
import { readShotParams, applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CONFIG.canvasWidth;
canvas.height = CONFIG.canvasHeight;
const input = createInput(canvas);

function createState(seed) {
  const rng = makeRng(seed);
  const state = {
    seed,
    rng,
    world: buildWorld(rng),
    time: 20, // seconds into the day/night cycle
    day: 1,
    heat: 0,
    night: false,
    animTime: 0,
    totalTime: 0,
    player: createPlayer(CONFIG.oasisX - 40, CONFIG.oasisY + 150),
    nodes: [],
    structures: [],
    creatures: [],
    floats: [],
    log: [],
    objective: 'Gather dates and palm fiber — craft a Shade Tent',
    craftOpen: false,
    craftRects: [],
    selectedSlot: 2,
    banner: '',
    bannerT: 0,
    over: false,
    overReason: '',
    started: false,
    stats: { gathered: 0, crafted: 0, kills: 0 },
    cam: { x: 0, y: 0 },
    nightSpawned: false,
    daySpawned: false,
  };
  state.nodes = spawnNodes(rng);
  state.cam = cameraFor(state);
  return state;
}

let state = createState(hashSeed('dunefall'));

function startGame() {
  state.started = true;
  state.objective = 'Gather dates and palm fiber — craft a Shade Tent';
  addLog(state, 'Zara wakes beside the oasis. Find water, find shade.');
  spawnViper(state, state.player.x + 420, state.player.y - 260);
  state.daySpawned = true;
}

function resetGame() {
  const seed = (Math.random() * 0xffffffff) >>> 0;
  state = createState(seed);
  startGame();
}

function useHotbarSlot(slot) {
  const p = state.player;
  state.selectedSlot = slot;
  if (slot === 0) {
    if (!eatDates(state)) addLog(state, 'No dates — gather them from the palms.');
  } else if (slot === 1) {
    if (!eatCactus(state)) addLog(state, 'No cactus fruit — gather it from the cacti.');
  } else if (slot === 2) {
    if (!drinkWater(state)) addLog(state, 'No water — drink at the oasis (E).');
  } else if (slot === 3) {
    if (!toggleTorch(state)) addLog(state, 'No torch — craft a Reed Torch (C).');
  } else if (slot === 4) {
    if (!useBandage(state)) addLog(state, 'No bandage — craft a Fiber Bandage (C).');
  }
}

function handleClick(click) {
  if (!state.started) { state.started = true; return; }
  if (state.over) return;
  // Craft panel clicks come first.
  if (state.craftOpen && state.craftRects) {
    for (const rect of state.craftRects) {
      if (click.x >= rect.x && click.x <= rect.x + rect.w && click.y >= rect.y && click.y <= rect.y + rect.h) {
        craftRecipe(state, rect.recipe);
        return;
      }
    }
  }
  const wx = click.x + state.cam.x;
  const wy = click.y + state.cam.y;
  // A click near a gatherable starts gathering; otherwise it is an attack.
  const node = nearestNodeInRange(state, CONFIG.gatherRange + 40);
  const nodeDist = node ? Math.hypot(node.x - wx, node.y - wy) : Infinity;
  if (node && nodeDist < 80) {
    startGather(state, node);
    return;
  }
  attackNearest(state, wx, wy);
}

function updateObjective() {
  const p = state.player;
  const hasTent = state.structures.some((s) => s.kind === 'tent');
  const hasWell = state.structures.some((s) => s.kind === 'well');
  if (state.night) {
    state.objective = 'Survive the cold night — keep the torch lit';
  } else if (!hasTent) {
    state.objective = 'Gather palm fiber and sandstone — craft a Shade Tent';
  } else if (!hasWell) {
    state.objective = 'Build an Oasis Well — store water before noon';
  } else if (p.thirst < 40) {
    state.objective = 'Drink! Thirst is low — oasis, well, or press 3';
  } else if (state.heat > 0.75) {
    state.objective = 'SCORCHING noon — rest in the tent shade';
  } else {
    state.objective = 'Gather, craft, and be ready for the night';
  }
}

function update(dt) {
  state.cam = cameraFor(state);
  // Staged screenshots freeze the clock: the same URL renders the same frame.
  if (state.frozen) return;
  state.animTime += dt;
  // The title screen and the game-over screen still need their keys.
  if (!state.started) {
    if (input.wasPressed('enter')) startGame();
    const startClick = input.takeClick();
    if (startClick) startGame();
    return;
  }
  if (state.over) {
    if (input.wasPressed('r')) resetGame();
    return;
  }

  // The clock: day into night, night into a new day.
  state.totalTime += dt;
  state.time += dt;
  if (state.time >= CONFIG.cycleLength) {
    state.time -= CONFIG.cycleLength;
    state.day += 1;
    state.nightSpawned = false;
    state.daySpawned = false;
    addLog(state, `Day ${state.day} dawns over the dunes.`);
  }
  state.heat = heatAt(state.time);
  state.night = isNight(state.time);

  // The desert sends its hunters: one viper by day, scorpions by night.
  if (!state.night && !state.daySpawned) {
    if (!state.creatures.some((c) => c.kind === 'viper')) {
      const a = state.rng.range(0, Math.PI * 2);
      spawnViper(state, state.player.x + Math.cos(a) * 480, state.player.y + Math.sin(a) * 360);
    }
    state.daySpawned = true;
  }
  if (state.night && !state.nightSpawned) {
    state.nightSpawned = true;
    for (let i = 0; i < 2; i++) {
      const a = state.rng.range(0, Math.PI * 2);
      spawnScorpion(state, state.player.x + Math.cos(a) * 420, state.player.y + Math.sin(a) * 300);
    }
  }

  // Keys.
  if (input.wasPressed('c')) state.craftOpen = !state.craftOpen;
  if (input.wasPressed('e')) {
    const node = nearestNodeInRange(state, CONFIG.gatherRange);
    if (node) startGather(state, node);
    else drinkAtSource(state);
  }
  for (let i = 0; i < 5; i++) {
    if (input.wasPressed(String(i + 1))) useHotbarSlot(i);
  }

  const click = input.takeClick();
  if (click) handleClick(click);

  // The world ticks.
  updateWorld(state.world, dt, state.time);
  updateNodes(state, dt);
  updateStructures(state, dt);
  const swingBefore = state.player.swing;
  updatePlayer(state, input, dt);
  if (swingBefore > 0 && state.player.swing <= 0) finishGather(state);
  updateCreatures(state, dt);
  updateObjective();

  for (const f of state.floats) f.life -= dt;
  state.floats = state.floats.filter((f) => f.life > 0);
  if (state.bannerT > 0) state.bannerT -= dt;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render(ctx, state);
  drawHUD(ctx, state);
  input.endFrame();
  requestAnimationFrame(frame);
}

// A read handle for play-testing in the browser console; the game itself
// never calls it.
window.__dunefallState = () => state;

// Staged shots: ?shot=day|night|gather|build&seed=N renders one fixed
// scene for the screenshots. Plain play starts on the title screen.
const params = readShotParams();
if (params.shot) {
  state = createState(params.seed);
  applyShot(state, params.shot);
}
requestAnimationFrame(frame);
