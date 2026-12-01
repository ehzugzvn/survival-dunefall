// world.js — the dune sea: terrain generation, the day/night cycle, the
// heat dial, and the wind-blown dust. Everything here is seeded, so the
// same seed always grows the same oasis.
import { CONFIG } from './config.js';

export function heatAt(timeInCycle) {
  // 0 at dawn, 1 at noon, back to 0 at dusk; cold at night.
  if (timeInCycle < CONFIG.dayLength) {
    return Math.sin((timeInCycle / CONFIG.dayLength) * Math.PI);
  }
  return 0.12;
}

export function isNight(timeInCycle) {
  return timeInCycle >= CONFIG.dayLength;
}

export function timeLabel(timeInCycle, day) {
  const night = isNight(timeInCycle);
  const phase = night
    ? (timeInCycle - CONFIG.dayLength) / CONFIG.nightLength
    : timeInCycle / CONFIG.dayLength;
  const clock = night ? 18 + phase * 12 : 6 + phase * 12;
  const hour = Math.floor(clock) % 24;
  const minute = Math.floor((clock % 1) * 60);
  const hh = String(hour).padStart(2, '0');
  const mm = String(minute).padStart(2, '0');
  return { day, night, phase, text: night ? `NIGHT ${day}  ${hh}:${mm}` : `DAY ${day}  ${hh}:${mm}` };
}

export function buildWorld(rng) {
  const world = {
    ridges: [], // dune ridge curves across the sand
    speckles: [], // sand grains for texture
    dunes: [], // soft dune mounds
    dust: [], // wind-blown dust motes
  };
  for (let i = 0; i < 9; i++) {
    world.ridges.push({
      y: rng.range(120, CONFIG.worldHeight - 120),
      amp: rng.range(28, 70),
      wavelength: rng.range(420, 900),
      offset: rng.range(0, Math.PI * 2),
      shade: rng.range(0, 1),
    });
  }
  for (let i = 0; i < 26; i++) {
    world.dunes.push({
      x: rng.range(80, CONFIG.worldWidth - 80),
      y: rng.range(80, CONFIG.worldHeight - 80),
      rx: rng.range(160, 380),
      ry: rng.range(50, 110),
    });
  }
  for (let i = 0; i < 900; i++) {
    world.speckles.push({
      x: rng.range(0, CONFIG.worldWidth),
      y: rng.range(0, CONFIG.worldHeight),
      r: rng.range(0.6, 2.2),
      light: rng.chance(0.5),
    });
  }
  for (let i = 0; i < 46; i++) {
    world.dust.push({
      x: rng.range(0, CONFIG.worldWidth),
      y: rng.range(0, CONFIG.worldHeight),
      s: rng.range(6, 22),
      v: rng.range(14, 42),
    });
  }
  return world;
}

export function updateWorld(world, dt, timeInCycle) {
  // Dust always drifts east on the wind, faster in the noon heat.
  const heat = heatAt(timeInCycle);
  for (const mote of world.dust) {
    mote.x += mote.v * (0.6 + heat) * dt;
    mote.y += Math.sin(mote.x * 0.01) * 6 * dt;
    if (mote.x > CONFIG.worldWidth + 30) {
      mote.x = -30;
      mote.y = (mote.y + 300) % CONFIG.worldHeight;
    }
  }
}

// ---- drawing ----

function drawSand(ctx, state, cam) {
  const { canvasWidth: W, canvasHeight: H } = CONFIG;
  const night = isNight(state.time);
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  if (night) {
    grad.addColorStop(0, '#2c2a55');
    grad.addColorStop(0.55, '#4a3a52');
    grad.addColorStop(1, '#33283f');
  } else {
    const heat = heatAt(state.time);
    grad.addColorStop(0, heat > 0.75 ? '#f2c877' : '#eec27a');
    grad.addColorStop(0.55, '#e8b96a');
    grad.addColorStop(1, '#d9a85c');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Dune mounds: soft darker ellipses that read as rolling sand.
  for (const dune of state.world.dunes) {
    const sx = dune.x - cam.x;
    const sy = dune.y - cam.y;
    if (sx < -dune.rx || sx > W + dune.rx || sy < -dune.ry || sy > H + dune.ry) continue;
    ctx.fillStyle = night ? 'rgba(70,58,90,0.55)' : 'rgba(190,140,70,0.35)';
    ctx.beginPath();
    ctx.ellipse(sx, sy, dune.rx, dune.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = night ? 'rgba(120,100,140,0.35)' : 'rgba(255,225,160,0.35)';
    ctx.beginPath();
    ctx.ellipse(sx - dune.rx * 0.15, sy - dune.ry * 0.45, dune.rx * 0.7, dune.ry * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ridge lines: long S-curves that give the dunes their direction.
  ctx.lineWidth = 5;
  for (const ridge of state.world.ridges) {
    ctx.strokeStyle = night
      ? 'rgba(30,26,55,0.5)'
      : ridge.shade > 0.5 ? 'rgba(170,120,55,0.45)' : 'rgba(255,220,150,0.5)';
    ctx.beginPath();
    for (let x = -40; x <= W + 40; x += 40) {
      const wx = x + cam.x;
      const y = ridge.y + Math.sin(wx / ridge.wavelength * Math.PI * 2 + ridge.offset) * ridge.amp - cam.y;
      if (x === -40) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Sand speckle, only near the camera.
  for (const sp of state.world.speckles) {
    const sx = sp.x - cam.x;
    const sy = sp.y - cam.y;
    if (sx < 0 || sx > W || sy < 0 || sy > H) continue;
    ctx.fillStyle = sp.light
      ? (night ? 'rgba(160,150,200,0.25)' : 'rgba(255,235,180,0.5)')
      : (night ? 'rgba(20,18,40,0.35)' : 'rgba(160,110,50,0.4)');
    ctx.fillRect(sx, sy, sp.r, sp.r);
  }
}

function drawOasis(ctx, state, cam) {
  const { canvasWidth: W, canvasHeight: H } = CONFIG;
  const cx = CONFIG.oasisX - cam.x;
  const cy = CONFIG.oasisY - cam.y;
  const r = CONFIG.oasisRadius;
  if (cx < -r - 80 || cx > W + r + 80 || cy < -r - 80 || cy > H + r + 80) return;
  const night = isNight(state.time);
  // Wet sand ring.
  ctx.fillStyle = night ? '#3d3350' : '#c99a52';
  ctx.beginPath();
  ctx.ellipse(cx, cy, r + 46, (r + 46) * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();
  // Turquoise pool.
  const pool = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.2, r * 0.1, cx, cy, r);
  if (night) {
    pool.addColorStop(0, '#1d5f7a');
    pool.addColorStop(1, '#0e3a52');
  } else {
    pool.addColorStop(0, '#4fd8e8');
    pool.addColorStop(0.6, '#1fa8c4');
    pool.addColorStop(1, '#0f7d9c');
  }
  ctx.fillStyle = pool;
  ctx.beginPath();
  ctx.ellipse(cx, cy, r, r * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();
  // Sun glint on the water.
  ctx.fillStyle = night ? 'rgba(200,220,255,0.18)' : 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.35, cy - r * 0.22, r * 0.34, r * 0.1, -0.25, 0, Math.PI * 2);
  ctx.fill();
  // Reeds at the pool edge.
  ctx.strokeStyle = night ? '#2c4a2c' : '#3f7a34';
  ctx.lineWidth = 3;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.4;
    const rx = cx + Math.cos(a) * (r + 20);
    const ry = cy + Math.sin(a) * (r + 20) * 0.62;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + Math.sin(a * 3) * 8, ry - 26);
    ctx.stroke();
  }
  ctx.fillStyle = night ? '#cfe3ff' : '#fff';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'right';
  // Upper-left of the pool: the old spot (pool mid-height) sat under the
  // gather float, the GATHERING text and the gather palm's fronds.
  ctx.fillText('O A S I S', cx - r - 18, cy - 42);
}

export function drawWorld(ctx, state, cam) {
  drawSand(ctx, state, cam);
  drawOasis(ctx, state, cam);
  // Drifting dust.
  const night = isNight(state.time);
  ctx.fillStyle = night ? 'rgba(190,180,220,0.10)' : 'rgba(255,240,200,0.16)';
  for (const mote of state.world.dust) {
    const sx = mote.x - cam.x;
    const sy = mote.y - cam.y;
    if (sx < 0 || sx > CONFIG.canvasWidth || sy < 0 || sy > CONFIG.canvasHeight) continue;
    ctx.beginPath();
    ctx.arc(sx, sy, mote.s, 0, Math.PI * 2);
    ctx.fill();
  }
}
