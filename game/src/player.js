// player.js — Zara, the stranded caravan guide: movement, the three
// survival meters (health, hunger, thirst), eating, drinking, and the
// hotbar. The desert drains her; the oasis and her crafts keep her alive.
import { CONFIG } from './config.js';

export function createPlayer(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    face: 1, // 1 right, -1 left
    hp: 100, maxHp: 100,
    hunger: 100, thirst: 100,
    water: 3, // drinks carried
    inv: { dates: 0, cactus: 0, sandstone: 0, bone: 0, fiber: 0 },
    spear: false,
    torch: false,
    torchLit: false,
    bandages: 0,
    swing: 0, // gathering swing progress 0..1, 0 = idle
    swingKind: null,
    hurtFlash: 0,
    moving: false,
  };
}

export function shelterFactor(state) {
  // Standing in a tent's shade slows the desert's drain.
  for (const s of state.structures) {
    if (s.kind !== 'tent') continue;
    const dx = state.player.x - s.x;
    const dy = state.player.y - s.y;
    if (dx * dx + dy * dy < CONFIG.tentShelterRadius * CONFIG.tentShelterRadius) {
      return CONFIG.tentDrainFactor;
    }
  }
  return 1;
}

export function updatePlayer(state, input, dt) {
  const p = state.player;
  if (state.over) return;

  // Movement: WASD or arrows, camera-relative (screen = world here).
  let mx = 0;
  let my = 0;
  if (input.isDown('w') || input.isDown('ArrowUp')) my -= 1;
  if (input.isDown('s') || input.isDown('ArrowDown')) my += 1;
  if (input.isDown('a') || input.isDown('ArrowLeft')) mx -= 1;
  if (input.isDown('d') || input.isDown('ArrowRight')) mx += 1;
  const len = Math.hypot(mx, my);
  p.moving = len > 0;
  if (len > 0) {
    mx /= len;
    my /= len;
    p.face = mx !== 0 ? Math.sign(mx) : p.face;
  }
  p.x += mx * CONFIG.playerSpeed * dt;
  p.y += my * CONFIG.playerSpeed * dt;
  p.x = Math.max(40, Math.min(CONFIG.worldWidth - 40, p.x));
  p.y = Math.max(40, Math.min(CONFIG.worldHeight - 40, p.y));

  // The desert drains her: heat at noon, cold and hunger at night.
  const heat = state.heat;
  const shelter = shelterFactor(state);
  const night = state.night;
  p.thirst -= (CONFIG.thirstDrain + CONFIG.thirstHeatExtra * heat) * shelter * dt;
  p.hunger -= (CONFIG.hungerDrain + (night ? CONFIG.nightHungerExtra : 0)) * shelter * dt;
  p.thirst = Math.max(0, p.thirst);
  p.hunger = Math.max(0, p.hunger);
  if (p.hunger <= 0 || p.thirst <= 0) {
    p.hp -= CONFIG.starveDamage * dt;
  }
  if (p.hurtFlash > 0) p.hurtFlash -= dt;
  if (p.hp <= 0) {
    p.hp = 0;
    state.over = true;
    state.overReason = p.thirst <= 0
      ? 'Zara died of thirst under the burning sun.'
      : p.hunger <= 0
        ? 'Zara starved in the dune sea.'
        : 'A dune viper took Zara down.';
  }

  // Gathering swing ticks down on its own.
  if (p.swing > 0) p.swing = Math.max(0, p.swing - dt / CONFIG.gatherTime);
}

export function eatDates(state) {
  const p = state.player;
  if (p.inv.dates <= 0) return false;
  p.inv.dates -= 1;
  p.hunger = Math.min(100, p.hunger + CONFIG.datesHunger);
  addFloat(state, p.x, p.y - 70, '+26 food', '#ffb347');
  return true;
}

export function eatCactus(state) {
  const p = state.player;
  if (p.inv.cactus <= 0) return false;
  p.inv.cactus -= 1;
  p.hunger = Math.min(100, p.hunger + CONFIG.cactusHunger);
  p.thirst = Math.min(100, p.thirst + CONFIG.cactusThirst);
  addFloat(state, p.x, p.y - 70, '+16 food  +10 water', '#7ddc8a');
  return true;
}

export function drinkWater(state) {
  const p = state.player;
  if (p.water <= 0) {
    addLog(state, 'No water left — drink at the oasis or build a well.');
    return false;
  }
  p.water -= 1;
  p.thirst = Math.min(100, p.thirst + CONFIG.waterThirst);
  addFloat(state, p.x, p.y - 70, '+42 thirst', '#4fd8e8');
  return true;
}

export function useBandage(state) {
  const p = state.player;
  if (p.bandages <= 0) return false;
  if (p.hp >= p.maxHp) return false;
  p.bandages -= 1;
  p.hp = Math.min(p.maxHp, p.hp + CONFIG.bandageHeal);
  addFloat(state, p.x, p.y - 70, '+30 health', '#ff8a8a');
  return true;
}

export function toggleTorch(state) {
  const p = state.player;
  if (!p.torch) return false;
  p.torchLit = !p.torchLit;
  return true;
}

export function addFloat(state, x, y, text, color) {
  state.floats.push({ x, y, text, color: color || '#fff', life: 1.4 });
}

export function addLog(state, text) {
  state.log.unshift(text);
  if (state.log.length > 2) state.log.length = 2;
}

// ---- drawing Zara: deep-teal cloak on gold sand, name tag above ----

export function drawPlayer(ctx, state, cam) {
  const p = state.player;
  const sx = p.x - cam.x;
  const sy = p.y - cam.y;
  const bob = p.moving ? Math.sin(state.animTime * 10) * 3 : 0;
  const night = state.night;

  // White ground ring so she is unmistakable on the sand.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(sx, sy + 34, 34, 12, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Torch glow.
  if (p.torchLit) {
    const glow = ctx.createRadialGradient(sx, sy - 10, 10, sx, sy - 10, 190);
    glow.addColorStop(0, 'rgba(255,190,80,0.35)');
    glow.addColorStop(1, 'rgba(255,190,80,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sx, sy - 10, 190, 0, Math.PI * 2);
    ctx.fill();
  }

  const flash = p.hurtFlash > 0;
  // Cloak: deep teal, wide and high-contrast.
  ctx.fillStyle = flash ? '#ff5a5a' : '#0e6f6b';
  ctx.beginPath();
  ctx.moveTo(sx - 24, sy + 30);
  ctx.quadraticCurveTo(sx - 30, sy - 6, sx - 14, sy - 26 + bob);
  ctx.lineTo(sx + 14, sy - 26 + bob);
  ctx.quadraticCurveTo(sx + 30, sy - 6, sx + 24, sy + 30);
  ctx.closePath();
  ctx.fill();
  // Cloak trim.
  ctx.strokeStyle = '#f4d35e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(sx - 24, sy + 28);
  ctx.lineTo(sx + 24, sy + 28);
  ctx.stroke();
  // Head and teal headscarf.
  ctx.fillStyle = flash ? '#ff8a8a' : '#0b5a57';
  ctx.beginPath();
  ctx.arc(sx, sy - 36 + bob, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(sx + p.face * 4, sy - 34 + bob, 9, 0, Math.PI * 2);
  ctx.fill();
  // Eyes.
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(sx + p.face * 7, sy - 36 + bob, 1.8, 0, Math.PI * 2);
  ctx.fill();
  // Staff in hand.
  ctx.strokeStyle = '#7a5230';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(sx + p.face * 26, sy + 28);
  ctx.lineTo(sx + p.face * 30, sy - 34 + bob);
  ctx.stroke();
  ctx.fillStyle = '#4fd8e8';
  ctx.beginPath();
  ctx.arc(sx + p.face * 30, sy - 38 + bob, 5, 0, Math.PI * 2);
  ctx.fill();
  // Spear on the back when crafted.
  if (p.spear) {
    ctx.strokeStyle = '#c9a86a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(sx - p.face * 18, sy + 26);
    ctx.lineTo(sx - p.face * 34, sy - 44 + bob);
    ctx.stroke();
    ctx.fillStyle = '#e8e8e8';
    ctx.beginPath();
    ctx.moveTo(sx - p.face * 34, sy - 52 + bob);
    ctx.lineTo(sx - p.face * 28, sy - 42 + bob);
    ctx.lineTo(sx - p.face * 40, sy - 42 + bob);
    ctx.closePath();
    ctx.fill();
  }
  // Torch flame in hand when lit.
  if (p.torchLit) {
    ctx.fillStyle = '#ff9d2e';
    ctx.beginPath();
    ctx.arc(sx + p.face * 30, sy - 46 + bob, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe08a';
    ctx.beginPath();
    ctx.arc(sx + p.face * 30, sy - 48 + bob, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Gathering swing arc.
  if (p.swing > 0) {
    const a0 = -Math.PI * 0.7;
    const a1 = a0 + p.swing * Math.PI * 1.4;
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(sx + p.face * 20, sy - 10, 34, a0, a1);
    ctx.stroke();
  }
  // Name tag.
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillText('ZARA', sx + 1, sy - 62 + bob + 1);
  ctx.fillStyle = night ? '#ffe9a8' : '#fff';
  ctx.fillText('ZARA', sx, sy - 62 + bob);
}
