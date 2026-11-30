// Emberwild shot staging: each screenshot is a real game state, built by
// running the true rules with a fixed seed — never a mock render.
// ?shot=start|gather|build|night&seed=7
import { DAY_SECONDS, FIRE_LIGHT } from './config.js';
import { buildFire, buildWall, POND, stepWorld, swingAxe } from './world.js';
import { dist2 } from './random.js';

export function shotFromQuery() {
  const q = new URLSearchParams(window.location.search);
  return { shot: q.get('shot') ?? '', seed: Number(q.get('seed') ?? 7) || 7 };
}

function clearingNear(state, x, y, radius) {
  for (const t of state.trees) if (dist2(x, y, t.x, t.y) < radius * radius) return false;
  for (const r of state.rocks) if (dist2(x, y, r.x, r.y) < radius * radius) return false;
  return true;
}

function inPondArea(x, y, margin) {
  const dx = (x - POND.x) / (POND.rx + margin);
  const dy = (y - POND.y) / (POND.ry + margin);
  return dx * dx + dy * dy < 1;
}

function findClearing(state) {
  for (let tries = 0; tries < 200; tries += 1) {
    const x = 300 + state.rng() * 1800;
    const y = 300 + state.rng() * 1100;
    if (inPondArea(x, y, 200)) continue;
    if (clearingNear(state, x, y, 190)) return { x, y };
  }
  return { x: 1300, y: 900 };
}

function nearTree(state) {
  // The tree nearest the middle of the island, so the shot frames the
  // player with room around them instead of a map corner.
  let best = state.trees[0];
  let bestD = Infinity;
  for (const t of state.trees) {
    const d = dist2(t.x, t.y, 1300, 900);
    if (d < bestD) { best = t; bestD = d; }
  }
  return { x: best.x - 58, y: best.y + 30, tree: best };
}

function settle(state, steps) {
  for (let i = 0; i < steps; i += 1) {
    stepWorld(state, { mx: 0, my: 0 }, 1 / 60);
  }
}

export function applyShot(state, name) {
  const p = state.player;
  state.phase = 'play';
  if (name === 'start') {
    state.time = 0.10 * DAY_SECONDS;
    const spot = nearTree(state);
    p.x = spot.x; p.y = spot.y;
    p.dir = Math.atan2(spot.tree.y - p.y, spot.tree.x - p.x);
    state.inv.wood = 2;
    settle(state, 20);
  } else if (name === 'gather') {
    state.time = 0.30 * DAY_SECONDS;
    const spot = nearTree(state);
    p.x = spot.x; p.y = spot.y;
    p.dir = Math.atan2(spot.tree.y - p.y, spot.tree.x - p.x);
    state.inv.wood = 6; state.inv.stone = 2; state.inv.berry = 3;
    swingAxe(state);
    p.swingT = 0.22; // axe caught mid-swing for the camera
    settle(state, 12);
  } else if (name === 'build') {
    state.time = 0.50 * DAY_SECONDS;
    const c = findClearing(state);
    p.x = c.x; p.y = c.y;
    p.dir = -0.6;
    state.inv.wood = 12; state.inv.stone = 5;
    buildFire(state, c.x + 90, c.y - 40);
    buildWall(state, c.x - 110, c.y + 60);
    buildWall(state, c.x - 110, c.y + 6);
    settle(state, 40);
  } else if (name === 'night') {
    state.time = 0.74 * DAY_SECONDS;
    const c = findClearing(state);
    p.x = c.x; p.y = c.y;
    p.dir = 0.9;
    p.hp = 78; p.hunger = 45;
    state.inv.wood = 8; state.inv.stone = 4;
    buildFire(state, c.x + 80, c.y - 30);
    state.inv.wood = 3; state.inv.stone = 1; state.inv.berry = 1; state.inv.meat = 2;
    // Three wolves closing in from the dark, outside the fire's ward.
    const spots = [
      { x: c.x - 320, y: c.y - 180 },
      { x: c.x - 260, y: c.y + 210 },
      { x: c.x + 300, y: c.y + 160 },
    ];
    for (const s of spots) {
      state.wolves.push({ x: s.x, y: s.y, hp: 30, attackT: 0, flashT: 0, growlT: 0 });
    }
    state.nightSpawnedDay = 1;
    settle(state, 25);
  }
  return state;
}
