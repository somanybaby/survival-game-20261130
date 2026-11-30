// Emberwild world: the pure game logic. No browser calls anywhere in
// this file, so Node can import it and test the rules directly.
// A world is plain data; stepWorld(state, input, dt) advances it.
import {
  AXE_ARC, AXE_COOLDOWN, AXE_DAMAGE, AXE_RANGE, BERRY_FOOD, BUSH_BERRIES,
  BUSH_REGROW, DAY_SECONDS, FIRE_HEAL, FIRE_LIGHT, FIRE_STONE, FIRE_WARD,
  FIRE_WOOD, HUNGER_DRAIN, MEAT_FOOD, PLAYER_RADIUS, PLAYER_SPEED,
  ROCK_HITS, ROCK_STONE, STARVE_DAMAGE, TREE_HITS, TREE_WOOD, WALL_RADIUS,
  WALL_WOOD, WOLF_ATTACK_COOLDOWN, WOLF_DAMAGE, WOLF_HP, WOLF_MEAT,
  WOLF_SPAWN_BASE, WOLF_SPAWN_MAX, WOLF_SPEED, WORLD_H, WORLD_W,
} from './config.js';
import { angleTo, clamp, dist2, mulberry32, pick, range } from './random.js';

export const POND = { x: 1980, y: 420, rx: 280, ry: 150 };

function inPond(x, y) {
  const dx = (x - POND.x) / POND.rx;
  const dy = (y - POND.y) / POND.ry;
  return dx * dx + dy * dy < 1;
}

function scatter(rng, count, margin, avoidPond, minGap, placed) {
  const out = [];
  let guard = 0;
  while (out.length < count && guard < count * 40) {
    guard += 1;
    const x = range(rng, margin, WORLD_W - margin);
    const y = range(rng, margin, WORLD_H - margin);
    if (avoidPond && inPond(x, y)) continue;
    if (placed && placed.some((p) => dist2(x, y, p.x, p.y) < minGap * minGap)) continue;
    out.push({ x, y });
    if (placed) placed.push({ x, y });
  }
  return out;
}

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const spawn = { x: 420, y: 900 };
  const placed = [{ x: spawn.x, y: spawn.y }];
  const trees = scatter(rng, 96, 90, true, 70, placed).map((p) => ({
    ...p, hp: TREE_HITS, kind: pick(rng, ['pine', 'pine', 'oak']), sway: rng() * 6.28,
  }));
  const rocks = scatter(rng, 46, 90, true, 90, placed).map((p) => ({
    ...p, hp: ROCK_HITS, kind: pick(rng, ['granite', 'granite', 'moss']),
  }));
  const bushes = scatter(rng, 38, 90, true, 80, placed).map((p) => ({
    ...p, berries: BUSH_BERRIES, regrowT: 0,
  }));
  const decor = [];
  for (const p of scatter(rng, 150, 60, false, 0, null)) decor.push({ ...p, kind: 'grass', s: range(rng, 0.7, 1.3) });
  for (const p of scatter(rng, 48, 60, false, 0, null)) decor.push({ ...p, kind: 'flower', c: pick(rng, ['#e8a0b4', '#f2d06b', '#c9a7f5', '#f5f0e6']) });
  for (const p of scatter(rng, 9, 120, true, 0, null)) decor.push({ ...p, kind: 'stump' });
  return {
    seed, rng,
    time: 0, day: 1, phase: 'title',
    player: { x: spawn.x, y: spawn.y, dir: 0, hp: 100, hunger: 100, swingT: 0, swingAngle: 0, moving: false, hurtT: 0 },
    inv: { wood: 0, stone: 0, berry: 0, meat: 0 },
    trees, rocks, bushes, decor,
    wolves: [], fires: [], walls: [], drops: [], particles: [], floaters: [],
    stats: { gathered: 0, built: 0, slain: 0, eaten: 0 },
    log: [],
    nightSpawnedDay: 0,
    over: null, // { days, slain, gathered } once the player dies
  };
}

export function dayFraction(state) {
  return (state.time % DAY_SECONDS) / DAY_SECONDS;
}

// 1 = full daylight, ~0.12 = deep night. Dawn and dusk blend.
export function lightLevel(state) {
  const f = dayFraction(state);
  if (f < 0.03) return 0.12 + (f / 0.03) * 0.88;
  if (f < 0.45) return 1;
  if (f < 0.56) return 1 - ((f - 0.45) / 0.11) * 0.88;
  if (f < 0.94) return 0.12;
  return 0.12 + ((f - 0.94) / 0.06) * 0.88;
}

export function isNight(state) {
  return lightLevel(state) < 0.5;
}

export function pushLog(state, text) {
  state.log.push({ text, t: state.time });
  if (state.log.length > 4) state.log.shift();
}

export function addFloater(state, x, y, text, color) {
  state.floaters.push({ x, y, text, color: color ?? '#fff', life: 1.1 });
}

export function addParticles(state, x, y, n, color, speed) {
  for (let i = 0; i < n; i += 1) {
    const a = state.rng() * 6.283;
    const v = range(state.rng, speed * 0.4, speed);
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30,
      life: range(state.rng, 0.4, 0.9), maxLife: 0.9, color, size: range(state.rng, 2, 4.5),
    });
  }
}

// ---- player actions ----

function inArc(state, tx, ty) {
  const p = state.player;
  const d = Math.sqrt(dist2(p.x, p.y, tx, ty));
  if (d > AXE_RANGE + 24) return false;
  const want = angleTo(p.x, p.y, tx, ty);
  let diff = want - p.dir;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff) < AXE_ARC;
}

function nearestInArc(state, list, maxDist) {
  let best = null;
  let bestD = maxDist * maxDist;
  for (const e of list) {
    const d = dist2(state.player.x, state.player.y, e.x, e.y);
    if (d < bestD && inArc(state, e.x, e.y)) { best = e; bestD = d; }
  }
  return best;
}

export function swingAxe(state) {
  const p = state.player;
  if (p.swingT > 0 || state.phase !== 'play') return false;
  p.swingT = AXE_COOLDOWN;
  p.swingAngle = p.dir;
  // Wolves first: a threat in range takes the hit.
  const wolf = nearestInArc(state, state.wolves, AXE_RANGE + 20);
  if (wolf) {
    wolf.hp -= AXE_DAMAGE;
    wolf.flashT = 0.18;
    const a = angleTo(p.x, p.y, wolf.x, wolf.y);
    wolf.x += Math.cos(a) * 26;
    wolf.y += Math.sin(a) * 26;
    addFloater(state, wolf.x, wolf.y - 20, `-${AXE_DAMAGE}`, '#ffd34d');
    addParticles(state, wolf.x, wolf.y, 8, '#ffd34d', 120);
    if (wolf.hp <= 0) {
      state.wolves = state.wolves.filter((w) => w !== wolf);
      state.stats.slain += 1;
      state.drops.push({ x: wolf.x, y: wolf.y, kind: 'meat', amount: WOLF_MEAT, t: 0 });
      addFloater(state, wolf.x, wolf.y - 34, 'wolf down! +2 meat', '#ff9d5c');
      pushLog(state, 'Wolf down — meat dropped.');
    }
    return true;
  }
  const tree = nearestInArc(state, state.trees, AXE_RANGE + 20);
  if (tree) {
    tree.hp -= 1;
    addParticles(state, tree.x, tree.y - 10, 7, '#7ec850', 90);
    if (tree.hp <= 0) {
      state.trees = state.trees.filter((t) => t !== tree);
      state.inv.wood += TREE_WOOD;
      state.stats.gathered += TREE_WOOD;
      addFloater(state, tree.x, tree.y - 30, `+${TREE_WOOD} wood`, '#b8e986');
      pushLog(state, `Chopped a ${tree.kind} — +${TREE_WOOD} wood.`);
    }
    return true;
  }
  const rock = nearestInArc(state, state.rocks, AXE_RANGE + 20);
  if (rock) {
    rock.hp -= 1;
    addParticles(state, rock.x, rock.y - 6, 6, '#b9bec7', 90);
    if (rock.hp <= 0) {
      state.rocks = state.rocks.filter((r) => r !== rock);
      state.inv.stone += ROCK_STONE;
      state.stats.gathered += ROCK_STONE;
      addFloater(state, rock.x, rock.y - 24, `+${ROCK_STONE} stone`, '#cfd6de');
    }
    return true;
  }
  const bush = nearestInArc(state, state.bushes.filter((b) => b.berries > 0), AXE_RANGE + 20);
  if (bush) {
    state.inv.berry += bush.berries;
    state.stats.gathered += bush.berries;
    addFloater(state, bush.x, bush.y - 24, `+${bush.berries} berries`, '#ff8fb0');
    addParticles(state, bush.x, bush.y - 8, 6, '#ff8fb0', 70);
    bush.berries = 0;
    bush.regrowT = BUSH_REGROW;
    return true;
  }
  return true; // swung at air: still a swing, still costs the cooldown
}

export function eatFood(state, kind) {
  const p = state.player;
  if (state.phase !== 'play' || p.hp <= 0) return false;
  if (kind === 'berry' && state.inv.berry > 0 && p.hunger < 100) {
    state.inv.berry -= 1;
    p.hunger = Math.min(100, p.hunger + BERRY_FOOD);
    state.stats.eaten += 1;
    addFloater(state, p.x, p.y - 30, '+berries', '#ff8fb0');
    return true;
  }
  if (kind === 'meat' && state.inv.meat > 0 && p.hunger < 100) {
    state.inv.meat -= 1;
    p.hunger = Math.min(100, p.hunger + MEAT_FOOD);
    state.stats.eaten += 1;
    addFloater(state, p.x, p.y - 30, '+meat', '#ff9d5c');
    return true;
  }
  return false;
}

export function buildFire(state, x, y) {
  const p = state.player;
  if (state.phase !== 'play') return 'not-playing';
  if (state.inv.wood < FIRE_WOOD || state.inv.stone < FIRE_STONE) return 'need-more';
  if (Math.sqrt(dist2(p.x, p.y, x, y)) > 170) return 'too-far';
  if (inPond(x, y)) return 'water';
  if (state.fires.some((f) => dist2(f.x, f.y, x, y) < 90 * 90)) return 'too-close';
  state.inv.wood -= FIRE_WOOD;
  state.inv.stone -= FIRE_STONE;
  state.fires.push({ x, y });
  state.stats.built += 1;
  addParticles(state, x, y - 8, 14, '#ffb347', 60);
  addFloater(state, x, y - 30, 'campfire built!', '#ffb347');
  pushLog(state, 'Campfire built — its light keeps wolves away.');
  return 'ok';
}

export function buildWall(state, x, y) {
  const p = state.player;
  if (state.phase !== 'play') return 'not-playing';
  if (state.inv.wood < WALL_WOOD) return 'need-more';
  if (Math.sqrt(dist2(p.x, p.y, x, y)) > 170) return 'too-far';
  if (inPond(x, y)) return 'water';
  if (state.walls.some((w) => dist2(w.x, w.y, x, y) < (WALL_RADIUS * 2) ** 2)) return 'too-close';
  state.inv.wood -= WALL_WOOD;
  state.walls.push({ x, y });
  state.stats.built += 1;
  addFloater(state, x, y - 26, 'wall raised', '#d8b58a');
  pushLog(state, 'Wooden wall raised — wolves cannot pass it.');
  return 'ok';
}

// ---- main update ----

function pushOut(state, x, y, r, obstacles) {
  for (const o of obstacles) {
    const rr = r + (o.r ?? 24);
    const d2 = dist2(x, y, o.x, o.y);
    if (d2 < rr * rr && d2 > 0.01) {
      const d = Math.sqrt(d2);
      const push = (rr - d) / d;
      x += (x - o.x) * push;
      y += (y - o.y) * push;
    }
  }
  return [x, y];
}

function spawnNightWolves(state) {
  const n = Math.min(WOLF_SPAWN_BASE + (state.day - 1), WOLF_SPAWN_MAX);
  const p = state.player;
  for (let i = 0; i < n; i += 1) {
    const edge = Math.floor(state.rng() * 4);
    let x = 0;
    let y = 0;
    if (edge === 0) { x = range(state.rng, 100, WORLD_W - 100); y = 80; }
    if (edge === 1) { x = range(state.rng, 100, WORLD_W - 100); y = WORLD_H - 80; }
    if (edge === 2) { x = 80; y = range(state.rng, 100, WORLD_H - 100); }
    if (edge === 3) { x = WORLD_W - 80; y = range(state.rng, 100, WORLD_H - 100); }
    if (dist2(x, y, p.x, p.y) < 500 * 500) { x = WORLD_W - x; y = WORLD_H - y; }
    state.wolves.push({ x, y, hp: WOLF_HP, attackT: 0, flashT: 0, growlT: range(state.rng, 0, 2) });
  }
  pushLog(state, `Night ${state.day} — ${n} wolves prowl the dark.`);
}

export function stepWorld(state, input, dt) {
  const p = state.player;
  if (input.restart && state.phase !== 'play') {
    const fresh = createWorld(state.seed);
    Object.assign(state, fresh, { phase: 'play' });
    return;
  }
  if (state.phase === 'dead') return;
  if (input.pause && state.phase === 'play') { state.phase = 'paused'; return; }
  if (input.pause && state.phase === 'paused') { state.phase = 'play'; return; }
  if (state.phase === 'title' && (input.attack || input.start)) { state.phase = 'play'; return; }
  if (state.phase !== 'play') return;

  // --- time of day ---
  // Day is derived from time, never incremented on a wrap: a backward
  // clock step (rAF timestamps can jitter a few ms) must not fake a dawn.
  state.time += dt;
  const f = dayFraction(state);
  const newDay = 1 + Math.floor(state.time / DAY_SECONDS);
  if (newDay !== state.day && newDay > state.day) {
    state.day = newDay;
    state.nightSpawnedDay = 0;
    pushLog(state, `Day ${state.day} — dawn breaks.`);
  } else if (newDay < state.day) {
    state.day = newDay;
  }
  if (f >= 0.56 && f < 0.94 && state.nightSpawnedDay !== state.day) {
    state.nightSpawnedDay = state.day;
    spawnNightWolves(state);
  }
  if (f >= 0.95 && state.wolves.length > 0) {
    state.wolves = [];
    pushLog(state, 'The wolves melt away at dawn.');
  }

  // --- movement ---
  const mx = input.mx ?? 0;
  const my = input.my ?? 0;
  const len = Math.hypot(mx, my);
  p.moving = len > 0.1;
  if (p.moving) {
    const nx = p.x + (mx / Math.max(1, len)) * PLAYER_SPEED * dt;
    const ny = p.y + (my / Math.max(1, len)) * PLAYER_SPEED * dt;
    const solids = [
      ...state.trees.map((t) => ({ x: t.x, y: t.y, r: 22 })),
      ...state.rocks.map((r) => ({ x: r.x, y: r.y, r: 24 })),
    ];
    const [cx, cy] = pushOut(state, clamp(nx, 40, WORLD_W - 40), clamp(ny, 40, WORLD_H - 40), PLAYER_RADIUS, solids);
    p.x = cx; p.y = cy;
  }
  if (input.aimX !== undefined && input.aimY !== undefined) {
    p.dir = angleTo(p.x, p.y, input.aimX, input.aimY);
  }
  if (p.swingT > 0) p.swingT -= dt;
  if (p.hurtT > 0) p.hurtT -= dt;
  if (input.attack) swingAxe(state);
  if (input.eatBerry) eatFood(state, 'berry');
  if (input.eatMeat) eatFood(state, 'meat');
  if (input.buildFire) buildFire(state, input.aimX ?? p.x + 60, input.aimY ?? p.y);
  if (input.buildWall) buildWall(state, input.aimX ?? p.x + 60, input.aimY ?? p.y);

  // --- hunger / fire warmth ---
  p.hunger = Math.max(0, p.hunger - HUNGER_DRAIN * dt);
  if (p.hunger <= 0) p.hp -= STARVE_DAMAGE * dt;
  const nearFire = state.fires.some((fl) => dist2(p.x, p.y, fl.x, fl.y) < (FIRE_LIGHT * 0.55) ** 2);
  if (nearFire && p.hp > 0) p.hp = Math.min(100, p.hp + FIRE_HEAL * dt);

  // --- bushes regrow ---
  for (const b of state.bushes) {
    if (b.berries === 0) {
      b.regrowT -= dt;
      if (b.regrowT <= 0) b.berries = BUSH_BERRIES;
    }
  }

  // --- drops ---
  for (const d of state.drops) {
    d.t += dt;
    if (dist2(p.x, p.y, d.x, d.y) < 30 * 30) {
      state.inv[d.kind] = (state.inv[d.kind] ?? 0) + d.amount;
      addFloater(state, d.x, d.y - 20, `+${d.amount} ${d.kind}`, '#ff9d5c');
      d.gone = true;
    }
  }
  state.drops = state.drops.filter((d) => !d.gone && d.t < 30);

  // --- wolves ---
  for (const w of state.wolves) {
    if (w.flashT > 0) w.flashT -= dt;
    if (w.attackT > 0) w.attackT -= dt;
    if (w.growlT > 0) w.growlT -= dt;
    const dPlayer = Math.sqrt(dist2(w.x, w.y, p.x, p.y));
    // A campfire wards them off: they circle outside its glow.
    const ward = state.fires.find((fl) => dist2(w.x, w.y, fl.x, fl.y) < FIRE_WARD * FIRE_WARD);
    let tx = p.x;
    let ty = p.y;
    if (ward && dPlayer < FIRE_WARD * 1.6) {
      const a = angleTo(ward.x, ward.y, w.x, w.y);
      tx = ward.x + Math.cos(a) * (FIRE_WARD + 60);
      ty = ward.y + Math.sin(a) * (FIRE_WARD + 60);
    }
    const a = angleTo(w.x, w.y, tx, ty);
    const step = WOLF_SPEED * dt * (ward ? 0.8 : 1);
    let nx = w.x + Math.cos(a) * step;
    let ny = w.y + Math.sin(a) * step;
    const wallBlocks = state.walls.map((wl) => ({ x: wl.x, y: wl.y, r: WALL_RADIUS }));
    [nx, ny] = pushOut(state, nx, ny, 14, wallBlocks);
    w.x = clamp(nx, 30, WORLD_W - 30);
    w.y = clamp(ny, 30, WORLD_H - 30);
    if (dPlayer < 36 && w.attackT <= 0 && !ward) {
      w.attackT = WOLF_ATTACK_COOLDOWN;
      p.hp -= WOLF_DAMAGE;
      p.hurtT = 0.5;
      const ka = angleTo(w.x, w.y, p.x, p.y);
      p.x = clamp(p.x + Math.cos(ka) * 22, 40, WORLD_W - 40);
      p.y = clamp(p.y + Math.sin(ka) * 22, 40, WORLD_H - 40);
      addFloater(state, p.x, p.y - 30, `-${WOLF_DAMAGE}`, '#ff5c5c');
      addParticles(state, p.x, p.y, 6, '#ff5c5c', 100);
    }
  }

  // --- particles / floaters ---
  for (const pt of state.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 60 * dt;
    pt.life -= dt;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);
  for (const fl of state.floaters) { fl.y -= 26 * dt; fl.life -= dt; }
  state.floaters = state.floaters.filter((fl) => fl.life > 0);

  // --- death ---
  if (p.hp <= 0) {
    p.hp = 0;
    state.phase = 'dead';
    state.over = { days: state.day, slain: state.stats.slain, gathered: state.stats.gathered };
    pushLog(state, `You survived ${state.day} day${state.day > 1 ? 's' : ''}.`);
  }
}
