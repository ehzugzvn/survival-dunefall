// hud.js — the HUD in the same desert art as the world: health hearts,
// hunger and thirst bars top-left, the sun/moon day dial and the heat dial
// top-centre, resource chips top-right, the five-slot hotbar bottom-centre,
// one objective line, a two-line event log, the red threat banner, and the
// two-column craft panel. Spacious, big type, nothing overlaps.
import { CONFIG, RECIPES, HOTBAR } from './config.js';
import { recipeState, costText } from './crafting.js';
import { timeLabel } from './world.js';

function panel(ctx, x, y, w, h, alpha) {
  ctx.fillStyle = `rgba(24,16,8,${alpha ?? 0.55})`;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(244,211,94,0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, fill) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 2, Math.max(4, (w - 4) * Math.max(0, Math.min(1, frac))), h - 4, 4);
  ctx.fill();
}

// Bold near-black label on a light sand pill, ABOVE its bar: at
// contact-sheet size white text inside a bright bar washed out entirely.
function meterLabel(ctx, x, y, text) {
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'left';
  const w = ctx.measureText(text).width + 14;
  ctx.fillStyle = 'rgba(255,233,168,0.95)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 19, 6);
  ctx.fill();
  ctx.fillStyle = '#2a1a08';
  ctx.fillText(text, x + 7, y + 14);
}

function drawMeters(ctx, state) {
  const p = state.player;
  panel(ctx, 14, 14, 268, 142, 0.55);
  // Hearts.
  for (let i = 0; i < 5; i++) {
    const hx = 30 + i * 30;
    const hy = 34;
    const full = p.hp > i * 20;
    const half = !full && p.hp > i * 20 - 10;
    ctx.font = '22px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = full ? '#ff5a5a' : half ? '#ff9d9d' : 'rgba(255,255,255,0.25)';
    ctx.fillText('♥', hx, hy);
  }
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(`${Math.ceil(p.hp)} HP`, 186, 34);
  // Label above its bar, never white text inside a bright bar.
  meterLabel(ctx, 26, 46, `HUNGER ${Math.floor(p.hunger)}`);
  bar(ctx, 26, 68, 244, 20, p.hunger / 100, '#ffb347');
  meterLabel(ctx, 26, 94, `THIRST ${Math.floor(p.thirst)}`);
  bar(ctx, 26, 116, 244, 20, p.thirst / 100, '#2fb3c9');
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(`💧 Water carried: ${p.water}`, 26, 150);
}

function drawDials(ctx, state) {
  const info = timeLabel(state.time, state.day);
  const cx = CONFIG.canvasWidth / 2;
  panel(ctx, cx - 190, 14, 380, 78, 0.55);
  // Day dial: sun arcs across by day, moon by night.
  const dx = cx - 110;
  const dy = 52;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(dx, dy, 26, Math.PI, 0);
  ctx.stroke();
  const ang = Math.PI + info.phase * Math.PI;
  const ox = dx + Math.cos(ang) * 26;
  const oy = dy + Math.sin(ang) * 26;
  if (info.night) {
    ctx.fillStyle = '#e8ecff';
    ctx.beginPath();
    ctx.arc(ox, oy, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(24,16,8,0.9)';
    ctx.beginPath();
    ctx.arc(ox + 5, oy - 3, 9, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#ffd34d';
    ctx.beginPath();
    ctx.arc(ox, oy, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd34d';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(ox + Math.cos(a) * 15, oy + Math.sin(a) * 15);
      ctx.lineTo(ox + Math.cos(a) * 19, oy + Math.sin(a) * 19);
      ctx.stroke();
    }
  }
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.fillText(info.text, dx, 86);
  // Heat dial: SCORCHING at noon, COLD at night.
  const hx = cx + 110;
  const hy = 52;
  const heat = state.heat;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(hx, hy, 26, Math.PI, 0);
  ctx.stroke();
  const hAng = Math.PI + heat * Math.PI;
  ctx.strokeStyle = heat > 0.75 ? '#ff5a2e' : heat > 0.4 ? '#ffb347' : '#7dd8ff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(hx, hy, 26, Math.PI, hAng);
  ctx.stroke();
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(heat > 0.75 ? 'SCORCHING' : heat > 0.4 ? 'HOT' : state.night ? 'COLD' : 'WARM', hx, 86);
  // Objective line under the dials, on a dark pill so it reads over sand or water.
  ctx.font = 'bold 15px Georgia, serif';
  const ow = ctx.measureText(state.objective).width + 28;
  ctx.fillStyle = 'rgba(24,16,8,0.55)';
  ctx.beginPath();
  ctx.roundRect(cx - ow / 2, 96, ow, 24, 8);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(state.objective, cx, 112);
}

function drawChips(ctx, state) {
  const p = state.player;
  const chips = [
    ['💧', 'Water', p.water],
    ['🌴', 'Dates', p.inv.dates],
    ['🌵', 'Cactus', p.inv.cactus],
    ['🪨', 'Stone', p.inv.sandstone],
    ['🦴', 'Bone', p.inv.bone],
    ['🌿', 'Fiber', p.inv.fiber],
  ];
  // Two rows of three, clear of the day dials in the centre.
  const w = 138;
  const h = 30;
  const gap = 8;
  const cols = 3;
  const totalW = cols * (w + gap) - gap;
  const x0 = CONFIG.canvasWidth - 14 - totalW;
  ctx.font = 'bold 14px Georgia, serif';
  chips.forEach(([icon, label, n], i) => {
    const x = x0 + (i % cols) * (w + gap);
    const y = 14 + Math.floor(i / cols) * (h + gap);
    panel(ctx, x, y, w, h, 0.55);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff';
    ctx.fillText(`${icon} ${label}`, x + 8, y + 20);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd34d';
    ctx.fillText(String(n), x + w - 8, y + 20);
  });
}

function drawHotbar(ctx, state) {
  const p = state.player;
  const slot = 74;
  const gap = 10;
  const total = HOTBAR.length * slot + (HOTBAR.length - 1) * gap;
  let x = (CONFIG.canvasWidth - total) / 2;
  const y = CONFIG.canvasHeight - 92;
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  for (let i = 0; i < HOTBAR.length; i++) {
    const item = HOTBAR[i];
    const selected = state.selectedSlot === i;
    ctx.fillStyle = selected ? 'rgba(244,211,94,0.85)' : 'rgba(24,16,8,0.6)';
    ctx.beginPath();
    ctx.roundRect(x, y, slot, slot, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? '#fff' : 'rgba(244,211,94,0.7)';
    ctx.lineWidth = selected ? 3 : 2;
    ctx.stroke();
    ctx.font = '26px Georgia, serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(item.icon, x + slot / 2, y + 36);
    ctx.font = 'bold 12px Georgia, serif';
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(item.label, x + slot / 2, y + 56);
    let count = 0;
    if (item.id === 'dates') count = p.inv.dates;
    else if (item.id === 'cactus') count = p.inv.cactus;
    else if (item.id === 'water') count = p.water;
    else if (item.id === 'torch') count = p.torch ? 1 : 0;
    else if (item.id === 'bandage') count = p.bandages;
    ctx.font = 'bold 14px Georgia, serif';
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'right';
    ctx.fillText(`×${count}`, x + slot - 6, y + 18);
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.fillText(item.key, x + 10, y + 14);
    x += slot + gap;
  }
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('WASD move · E gather / drink · Click attack · 1–5 use · C craft · R restart', CONFIG.canvasWidth / 2, CONFIG.canvasHeight - 6);
}

function drawLog(ctx, state) {
  ctx.font = '14px Georgia, serif';
  ctx.textAlign = 'left';
  let y = CONFIG.canvasHeight - 116;
  for (const line of state.log) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    const w = ctx.measureText(line).width + 16;
    ctx.beginPath();
    ctx.roundRect(14, y - 16, w, 22, 6);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(line, 22, y);
    y -= 26;
  }
}

function drawBanner(ctx, state) {
  if (state.bannerT <= 0 || !state.banner) return;
  const cx = CONFIG.canvasWidth / 2;
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'center';
  const w = ctx.measureText(state.banner).width + 48;
  ctx.fillStyle = 'rgba(160,10,10,0.85)';
  ctx.beginPath();
  ctx.roundRect(cx - w / 2, 128, w, 46, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffd34d';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.fillText(state.banner, cx, 159);
  // Heat / night status line under the banner.
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillStyle = state.night ? '#bcd6ff' : '#ffe9a8';
  ctx.fillText(
    state.night ? 'COLD NIGHT — vipers hunt' : state.heat > 0.75 ? 'SCORCHING — thirst drains fast' : '',
    cx, 196,
  );
}

function drawCraftPanel(ctx, state) {
  if (!state.craftOpen) return;
  const p = state.player;
  const px = CONFIG.canvasWidth - 470;
  const py = 120;
  const pw = 456;
  const ph = 448;
  panel(ctx, px, py, pw, ph, 0.82);
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd34d';
  ctx.fillText('CRAFT  —  press C to close', px + 18, py + 32);
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('Click a recipe to craft it beside Zara.', px + 18, py + 54);
  const colW = (pw - 36) / 2;
  const rowH = 122;
  state.craftRects = [];
  RECIPES.forEach((recipe, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = px + 18 + col * colW;
    const y = py + 66 + row * rowH;
    const { ready, missing } = recipeState(state, recipe);
    ctx.fillStyle = ready ? 'rgba(47,143,74,0.55)' : 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.roundRect(x, y, colW - 12, rowH - 12, 8);
    ctx.fill();
    ctx.strokeStyle = ready ? '#7ddc8a' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = '22px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(recipe.icon, x + 10, y + 30);
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(recipe.name, x + 44, y + 28);
    ctx.font = '12px Georgia, serif';
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(costText(recipe), x + 10, y + 52);
    // Wrap the blurb over at most two lines, clear of the READY line.
    const words = recipe.blurb.split(' ');
    let line = '';
    let ly = y + 70;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const word of words) {
      if (ctx.measureText(`${line} ${word}`).width > colW - 32 && line) {
        ctx.fillText(line.trim(), x + 10, ly);
        line = word;
        ly += 15;
      } else line += ` ${word}`;
    }
    ctx.fillText(line.trim(), x + 10, ly);
    ctx.font = 'bold 14px Georgia, serif';
    ctx.fillStyle = ready ? '#7ddc8a' : '#ff9d9d';
    ctx.fillText(ready ? '✓ READY' : `NEED ${missing.join(', ')}`, x + 10, y + rowH - 14);
    state.craftRects.push({ x, y, w: colW - 12, h: rowH - 12, recipe });
  });
  // Inventory reminder inside the panel.
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(
    `Carrying: ${p.inv.dates} dates · ${p.inv.cactus} cactus · ${p.inv.sandstone} stone · ${p.inv.bone} bone · ${p.inv.fiber} fiber · ${p.water} water`,
    px + 18, py + ph - 12,
  );
}

function drawStartScreen(ctx, state) {
  ctx.fillStyle = 'rgba(20,12,4,0.72)';
  ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillStyle = '#f4d35e';
  ctx.fillText('DUNEFALL', CONFIG.canvasWidth / 2, 190);
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('Survive the Thirsting Oasis', CONFIG.canvasWidth / 2, 232);
  ctx.font = '18px Georgia, serif';
  ctx.fillStyle = '#ffe9a8';
  const lines = [
    'Zara, a stranded caravan guide, must live through the dune sea.',
    'Gather dates, cactus fruit, sandstone, bone and palm fiber.',
    'Craft a shade tent, an oasis well and a sun still — and a spear.',
    'Drink at the oasis. At noon the heat drains your thirst fast.',
    'At night the dune viper and the sand scorpions hunt.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, CONFIG.canvasWidth / 2, 300 + i * 30));
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('Press ENTER or click to begin', CONFIG.canvasWidth / 2, 500);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText('WASD / arrows move · E gather or drink · Click to attack · 1–5 hotbar · C craft', CONFIG.canvasWidth / 2, 540);
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(20,6,4,0.78)';
  ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
  ctx.textAlign = 'center';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillStyle = '#ff5a5a';
  ctx.fillText('THE DESERT CLAIMS ZARA', CONFIG.canvasWidth / 2, 300);
  ctx.font = '22px Georgia, serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(state.overReason || 'Zara did not survive.', CONFIG.canvasWidth / 2, 350);
  ctx.font = '18px Georgia, serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(
    `Survived ${state.day} day${state.day === 1 ? '' : 's'} · gathered ${state.stats.gathered} · crafted ${state.stats.crafted} · slew ${state.stats.kills}`,
    CONFIG.canvasWidth / 2, 400,
  );
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('Press R to try again', CONFIG.canvasWidth / 2, 470);
}

export function drawHUD(ctx, state) {
  if (state.started === false) {
    drawStartScreen(ctx, state);
    return;
  }
  drawMeters(ctx, state);
  drawDials(ctx, state);
  drawChips(ctx, state);
  drawHotbar(ctx, state);
  drawLog(ctx, state);
  drawBanner(ctx, state);
  drawCraftPanel(ctx, state);
  if (state.over) drawGameOver(ctx, state);
}
