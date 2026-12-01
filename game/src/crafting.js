// crafting.js — the six recipes of the C panel and the structures they
// raise: shade tent, oasis well, sun still, dune spear, reed torch and
// fiber bandage. Every recipe shows READY or exactly what it still NEEDs.
import { CONFIG, RECIPES } from './config.js';
import { addFloat, addLog } from './player.js';

export function recipeState(state, recipe) {
  const missing = [];
  for (const [kind, need] of Object.entries(recipe.cost)) {
    const have = state.player.inv[kind] || 0;
    if (have < need) missing.push(`${need - have} ${kind}`);
  }
  return { ready: missing.length === 0, missing };
}

export function costText(recipe) {
  return Object.entries(recipe.cost)
    .map(([kind, n]) => `${n} ${kind}`)
    .join(' + ');
}

export function craftRecipe(state, recipe) {
  const p = state.player;
  const { ready } = recipeState(state, recipe);
  if (!ready) return false;
  for (const [kind, need] of Object.entries(recipe.cost)) {
    p.inv[kind] -= need;
  }
  state.stats.crafted += 1;
  if (recipe.place === 'tent') {
    state.structures.push({ kind: 'tent', x: p.x + 90, y: p.y + 40, hp: 100 });
    addFloat(state, p.x + 90, p.y - 10, 'Shade Tent raised!', '#f4d35e');
    addLog(state, 'Built a Shade Tent — rest in its shade to slow thirst.');
  } else if (recipe.place === 'well') {
    state.structures.push({ kind: 'well', x: p.x - 100, y: p.y + 50, stored: CONFIG.wellCapacity });
    addFloat(state, p.x - 100, p.y - 10, 'Oasis Well dug!', '#4fd8e8');
    addLog(state, 'Built an Oasis Well — press E beside it to drink.');
  } else if (recipe.place === 'still') {
    state.structures.push({ kind: 'still', x: p.x + 60, y: p.y - 90, water: 0 });
    addFloat(state, p.x + 60, p.y - 130, 'Sun Still set up!', '#ffe08a');
    addLog(state, 'Built a Sun Still — it drips water while the sun is up.');
  } else if (recipe.id === 'spear') {
    p.spear = true;
    addFloat(state, p.x, p.y - 70, 'Dune Spear crafted!', '#e8e8e8');
    addLog(state, 'Crafted a Dune Spear — longer reach, harder hits.');
  } else if (recipe.id === 'torch') {
    p.torch = true;
    p.torchLit = true;
    addFloat(state, p.x, p.y - 70, 'Reed Torch lit!', '#ff9d2e');
    addLog(state, 'Crafted a Reed Torch — light keeps scorpions back.');
  } else if (recipe.id === 'bandage') {
    p.bandages += 1;
    addFloat(state, p.x, p.y - 70, 'Fiber Bandage ready', '#ff8a8a');
    addLog(state, 'Crafted a Fiber Bandage — press 5 to use it.');
  }
  return true;
}

// The well refills over time; the still drips water in daylight.
export function updateStructures(state, dt) {
  for (const s of state.structures) {
    if (s.kind === 'well') {
      s.refill = (s.refill || 0) + dt;
      if (s.refill > 20 && s.stored < CONFIG.wellCapacity) {
        s.stored += 1;
        s.refill = 0;
      }
    }
    if (s.kind === 'still') {
      if (!state.night) {
        s.water += CONFIG.stillWaterPerSecond * dt;
        if (s.water >= 1) {
          s.water -= 1;
          state.player.water = Math.min(5, state.player.water + 1);
          addFloat(state, s.x, s.y - 60, '+1 Water (Sun Still)', '#4fd8e8');
        }
      }
    }
  }
}

export function findRecipe(id) {
  return RECIPES.find((r) => r.id === id);
}

// ---- drawing the structures ----

function drawTent(ctx, s, night) {
  const x = s.x;
  const y = s.y;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(x, y + 8, 62, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = night ? '#8a6a3a' : '#c98f3d';
  ctx.beginPath();
  ctx.moveTo(x - 58, y + 6);
  ctx.lineTo(x, y - 58);
  ctx.lineTo(x + 58, y + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = night ? '#6a4e28' : '#a86f24';
  ctx.beginPath();
  ctx.moveTo(x, y - 58);
  ctx.lineTo(x + 58, y + 6);
  ctx.lineTo(x + 20, y + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.moveTo(x - 16, y + 6);
  ctx.lineTo(x, y - 26);
  ctx.lineTo(x + 16, y + 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5a3a1a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, y - 58);
  ctx.lineTo(x, y - 74);
  ctx.stroke();
  ctx.fillStyle = '#f4d35e';
  ctx.beginPath();
  ctx.moveTo(x, y - 82);
  ctx.lineTo(x + 14, y - 76);
  ctx.lineTo(x, y - 70);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = night ? '#cfe3ff' : '#fff';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('SHADE TENT', x, y + 28);
}

function drawWell(ctx, s, night) {
  const x = s.x;
  const y = s.y;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 44, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = night ? '#6a5a44' : '#9c7c50';
  ctx.beginPath();
  ctx.roundRect(x - 34, y - 18, 68, 30, 6);
  ctx.fill();
  ctx.fillStyle = night ? '#14425e' : '#1fa8c4';
  ctx.beginPath();
  ctx.ellipse(x, y - 16, 28, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = night ? '#4a3626' : '#7a5230';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x - 32, y - 18);
  ctx.lineTo(x - 32, y - 62);
  ctx.moveTo(x + 32, y - 18);
  ctx.lineTo(x + 32, y - 62);
  ctx.stroke();
  ctx.strokeStyle = night ? '#5a4630' : '#8a6a3a';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x - 38, y - 62);
  ctx.lineTo(x + 38, y - 62);
  ctx.stroke();
  ctx.fillStyle = night ? '#cfe3ff' : '#fff';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`OASIS WELL  ${s.stored}/${CONFIG.wellCapacity}`, x, y + 26);
}

function drawStill(ctx, s, night) {
  const x = s.x;
  const y = s.y;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(x, y + 4, 40, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = night ? '#3a4a6a' : '#cfe8f2';
  ctx.beginPath();
  ctx.moveTo(x - 36, y + 2);
  ctx.lineTo(x, y - 34);
  ctx.lineTo(x + 36, y + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = night ? '#1d5f7a' : '#1fa8c4';
  ctx.beginPath();
  ctx.arc(x, y - 2, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = night ? '#cfe3ff' : '#fff';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('SUN STILL', x, y + 22);
}

export function drawStructures(ctx, state, cam) {
  const night = state.night;
  const W = CONFIG.canvasWidth;
  const H = CONFIG.canvasHeight;
  for (const s of state.structures) {
    const sx = s.x - cam.x;
    const sy = s.y - cam.y;
    if (sx < -90 || sx > W + 90 || sy < -110 || sy > H + 90) continue;
    const fake = { x: sx, y: sy, stored: s.stored, water: s.water };
    if (s.kind === 'tent') drawTent(ctx, fake, night);
    else if (s.kind === 'well') drawWell(ctx, fake, night);
    else drawStill(ctx, fake, night);
  }
}
