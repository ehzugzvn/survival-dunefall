// creatures.js — the desert's hunters. The DUNE VIPER is the signature
// threat: a big coiled sand serpent with red glowing eyes. At night the
// SAND SCORPIONS come out, smaller, faster, tails glowing. They wander,
// smell Zara from far off, close in, and bite — and they can be fought.
import { CONFIG } from './config.js';
import { addFloat, addLog } from './player.js';

export function spawnViper(state, x, y) {
  const c = {
    kind: 'viper',
    x, y,
    hp: CONFIG.viperHp, maxHp: CONFIG.viperHp,
    speed: CONFIG.viperSpeed,
    state: 'wander',
    wanderAngle: state.rng.range(0, Math.PI * 2),
    wanderT: 0,
    attackCd: 0,
    biteT: 0,
    phase: state.rng.range(0, Math.PI * 2),
    warned: false,
  };
  state.creatures.push(c);
  return c;
}

export function spawnScorpion(state, x, y) {
  const c = {
    kind: 'scorpion',
    x, y,
    hp: CONFIG.scorpionHp, maxHp: CONFIG.scorpionHp,
    speed: CONFIG.scorpionSpeed,
    state: 'wander',
    wanderAngle: state.rng.range(0, Math.PI * 2),
    wanderT: 0,
    attackCd: 0,
    biteT: 0,
    phase: state.rng.range(0, Math.PI * 2),
    warned: false,
  };
  state.creatures.push(c);
  return c;
}

function creatureAggro(state, c) {
  return c.kind === 'viper' ? CONFIG.viperAggroRange : CONFIG.scorpionAggroRange;
}

function creatureBiteRange(state, c) {
  return c.kind === 'viper' ? CONFIG.viperBiteRange : CONFIG.scorpionBiteRange;
}

function creatureDamage(state, c) {
  return c.kind === 'viper' ? CONFIG.viperDamage : CONFIG.scorpionDamage;
}

export function updateCreatures(state, dt) {
  const p = state.player;
  for (const c of state.creatures) {
    if (c.hp <= 0) continue;
    const dx = p.x - c.x;
    const dy = p.y - c.y;
    const dist = Math.hypot(dx, dy);
    const aggro = creatureAggro(state, c);
    const bite = creatureBiteRange(state, c);
    c.attackCd = Math.max(0, c.attackCd - dt);
    c.biteT = Math.max(0, c.biteT - dt);

    // The "!" warning: the creature is close enough to smell Zara but
    // has not reached her yet — the camera already shows the danger.
    if (dist < aggro + 160 && !c.warned) {
      c.warned = true;
      state.banner = c.kind === 'viper' ? '! DUNE VIPER NEARBY !' : '! SAND SCORPION NEARBY !';
      state.bannerT = 2.6;
      addLog(state, c.kind === 'viper'
        ? 'A dune viper slides over the ridge…'
        : 'Scorpions stir in the cold sand…');
    }

    if (dist < aggro) {
      c.state = 'hunt';
      const speed = c.speed * (c.kind === 'scorpion' && state.night ? 1.15 : 1);
      c.x += (dx / dist) * speed * dt;
      c.y += (dy / dist) * speed * dt;
      c.face = dx >= 0 ? 1 : -1;
      // Torchlight holds scorpions at a little distance.
      if (c.kind === 'scorpion' && p.torchLit && dist < 130) {
        c.x -= (dx / dist) * speed * 1.6 * dt;
        c.y -= (dy / dist) * speed * 1.6 * dt;
      }
    } else {
      c.state = 'wander';
      c.wanderT -= dt;
      if (c.wanderT <= 0) {
        c.wanderAngle = state.rng.range(0, Math.PI * 2);
        c.wanderT = state.rng.range(1.5, 4);
      }
      c.x += Math.cos(c.wanderAngle) * c.speed * 0.35 * dt;
      c.y += Math.sin(c.wanderAngle) * c.speed * 0.35 * dt;
      c.x = Math.max(50, Math.min(CONFIG.worldWidth - 50, c.x));
      c.y = Math.max(50, Math.min(CONFIG.worldHeight - 50, c.y));
    }

    // Bite when close.
    if (dist < bite && c.attackCd <= 0 && !state.over) {
      c.attackCd = 1.4;
      c.biteT = 0.35;
      p.hp -= creatureDamage(state, c);
      p.hurtFlash = 0.4;
      addFloat(state, p.x, p.y - 70, `-${creatureDamage(state, c)} HP`, '#ff5a5a');
      addLog(state, c.kind === 'viper' ? 'The viper bites!' : 'A scorpion stings!');
      if (p.hp <= 0) {
        p.hp = 0;
        state.over = true;
        state.overReason = c.kind === 'viper'
          ? 'A dune viper took Zara down.'
          : 'Sand scorpions took Zara down.';
      }
    }
  }
  // The dead are cleared.
  state.creatures = state.creatures.filter((c) => c.hp > 0);
}

// Zara strikes: click a creature, or the nearest one in range.
export function attackNearest(state, worldX, worldY) {
  const p = state.player;
  const range = p.spear ? CONFIG.attackRangeSpear : CONFIG.attackRange;
  let best = null;
  let bestD = range;
  // A click on a creature picks that one; otherwise the nearest in range.
  for (const c of state.creatures) {
    const dClick = Math.hypot(c.x - worldX, c.y - worldY);
    const dPlayer = Math.hypot(c.x - p.x, c.y - p.y);
    const score = dClick < 70 ? dPlayer : dPlayer + 1000;
    if (dPlayer < bestD && (dClick < 70 || best === null)) {
      if (score < (best ? best._score : Infinity)) {
        best = c;
        best._score = score;
      }
    }
  }
  if (!best) return false;
  const dmg = p.spear ? CONFIG.attackDamageSpear : CONFIG.attackDamage;
  best.hp -= dmg;
  best.x += (best.x - p.x) * 0.12;
  best.y += (best.y - p.y) * 0.12;
  addFloat(state, best.x, best.y - 60, `-${dmg}`, '#ffd34d');
  if (best.hp <= 0) {
    state.stats.kills += 1;
    const drop = best.kind === 'viper' ? 'bone' : 'fiber';
    p.inv[drop] = (p.inv[drop] || 0) + 2;
    addFloat(state, best.x, best.y - 40, best.kind === 'viper' ? 'Viper slain!  +2 Bone' : 'Scorpion crushed!  +2 Fiber', '#ffd34d');
    addLog(state, best.kind === 'viper' ? 'Viper slain — its bones are yours.' : 'Scorpion crushed.');
  }
  return true;
}

// ---- drawing ----

function drawViper(ctx, c, night, animTime) {
  const x = c.x;
  const y = c.y;
  const slither = Math.sin(animTime * 3 + c.phase) * 8;
  const face = c.face || 1;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(x, y + 26, 92, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  // Coil geometry, shared by the body, its outline and the dorsal stripe.
  const segs = 9;
  const pos = [];
  for (let i = 0; i < segs; i++) {
    const t = i / (segs - 1);
    pos.push({
      x: x - face * (100 - t * 150) + Math.sin(animTime * 3 + c.phase + t * 5) * 12,
      y: y + 8 - Math.sin(t * Math.PI) * 26 + slither * (1 - t),
      r: 12 + Math.sin(t * Math.PI) * 14,
    });
  }
  // Coiled body: alternating light/dark scales, each dark-outlined, with a
  // dorsal stripe tying them into one serpent instead of a string of beads.
  for (let i = segs - 1; i >= 0; i--) {
    const s = pos[i];
    ctx.fillStyle = i % 2 === 0 ? '#e0b264' : '#7a5a22';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(58,42,18,0.65)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,235,180,0.45)';
    ctx.beginPath();
    ctx.arc(s.x - s.r * 0.25, s.y - s.r * 0.3, s.r * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(58,42,18,0.55)';
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pos.forEach((s, i) => {
    if (i === 0) ctx.moveTo(s.x, s.y - s.r * 0.55);
    else ctx.lineTo(s.x, s.y - s.r * 0.55);
  });
  ctx.stroke();
  // Head: bigger, darker sand-brown, dark-outlined so it stands off the body.
  const hx = x + face * 62;
  const hy = y - 34 + slither * 0.5;
  ctx.fillStyle = '#6b4a1f';
  ctx.beginPath();
  ctx.ellipse(hx, hy, 32, 21, face * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a2a12';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Brow ridge.
  ctx.fillStyle = '#54381a';
  ctx.beginPath();
  ctx.ellipse(hx + face * 8, hy - 8, 16, 8, face * 0.25, 0, Math.PI * 2);
  ctx.fill();
  // Jaw line.
  ctx.strokeStyle = '#3a2a12';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(hx + face * 30, hy + 2);
  ctx.quadraticCurveTo(hx + face * 10, hy + 12, hx - face * 16, hy + 10);
  ctx.stroke();
  // Fangs.
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(hx + face * 26, hy + 6);
  ctx.lineTo(hx + face * 21, hy + 6);
  ctx.lineTo(hx + face * 24, hy + 15);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(hx + face * 17, hy + 8);
  ctx.lineTo(hx + face * 12, hy + 8);
  ctx.lineTo(hx + face * 15, hy + 16);
  ctx.closePath();
  ctx.fill();
  // Forked tongue.
  if (c.biteT > 0 || Math.sin(animTime * 2 + c.phase) > 0.6) {
    ctx.strokeStyle = '#e84a4a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(hx + face * 30, hy + 4);
    ctx.lineTo(hx + face * 44, hy + 8);
    ctx.moveTo(hx + face * 44, hy + 8);
    ctx.lineTo(hx + face * 52, hy + 2);
    ctx.moveTo(hx + face * 44, hy + 8);
    ctx.lineTo(hx + face * 52, hy + 14);
    ctx.stroke();
  }
  // Two red glowing eyes.
  for (const [ex, ey, er] of [[14, -9, 6], [3, -12, 5]]) {
    ctx.fillStyle = 'rgba(255,46,46,0.35)';
    ctx.beginPath();
    ctx.arc(hx + face * ex, hy + ey, er + 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff2e2e';
    ctx.beginPath();
    ctx.arc(hx + face * ex, hy + ey, er, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd0d0';
    ctx.beginPath();
    ctx.arc(hx + face * ex, hy + ey, er * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Label and red HP bar.
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillText('DUNE VIPER', x + 1, y - 66 + 1);
  ctx.fillStyle = '#ffd34d';
  ctx.fillText('DUNE VIPER', x, y - 66);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 42, y - 60, 84, 9);
  ctx.fillStyle = '#e83030';
  ctx.fillRect(x - 41, y - 59, 82 * (c.hp / c.maxHp), 7);
}

function drawScorpion(ctx, c, night, animTime) {
  const x = c.x;
  const y = c.y;
  const face = c.face || 1;
  const wiggle = Math.sin(animTime * 6 + c.phase) * 3;
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(x, y + 12, 34, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Tail, curled up with a glowing stinger.
  ctx.strokeStyle = '#3a2a1a';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x - face * 22, y);
  ctx.quadraticCurveTo(x - face * 44, y - 6, x - face * 40, y - 30 + wiggle);
  ctx.stroke();
  ctx.fillStyle = '#ffcf3d';
  ctx.beginPath();
  ctx.arc(x - face * 40, y - 32 + wiggle, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,207,61,0.35)';
  ctx.beginPath();
  ctx.arc(x - face * 40, y - 32 + wiggle, 12, 0, Math.PI * 2);
  ctx.fill();
  // Body and claws.
  ctx.fillStyle = night ? '#2e2118' : '#5a3a22';
  ctx.beginPath();
  ctx.ellipse(x, y, 26, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = night ? '#3d2c1e' : '#6a452a';
  ctx.beginPath();
  ctx.arc(x + face * 26, y + 2, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + face * 26, y - 6, 7, 0, Math.PI * 2);
  ctx.fill();
  // Legs.
  ctx.strokeStyle = night ? '#2e2118' : '#5a3a22';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * 12, y + 6);
    ctx.lineTo(x + i * 16, y + 16);
    ctx.stroke();
  }
  // Eyes.
  ctx.fillStyle = '#ff2e2e';
  ctx.beginPath();
  ctx.arc(x + face * 22, y - 4, 3, 0, Math.PI * 2);
  ctx.fill();
  // HP bar.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 24, y - 46, 48, 6);
  ctx.fillStyle = '#e83030';
  ctx.fillRect(x - 23, y - 45, 46 * (c.hp / c.maxHp), 4);
}

export function drawCreatures(ctx, state, cam) {
  const W = CONFIG.canvasWidth;
  const H = CONFIG.canvasHeight;
  for (const c of state.creatures) {
    const sx = c.x - cam.x;
    const sy = c.y - cam.y;
    if (sx < -140 || sx > W + 140 || sy < -110 || sy > H + 110) continue;
    const fake = { ...c, x: sx, y: sy };
    if (c.kind === 'viper') drawViper(ctx, fake, state.night, state.animTime);
    else drawScorpion(ctx, fake, state.night, state.animTime);
    // "!" warning marker while it is hunting Zara.
    if (c.state === 'hunt') {
      const pulse = 1 + Math.sin(state.animTime * 6) * 0.15;
      ctx.font = `bold ${Math.round(26 * pulse)}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillText('!', sx + 1, sy - 86 + 1);
      ctx.fillStyle = '#ff2e2e';
      ctx.fillText('!', sx, sy - 86);
    }
  }
}

// A direction arrow at the screen edge pointing at an off-screen hunter.
export function drawThreatWarnings(ctx, state, cam) {
  const W = CONFIG.canvasWidth;
  const H = CONFIG.canvasHeight;
  for (const c of state.creatures) {
    if (c.state !== 'hunt') continue;
    const sx = c.x - cam.x;
    const sy = c.y - cam.y;
    if (sx > 0 && sx < W && sy > 0 && sy < H) continue;
    const cx = Math.max(40, Math.min(W - 40, sx));
    const cy = Math.max(120, Math.min(H - 40, sy));
    ctx.font = 'bold 30px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff2e2e';
    ctx.fillText('!', cx, cy);
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(c.kind === 'viper' ? 'VIPER' : 'SCORPION', cx, cy + 18);
  }
}
