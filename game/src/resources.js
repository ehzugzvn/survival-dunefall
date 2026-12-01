// resources.js — everything Zara gathers: date palms, cacti, sandstone,
// bone piles, palm fiber, and the oasis water itself. Nodes regrow so the
// loop never runs dry; gathering is a visible swing with a "+1" payoff.
import { CONFIG, RESOURCE_KINDS } from './config.js';
import { addFloat, addLog } from './player.js';

const NODE_DEFS = [
  { kind: 'dates', count: 7 },
  { kind: 'cactus', count: 6 },
  { kind: 'sandstone', count: 6 },
  { kind: 'bone', count: 5 },
  { kind: 'fiber', count: 7 },
];

export function spawnNodes(rng) {
  const nodes = [];
  for (const def of NODE_DEFS) {
    for (let i = 0; i < def.count; i++) {
      let x;
      let y;
      let tries = 0;
      do {
        const angle = rng.range(0, Math.PI * 2);
        const dist = def.kind === 'dates'
          ? rng.range(180, 420)
          : rng.range(260, 1150);
        x = CONFIG.oasisX + Math.cos(angle) * dist;
        y = CONFIG.oasisY + Math.sin(angle) * dist * 0.72;
        tries++;
      } while (
        tries < 20
        && nodes.some((n) => Math.hypot(n.x - x, n.y - y) < 150)
      );
      x = Math.max(70, Math.min(CONFIG.worldWidth - 70, x));
      y = Math.max(70, Math.min(CONFIG.worldHeight - 70, y));
      nodes.push({
        kind: def.kind,
        x, y,
        amount: 3,
        maxAmount: 3,
        respawn: 0,
        sway: rng.range(0, Math.PI * 2),
      });
    }
  }
  return nodes;
}

export function updateNodes(state, dt) {
  for (const node of state.nodes) {
    if (node.amount <= 0) {
      node.respawn -= dt;
      if (node.respawn <= 0) node.amount = node.maxAmount;
    }
  }
}

export function nearestNodeInRange(state, range) {
  const p = state.player;
  let best = null;
  let bestD = range;
  for (const node of state.nodes) {
    if (node.amount <= 0) continue;
    const d = Math.hypot(node.x - p.x, node.y - p.y);
    if (d < bestD) { best = node; bestD = d; }
  }
  return best;
}

export function startGather(state, node) {
  const p = state.player;
  if (p.swing > 0) return;
  p.swing = 0.001;
  p.swingKind = node.kind;
  p.swingNode = node;
}

export function finishGather(state) {
  const p = state.player;
  const node = p.swingNode;
  p.swing = 0;
  p.swingKind = null;
  p.swingNode = null;
  if (!node || node.amount <= 0) return;
  node.amount -= 1;
  if (node.amount <= 0) node.respawn = 14;
  const def = RESOURCE_KINDS[node.kind];
  p.inv[def.gather] = (p.inv[def.gather] || 0) + def.yield;
  state.stats.gathered += def.yield;
  addFloat(state, node.x, node.y - 56, `+${def.yield} ${def.label}`, def.color === '#efe6cf' ? '#fff' : def.color);
  addLog(state, `Gathered ${def.yield} ${def.label}.`);
}

// Drink straight from the pool or a full well, with E.
export function drinkAtSource(state) {
  const p = state.player;
  const nearPool = Math.hypot(p.x - CONFIG.oasisX, p.y - CONFIG.oasisY) < CONFIG.oasisRadius + 60;
  if (nearPool) {
    p.water = Math.min(5, p.water + 2);
    p.thirst = Math.min(100, p.thirst + 30);
    addFloat(state, p.x, p.y - 70, 'Drank from the oasis  +30 thirst', '#4fd8e8');
    addLog(state, 'Drank cool water at the oasis.');
    return true;
  }
  for (const s of state.structures) {
    if (s.kind !== 'well') continue;
    if (Math.hypot(p.x - s.x, p.y - s.y) > 120) continue;
    if (s.stored <= 0) {
      addLog(state, 'The well is dry — wait for it to refill.');
      return false;
    }
    s.stored -= 1;
    p.water = Math.min(5, p.water + 1);
    p.thirst = Math.min(100, p.thirst + 30);
    addFloat(state, p.x, p.y - 70, 'Drew water from the well  +30 thirst', '#4fd8e8');
    addLog(state, 'Drew water from the well.');
    return true;
  }
  return false;
}

// ---- drawing the gatherables ----

function drawPalm(ctx, node, night, sway) {
  const x = node.x;
  const y = node.y;
  ctx.strokeStyle = night ? '#4a3626' : '#7a5230';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 8, y - 40, x + 4 + sway * 4, y - 78);
  ctx.stroke();
  const topX = x + 4 + sway * 4;
  const topY = y - 78;
  ctx.strokeStyle = night ? '#1f4a24' : '#2f7a34';
  ctx.lineWidth = 6;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + sway * 0.2;
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.quadraticCurveTo(
      topX + Math.cos(a) * 26, topY + Math.sin(a) * 14 - 8,
      topX + Math.cos(a) * 44, topY + Math.sin(a) * 22 + 6,
    );
    ctx.stroke();
  }
  // Date clusters.
  if (node.amount > 0) {
    ctx.fillStyle = '#c96a1e';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(topX - 12 + i * 11, topY + 16 + (i % 2) * 6, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawCactus(ctx, node, night) {
  const x = node.x;
  const y = node.y;
  ctx.fillStyle = night ? '#1e4a26' : '#3f9e4d';
  ctx.beginPath();
  ctx.roundRect(x - 11, y - 58, 22, 58, 10);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(x - 30, y - 34, 20, 12, 6);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(x + 10, y - 44, 20, 12, 6);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(x - 30, y - 46, 12, 14, 5);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(x + 18, y - 56, 12, 14, 5);
  ctx.fill();
  if (node.amount > 0) {
    ctx.fillStyle = '#e84a6f';
    ctx.beginPath();
    ctx.arc(x, y - 62, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 14, y - 40, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRock(ctx, node, night) {
  const x = node.x;
  const y = node.y;
  ctx.fillStyle = night ? '#4a4460' : '#b99c6b';
  ctx.beginPath();
  ctx.moveTo(x - 30, y);
  ctx.lineTo(x - 18, y - 30);
  ctx.lineTo(x + 8, y - 36);
  ctx.lineTo(x + 30, y - 8);
  ctx.lineTo(x + 22, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = night ? '#5d5678' : '#d9bd8a';
  ctx.beginPath();
  ctx.moveTo(x - 18, y - 30);
  ctx.lineTo(x + 8, y - 36);
  ctx.lineTo(x + 2, y - 12);
  ctx.closePath();
  ctx.fill();
}

function drawBones(ctx, node, night) {
  const x = node.x;
  const y = node.y;
  ctx.strokeStyle = night ? '#b8b0c8' : '#efe6cf';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 24, y + 4);
  ctx.lineTo(x + 10, y - 8);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 6, y + 10);
  ctx.lineTo(x + 24, y - 2);
  ctx.stroke();
  ctx.fillStyle = night ? '#b8b0c8' : '#efe6cf';
  ctx.beginPath();
  ctx.arc(x + 14, y - 10, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = night ? '#2c2a55' : '#c9bfa5';
  ctx.beginPath();
  ctx.arc(x + 11, y - 12, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 18, y - 8, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawFiber(ctx, node, night) {
  const x = node.x;
  const y = node.y;
  ctx.strokeStyle = night ? '#3a6a2e' : '#7fae5a';
  ctx.lineWidth = 4;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * 7, y);
    ctx.quadraticCurveTo(x + i * 10, y - 26, x + i * 16, y - 40);
    ctx.stroke();
  }
}

export function drawNodes(ctx, state, cam) {
  const night = state.night;
  const W = CONFIG.canvasWidth;
  const H = CONFIG.canvasHeight;
  for (const node of state.nodes) {
    const sx = node.x - cam.x;
    const sy = node.y - cam.y;
    if (sx < -90 || sx > W + 90 || sy < -110 || sy > H + 90) continue;
    if (node.amount <= 0) continue; // picked clean, regrowing
    const sway = Math.sin(state.animTime * 1.2 + node.sway) * 0.12;
    // Soft shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 4, 30, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    const fake = { x: sx, y: sy };
    if (node.kind === 'dates') drawPalm(ctx, fake, night, sway);
    else if (node.kind === 'cactus') drawCactus(ctx, fake, night);
    else if (node.kind === 'sandstone') drawRock(ctx, fake, night);
    else if (node.kind === 'bone') drawBones(ctx, fake, night);
    else drawFiber(ctx, fake, night);
    // Gather progress ring while Zara swings at this node.
    const p = state.player;
    if (p.swing > 0 && p.swingNode === node) {
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(sx, sy - 46, 26, -Math.PI / 2, -Math.PI / 2 + p.swing * Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('GATHERING…', sx, sy - 80);
    }
  }
}
