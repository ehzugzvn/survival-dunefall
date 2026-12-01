// shots.js — the staged screenshot states. ?shot=day|night|gather|build
// (plus &seed=) sets up a deterministic scene: fixed time of day, fixed
// creature places, fixed inventory, fixed structures. Nothing here reads
// the clock or the environment, so the same URL renders the same frame
// every load — the screenshots are real renders of the game's own code.
import { CONFIG } from './config.js';
import { spawnViper, spawnScorpion } from './creatures.js';
import { heatAt, isNight } from './world.js';
import { addLog } from './player.js';

export function readShotParams() {
  const params = new URLSearchParams(window.location.search);
  return {
    shot: params.get('shot') || null,
    seed: Number.parseInt(params.get('seed') || '1', 10) || 1,
  };
}

function placeNear(state, dx, dy) {
  const p = state.player;
  return { x: p.x + dx, y: p.y + dy };
}

function stockInventory(state) {
  const p = state.player;
  p.inv.dates = 6;
  p.inv.cactus = 4;
  p.inv.sandstone = 10;
  p.inv.bone = 5;
  p.inv.fiber = 9;
  p.water = 4;
  p.bandages = 1;
  p.spear = true;
}

export function applyShot(state, shot) {
  const p = state.player;
  // Zara stands just south-west of the oasis pool, centre of frame.
  p.x = CONFIG.oasisX - 40;
  p.y = CONFIG.oasisY + 150;
  state.cam.x = Math.max(0, Math.min(CONFIG.worldWidth - CONFIG.canvasWidth, p.x - CONFIG.canvasWidth / 2));
  state.cam.y = Math.max(0, Math.min(CONFIG.worldHeight - CONFIG.canvasHeight, p.y - CONFIG.canvasHeight / 2));
  state.started = true;
  state.frozen = true; // staged shots never advance: same URL, same frame
  state.animTime = 1.7;
  state.log = [];
  state.floats = [];
  state.creatures = [];
  state.structures = [];

  // Keep staged palms out from behind the top-centre day dial: a palm
  // whose fronds poke above the dial panel reads as an overlap in every
  // shot. Shift any such palm down-left into open sand.
  for (const node of state.nodes) {
    if (node.kind !== 'dates') continue;
    const sx = node.x - state.cam.x;
    const sy = node.y - state.cam.y;
    if (sx > 440 && sx < 840 && sy > -20 && sy < 140) {
      node.x -= 300;
      node.y += 315;
    }
  }

  if (shot === 'day') {
    // Cover: bright late morning, tent and well built, viper big at centre-right.
    state.time = 62;
    state.day = 1;
    stockInventory(state);
    state.structures.push({ kind: 'tent', x: p.x - 170, y: p.y - 60, hp: 100 });
    state.structures.push({ kind: 'well', x: p.x + 230, y: p.y + 110, stored: 4 });
    state.structures.push({ kind: 'still', x: p.x - 60, y: p.y + 190, water: 0.4 });
    const viper = placeNear(state, 330, -40);
    spawnViper(state, viper.x, viper.y);
    state.creatures[0].state = 'hunt';
    state.creatures[0].face = -1;
    state.banner = '! DUNE VIPER NEARBY !';
    state.bannerT = 999;
    state.objective = 'Build a Shade Tent and an Oasis Well — then drink before noon';
    addLog(state, 'Gathered 2 Dates from a palm.');
    addLog(state, 'A dune viper slides over the ridge…');
  } else if (shot === 'night') {
    // Night: viper and scorpions close, torch lit, cold warning.
    state.time = CONFIG.dayLength + 42;
    state.day = 1;
    stockInventory(state);
    p.torch = true;
    p.torchLit = true;
    p.hp = 78;
    p.thirst = 54;
    const viper = placeNear(state, 300, -60);
    spawnViper(state, viper.x, viper.y);
    state.creatures[0].state = 'hunt';
    state.creatures[0].face = -1;
    const s1 = placeNear(state, -260, 90);
    const s2 = placeNear(state, 190, 170);
    spawnScorpion(state, s1.x, s1.y);
    spawnScorpion(state, s2.x, s2.y);
    state.creatures[1].state = 'hunt';
    state.creatures[2].state = 'hunt';
    state.structures.push({ kind: 'tent', x: p.x - 190, y: p.y - 40, hp: 100 });
    state.banner = '! DUNE VIPER NEARBY !';
    state.bannerT = 999;
    state.objective = 'Survive the cold night — keep the torch lit';
    addLog(state, 'A dune viper slides over the ridge…');
    addLog(state, 'Scorpions stir in the cold sand…');
  } else if (shot === 'gather') {
    // Gathering: Zara mid-swing at a palm, craft panel open, goods in hand.
    state.time = 34;
    state.day = 1;
    stockInventory(state);
    p.inv.dates = 8;
    p.inv.fiber = 12;
    p.inv.sandstone = 6;
    const palm = state.nodes.find((n) => n.kind === 'dates');
    if (palm) {
      // Left of Zara, clear of the craft panel on the right.
      palm.x = p.x - 190;
      palm.y = p.y - 70;
      p.face = -1;
      p.swing = 0.55;
      p.swingKind = 'dates';
      p.swingNode = palm;
    }
    state.floats.push({ x: p.x - 190, y: p.y - 160, text: '+2 Dates', color: '#ffb347', life: 1.2 });
    state.craftOpen = true;
    state.objective = 'Gather fiber and stone — craft a Shade Tent';
    addLog(state, 'Gathered 2 Dates from a palm.');
    addLog(state, 'Gather palm fiber to craft a Shade Tent.');
  } else if (shot === 'build') {
    // Build and defend: tent + well raised, viper closing in, objective set.
    state.time = 96;
    state.day = 2;
    stockInventory(state);
    state.structures.push({ kind: 'tent', x: p.x - 160, y: p.y - 50, hp: 100 });
    state.structures.push({ kind: 'well', x: p.x + 220, y: p.y + 120, stored: 5 });
    state.structures.push({ kind: 'still', x: p.x - 40, y: p.y + 200, water: 0.7 });
    const viper = placeNear(state, 380, 30);
    spawnViper(state, viper.x, viper.y);
    state.creatures[0].state = 'hunt';
    state.creatures[0].face = -1;
    state.banner = '! DUNE VIPER NEARBY !';
    state.bannerT = 999;
    state.objective = 'Defend the oasis — the viper is coming for your water';
    addLog(state, 'Built a Shade Tent — rest in its shade to slow thirst.');
    addLog(state, 'A dune viper slides over the ridge…');
  } else {
    // No shot: the ordinary opening.
    state.time = 20;
    state.day = 1;
    state.objective = 'Gather dates and palm fiber — craft a Shade Tent';
    addLog(state, 'Zara wakes beside the oasis. Find water, find shade.');
  }
  // The frozen loop never sets these, so the dials read them here.
  state.heat = heatAt(state.time);
  state.night = isNight(state.time);
}
