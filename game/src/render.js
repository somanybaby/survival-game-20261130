// Emberwild renderer: Canvas 2D. Draws the island, its things, the
// day/night light and the HUD. Reads state, never mutates it.
import { FIRE_LIGHT, VIEW_H, VIEW_W, WORLD_H, WORLD_W } from './config.js';
import { dayFraction, isNight, lightLevel, POND } from './world.js';

export function makeCamera() {
  return { x: 0, y: 0 };
}

export function updateCamera(camera, state, dt) {
  const p = state.player;
  const tx = Math.max(0, Math.min(WORLD_W - VIEW_W, p.x - VIEW_W / 2));
  const ty = Math.max(0, Math.min(WORLD_H - VIEW_H, p.y - VIEW_H / 2));
  const k = 1 - Math.exp(-6 * dt);
  camera.x += (tx - camera.x) * k;
  camera.y += (ty - camera.y) * k;
}

function skyTint(f) {
  // Returns the ground tint for the time of day: warm noon, amber dusk,
  // cold blue night.
  if (f < 0.03) return '#5d7050';
  if (f < 0.45) return '#79a75c';
  if (f < 0.56) return '#b98a4e';
  if (f < 0.94) return '#2c3a4a';
  return '#5d7050';
}

function drawGround(ctx, camera, state, t) {
  const f = dayFraction(state);
  ctx.fillStyle = skyTint(f);
  ctx.fillRect(camera.x, camera.y, VIEW_W, VIEW_H);
  // Soft meadow patches, fixed by decor position so they never shimmer.
  for (const d of state.decor) {
    if (d.x < camera.x - 40 || d.x > camera.x + VIEW_W + 40) continue;
    if (d.y < camera.y - 40 || d.y > camera.y + VIEW_H + 40) continue;
    if (d.kind === 'grass') {
      ctx.strokeStyle = 'rgba(46, 94, 52, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 3 * d.s, d.y - 9 * d.s);
      ctx.moveTo(d.x + 2, d.y);
      ctx.lineTo(d.x + 4 * d.s, d.y - 8 * d.s);
      ctx.stroke();
    } else if (d.kind === 'flower') {
      ctx.fillStyle = d.c;
      ctx.beginPath();
      ctx.arc(d.x, d.y, 3.4, 0, 6.283);
      ctx.fill();
      ctx.fillStyle = '#f7e9a0';
      ctx.beginPath();
      ctx.arc(d.x, d.y, 1.4, 0, 6.283);
      ctx.fill();
    } else if (d.kind === 'stump') {
      ctx.fillStyle = '#6d4c2f';
      ctx.beginPath();
      ctx.ellipse(d.x, d.y, 13, 8, 0, 0, 6.283);
      ctx.fill();
      ctx.fillStyle = '#a9805a';
      ctx.beginPath();
      ctx.ellipse(d.x, d.y - 2, 10, 6, 0, 0, 6.283);
      ctx.fill();
    }
  }
  // The pond: still water with a pale rim.
  ctx.fillStyle = '#3f7d9e';
  ctx.beginPath();
  ctx.ellipse(POND.x, POND.y, POND.rx, POND.ry, 0, 0, 6.283);
  ctx.fill();
  ctx.strokeStyle = 'rgba(214, 238, 245, 0.7)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(POND.x, POND.y, POND.rx - 8, POND.ry - 6, 0, 0, 6.283);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  const wob = Math.sin(t * 0.8) * 6;
  ctx.beginPath();
  ctx.ellipse(POND.x - 60 + wob, POND.y - 20, 46, 10, 0, 0, 6.283);
  ctx.stroke();
}

function drawTree(ctx, tr, t) {
  const sway = Math.sin(t * 1.1 + tr.sway) * 2;
  ctx.fillStyle = '#5d3f24';
  ctx.fillRect(tr.x - 4, tr.y - 8, 8, 16);
  if (tr.kind === 'pine') {
    ctx.fillStyle = '#2c6b34';
    for (let i = 0; i < 3; i += 1) {
      const w = 34 - i * 9;
      const y = tr.y - 12 - i * 16;
      ctx.beginPath();
      ctx.moveTo(tr.x - w / 2 + sway * (i + 1) * 0.3, y);
      ctx.lineTo(tr.x + sway * (i + 1) * 0.3, y - 22);
      ctx.lineTo(tr.x + w / 2 + sway * (i + 1) * 0.3, y);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    ctx.fillStyle = '#3f7d3a';
    ctx.beginPath();
    ctx.arc(tr.x + sway, tr.y - 30, 24, 0, 6.283);
    ctx.arc(tr.x - 16 + sway, tr.y - 18, 16, 0, 6.283);
    ctx.arc(tr.x + 16 + sway, tr.y - 18, 16, 0, 6.283);
    ctx.fill();
    ctx.fillStyle = '#67a34e';
    ctx.beginPath();
    ctx.arc(tr.x - 8 + sway, tr.y - 34, 12, 0, 6.283);
    ctx.fill();
  }
  if (tr.hp < 3) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tr.x - 12, tr.y - 46);
    ctx.lineTo(tr.x - 12 + (3 - tr.hp) * 8, tr.y - 46);
    ctx.stroke();
  }
}

function drawRock(ctx, r) {
  ctx.fillStyle = r.kind === 'moss' ? '#7d8a72' : '#8d97a3';
  ctx.beginPath();
  ctx.moveTo(r.x - 22, r.y + 8);
  ctx.lineTo(r.x - 12, r.y - 14);
  ctx.lineTo(r.x + 10, r.y - 16);
  ctx.lineTo(r.x + 22, r.y + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.moveTo(r.x - 12, r.y - 14);
  ctx.lineTo(r.x + 10, r.y - 16);
  ctx.lineTo(r.x + 4, r.y - 4);
  ctx.lineTo(r.x - 8, r.y - 2);
  ctx.closePath();
  ctx.fill();
  if (r.hp < 3) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(r.x - 12, r.y - 24);
    ctx.lineTo(r.x - 12 + (3 - r.hp) * 8, r.y - 24);
    ctx.stroke();
  }
}

function drawBush(ctx, b, t) {
  ctx.fillStyle = '#2f6b2f';
  ctx.beginPath();
  ctx.arc(b.x, b.y - 6, 16, 0, 6.283);
  ctx.arc(b.x - 12, b.y, 11, 0, 6.283);
  ctx.arc(b.x + 12, b.y, 11, 0, 6.283);
  ctx.fill();
  if (b.berries > 0) {
    ctx.fillStyle = '#ff5f7e';
    for (let i = 0; i < b.berries; i += 1) {
      const a = t * 0.5 + i * 2.4;
      ctx.beginPath();
      ctx.arc(b.x + Math.cos(a) * 10, b.y - 6 + Math.sin(a) * 6, 3.6, 0, 6.283);
      ctx.fill();
    }
  }
}

function drawFire(ctx, fl, t) {
  // Stone ring.
  ctx.fillStyle = '#7c8288';
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * 6.283;
    ctx.beginPath();
    ctx.arc(fl.x + Math.cos(a) * 20, fl.y + Math.sin(a) * 14, 5, 0, 6.283);
    ctx.fill();
  }
  // Crossed logs.
  ctx.strokeStyle = '#5d3f24';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(fl.x - 12, fl.y + 6);
  ctx.lineTo(fl.x + 12, fl.y - 4);
  ctx.moveTo(fl.x + 12, fl.y + 6);
  ctx.lineTo(fl.x - 12, fl.y - 4);
  ctx.stroke();
  // Flame: three flickering tongues.
  const flick = Math.sin(t * 9 + fl.x) * 3 + Math.sin(t * 17) * 2;
  const flame = (w, h, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(fl.x - w, fl.y);
    ctx.quadraticCurveTo(fl.x - w * 0.6, fl.y - h * 0.7, fl.x + flick * 0.4, fl.y - h);
    ctx.quadraticCurveTo(fl.x + w * 0.6, fl.y - h * 0.7, fl.x + w, fl.y);
    ctx.closePath();
    ctx.fill();
  };
  flame(13, 26, '#ff7b24');
  flame(9, 19, '#ffc93d');
  flame(5, 12, '#fff3b0');
}

function drawWall(ctx, w) {
  ctx.fillStyle = '#8a6a42';
  for (let i = -1; i <= 1; i += 1) {
    ctx.fillRect(w.x + i * 15 - 6, w.y - 24, 12, 48);
    ctx.fillStyle = i === 0 ? '#a5804f' : '#8a6a42';
  }
  ctx.fillStyle = '#6d4c2f';
  ctx.fillRect(w.x - 24, w.y - 6, 48, 6);
}

function drawWolf(ctx, w, t) {
  const bob = Math.sin(t * 10 + w.x) * 1.5;
  const body = w.flashT > 0 ? '#f2f2f2' : '#5a5f6b';
  const dark = w.flashT > 0 ? '#e0e0e0' : '#434854';
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(w.x, w.y + bob, 22, 12, 0, 0, 6.283);
  ctx.fill();
  // Head, ears, snout, tail.
  const hx = w.x + 22;
  ctx.beginPath();
  ctx.arc(hx, w.y - 4 + bob, 10, 0, 6.283);
  ctx.fill();
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(hx - 6, w.y - 12 + bob);
  ctx.lineTo(hx - 2, w.y - 20 + bob);
  ctx.lineTo(hx + 2, w.y - 12 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(hx + 8, w.y + 2 + bob);
  ctx.lineTo(hx + 20, w.y - 2 + bob);
  ctx.lineTo(hx + 18, w.y + 6 + bob);
  ctx.closePath();
  ctx.fill();
  // Legs.
  ctx.strokeStyle = dark;
  ctx.lineWidth = 3;
  const lp = Math.sin(t * 12 + w.y) * 4;
  ctx.beginPath();
  ctx.moveTo(w.x - 12, w.y + 8);
  ctx.lineTo(w.x - 12 + lp, w.y + 16);
  ctx.moveTo(w.x + 12, w.y + 8);
  ctx.lineTo(w.x + 12 - lp, w.y + 16);
  ctx.stroke();
  // Eyes glow at night.
  ctx.fillStyle = '#ff4d4d';
  ctx.beginPath();
  ctx.arc(hx + 4, w.y - 6 + bob, 1.8, 0, 6.283);
  ctx.fill();
  if (w.hp < 30) {
    ctx.fillStyle = '#ff5c5c';
    ctx.fillRect(w.x - 16, w.y - 28, 32 * (w.hp / 30), 4);
  }
}

function drawPlayer(ctx, p, t) {
  const bob = p.moving ? Math.sin(t * 12) * 2 : Math.sin(t * 2) * 0.8;
  const hurt = p.hurtT > 0;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 14, 14, 5, 0, 0, 6.283);
  ctx.fill();
  // Cloak body.
  ctx.fillStyle = hurt ? '#ff8a7a' : '#e07b39';
  ctx.beginPath();
  ctx.arc(p.x, p.y + bob, 15, 0, 6.283);
  ctx.fill();
  // Hood + face.
  ctx.fillStyle = '#c96a2e';
  ctx.beginPath();
  ctx.arc(p.x, p.y - 12 + bob, 10, 0, 6.283);
  ctx.fill();
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath();
  ctx.arc(p.x + Math.cos(p.dir) * 3, p.y - 12 + bob + Math.sin(p.dir) * 3, 6.5, 0, 6.283);
  ctx.fill();
  // Axe: rests on the shoulder, sweeps in an arc while swinging.
  const swing = p.swingT > 0 ? (1 - p.swingT / 0.34) : 0;
  const axeAngle = p.dir + (swing > 0 ? -1.2 + swing * 2.4 : -0.5);
  const hx = p.x + Math.cos(axeAngle) * 20;
  const hy = p.y - 4 + Math.sin(axeAngle) * 20;
  ctx.strokeStyle = '#7a5230';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(hx, hy);
  ctx.stroke();
  ctx.fillStyle = '#c8ccd4';
  ctx.beginPath();
  ctx.arc(hx, hy, 6, 0, 6.283);
  ctx.fill();
  if (swing > 0 && swing < 0.6) {
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 40, p.dir - 1.1, p.dir + 0.9);
    ctx.stroke();
  }
}

function drawDrops(ctx, state) {
  for (const d of state.drops) {
    const bounce = Math.abs(Math.sin(d.t * 5)) * 4;
    ctx.fillStyle = '#b06a3b';
    ctx.beginPath();
    ctx.ellipse(d.x, d.y - bounce, 9, 6, 0.5, 0, 6.283);
    ctx.fill();
    ctx.fillStyle = '#f2e6d0';
    ctx.beginPath();
    ctx.ellipse(d.x - 2, d.y - 2 - bounce, 3, 2, 0.5, 0, 6.283);
    ctx.fill();
  }
}

function drawParticles(ctx, state) {
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, state) {
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  for (const fl of state.floaters) {
    ctx.globalAlpha = Math.min(1, fl.life);
    ctx.fillStyle = fl.color;
    ctx.fillText(fl.text, fl.x, fl.y);
  }
  ctx.globalAlpha = 1;
}

function drawNight(ctx, camera, state) {
  const light = lightLevel(state);
  const dark = (1 - light) * 0.78;
  if (dark <= 0.01) return;
  ctx.fillStyle = `rgba(8, 14, 34, ${dark.toFixed(3)})`;
  ctx.fillRect(camera.x, camera.y, VIEW_W, VIEW_H);
  // Warm light pools: the player carries a little lantern light, and
  // every campfire glows. 'lighter' lifts the dark instead of cutting it.
  ctx.globalCompositeOperation = 'lighter';
  const glow = (x, y, r, strength) => {
    const g = ctx.createRadialGradient(x, y, 8, x, y, r);
    g.addColorStop(0, `rgba(255, 176, 92, ${strength})`);
    g.addColorStop(1, 'rgba(255, 176, 92, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 6.283);
    ctx.fill();
  };
  const p = state.player;
  glow(p.x, p.y, 130, 0.35 * (1 - light) + 0.08);
  for (const fl of state.fires) glow(fl.x, fl.y - 6, FIRE_LIGHT, 0.6);
  ctx.globalCompositeOperation = 'source-over';
}

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#222';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, Math.max(0, w * frac), h);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 6, y + h - 4);
}

function drawHud(ctx, state) {
  const p = state.player;
  // Top-left: health and hunger.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(14, 12, 250, 64);
  bar(ctx, 22, 20, 210, 16, p.hp / 100, p.hurtT > 0 ? '#ff7a6b' : '#e05252', `HP ${Math.ceil(p.hp)}`);
  bar(ctx, 22, 44, 210, 16, p.hunger / 100, '#e8a13c', `HUNGER ${Math.ceil(p.hunger)}`);
  // Top-center: day and a clock dial.
  const f = dayFraction(state);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(VIEW_W / 2 - 130, 12, 260, 44);
  ctx.fillStyle = '#f5ead2';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`DAY ${state.day}  ${isNight(state) ? 'NIGHT' : 'DAY'}`, VIEW_W / 2, 32);
  const cx = VIEW_W / 2 + 104;
  ctx.strokeStyle = '#f5ead2';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, 34, 10, 0, 6.283);
  ctx.stroke();
  const sunA = -Math.PI / 2 + f * Math.PI * 2;
  ctx.fillStyle = isNight(state) ? '#cfd8ff' : '#ffd94d';
  ctx.beginPath();
  ctx.arc(cx + Math.cos(sunA) * 10, 34 + Math.sin(sunA) * 10, 4, 0, 6.283);
  ctx.fill();
  // Bottom: hotbar.
  const slots = [
    ['WOOD', state.inv.wood, '#a9805a'],
    ['STONE', state.inv.stone, '#9aa3ad'],
    ['BERRY', state.inv.berry, '#ff5f7e'],
    ['MEAT', state.inv.meat, '#b06a3b'],
  ];
  const bw = 108;
  const bx = (VIEW_W - slots.length * (bw + 8)) / 2;
  slots.forEach(([name, n, color], i) => {
    const x = bx + i * (bw + 8);
    const y = VIEW_H - 52;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(x, y, bw, 40);
    ctx.fillStyle = color;
    ctx.fillRect(x + 8, y + 10, 14, 14);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${name} ${n}`, x + 28, y + 25);
  });
  ctx.fillStyle = '#e8ddc4';
  ctx.font = '13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('1 campfire (5 wood + 3 stone)   2 wall (3 wood)   Q eat berry   F eat meat', VIEW_W / 2, VIEW_H - 60);
  // Recent messages, bottom-left above the hotbar.
  ctx.font = '14px Georgia, serif';
  ctx.textAlign = 'left';
  state.log.slice(-3).forEach((m, i) => {
    ctx.globalAlpha = 0.95 - i * 0.3;
    ctx.fillStyle = '#ffe9b8';
    ctx.fillText(m.text, 18, VIEW_H - 108 + i * 18);
  });
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(6, 12, 8, 0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText('EMBERWILD', VIEW_W / 2, 250);
  ctx.fillStyle = '#f5ead2';
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText('Gather by day. Build a fire. Endure the night.', VIEW_W / 2, 300);
  ctx.font = '18px Georgia, serif';
  ctx.fillStyle = '#cfe0d2';
  const lines = [
    'WASD / arrows — move      Click / Space — chop, mine, fight',
    'Q — eat berries      F — eat meat      1 — campfire      2 — wall',
    'Wolves hunt after dark. A campfire keeps them at bay.',
  ];
  lines.forEach((ln, i) => ctx.fillText(ln, VIEW_W / 2, 380 + i * 30));
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('Click or press Enter to begin', VIEW_W / 2, 510);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 48px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2);
  ctx.font = '18px Georgia, serif';
  ctx.fillText('Press P to keep playing', VIEW_W / 2, VIEW_H / 2 + 40);
}

function drawDead(ctx, state) {
  ctx.fillStyle = 'rgba(20, 4, 4, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff6b5c';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.fillText('THE WILD CLAIMS YOU', VIEW_W / 2, 280);
  ctx.fillStyle = '#f5ead2';
  ctx.font = '22px Georgia, serif';
  const o = state.over ?? { days: 1, slain: 0, gathered: 0 };
  ctx.fillText(`You survived ${o.days} day${o.days > 1 ? 's' : ''} — ${o.slain} wolves slain, ${o.gathered} resources gathered.`, VIEW_W / 2, 340);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('Press R to try again', VIEW_W / 2, 400);
}

export function render(ctx, state, camera, t) {
  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  drawGround(ctx, camera, state, t);
  for (const tr of state.trees) drawTree(ctx, tr, t);
  for (const r of state.rocks) drawRock(ctx, r);
  for (const b of state.bushes) drawBush(ctx, b, t);
  for (const w of state.walls) drawWall(ctx, w);
  for (const fl of state.fires) drawFire(ctx, fl, t);
  drawDrops(ctx, state);
  for (const w of state.wolves) drawWolf(ctx, w, t);
  drawPlayer(ctx, state.player, t);
  drawParticles(ctx, state);
  drawFloaters(ctx, state);
  drawNight(ctx, camera, state);
  ctx.restore();
  if (state.phase === 'play' || state.phase === 'paused') drawHud(ctx, state);
  if (state.phase === 'title') drawTitle(ctx, state);
  if (state.phase === 'paused') drawPaused(ctx);
  if (state.phase === 'dead') drawDead(ctx, state);
}
