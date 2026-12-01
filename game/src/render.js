// render.js — the canvas painter. One frame: sand and oasis, structures,
// gatherables, creatures, Zara, floating pickups, then the night's dark
// with pools of light. The camera follows Zara and never leaves the world.
import { CONFIG } from './config.js';
import { drawWorld, isNight } from './world.js';
import { drawNodes } from './resources.js';
import { drawStructures } from './crafting.js';
import { drawCreatures, drawThreatWarnings } from './creatures.js';
import { drawPlayer } from './player.js';

export function cameraFor(state) {
  const p = state.player;
  const x = Math.max(0, Math.min(CONFIG.worldWidth - CONFIG.canvasWidth, p.x - CONFIG.canvasWidth / 2));
  const y = Math.max(0, Math.min(CONFIG.worldHeight - CONFIG.canvasHeight, p.y - CONFIG.canvasHeight / 2));
  return { x, y };
}

function drawFloats(ctx, state, cam) {
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  for (const f of state.floats) {
    const sx = f.x - cam.x;
    const sy = f.y - cam.y - (1.4 - f.life) * 46;
    ctx.globalAlpha = Math.min(1, f.life);
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillText(f.text, sx + 1, sy + 1);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, sx, sy);
  }
  ctx.globalAlpha = 1;
}

let nightCanvas = null;

function drawNightOverlay(ctx, state) {
  if (!state.night) return;
  if (!nightCanvas) {
    nightCanvas = document.createElement('canvas');
    nightCanvas.width = CONFIG.canvasWidth;
    nightCanvas.height = CONFIG.canvasHeight;
  }
  const nctx = nightCanvas.getContext('2d');
  nctx.clearRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
  // Deep blue dark, then cut holes of warm light around Zara and torches.
  nctx.fillStyle = 'rgba(8,10,38,0.42)';
  nctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
  const p = state.player;
  const cam = state.cam;
  const lights = [{ x: p.x - cam.x, y: p.y - cam.y, r: p.torchLit ? 260 : 170 }];
  for (const c of state.creatures) {
    if (c.kind === 'scorpion') {
      lights.push({ x: c.x - cam.x, y: c.y - cam.y, r: 60 });
    }
  }
  for (const s of state.structures) {
    if (s.kind === 'tent') lights.push({ x: s.x - cam.x, y: s.y - cam.y, r: 90 });
  }
  nctx.globalCompositeOperation = 'destination-out';
  for (const light of lights) {
    const g = nctx.createRadialGradient(light.x, light.y, 10, light.x, light.y, light.r);
    g.addColorStop(0, 'rgba(0,0,0,0.9)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    nctx.fillStyle = g;
    nctx.beginPath();
    nctx.arc(light.x, light.y, light.r, 0, Math.PI * 2);
    nctx.fill();
  }
  nctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(nightCanvas, 0, 0);
  // Warm tint where the light fell.
  ctx.globalCompositeOperation = 'lighter';
  for (const light of lights) {
    const g = ctx.createRadialGradient(light.x, light.y, 10, light.x, light.y, light.r);
    g.addColorStop(0, 'rgba(255,180,80,0.10)');
    g.addColorStop(1, 'rgba(255,180,80,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(light.x, light.y, light.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
}

export function render(ctx, state) {
  const cam = state.cam;
  ctx.clearRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
  drawWorld(ctx, state, cam);
  drawStructures(ctx, state, cam);
  drawNodes(ctx, state, cam);
  drawCreatures(ctx, state, cam);
  drawPlayer(ctx, state, cam);
  drawFloats(ctx, state, cam);
  drawNightOverlay(ctx, state);
  drawThreatWarnings(ctx, state, cam);
  // Noon heat shimmer: a bright wash at the top of the frame.
  if (!state.night && state.heat > 0.8) {
    const g = ctx.createLinearGradient(0, 0, 0, 140);
    g.addColorStop(0, 'rgba(255,240,190,0.20)');
    g.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CONFIG.canvasWidth, 140);
  }
  // Hurt vignette.
  const p = state.player;
  if (p.hurtFlash > 0) {
    ctx.fillStyle = `rgba(220,30,30,${Math.min(0.3, p.hurtFlash * 0.6)})`;
    ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
  }
}
