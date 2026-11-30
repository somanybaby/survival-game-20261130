// Emberwild entry: wires the world, input, renderer and sound together
// and runs the frame loop. Also stages ?shot= scenes for screenshots.
// Sound stays out of world.js (pure logic): this file watches the state
// change between frames and plays the matching effect.
import { createWorld, dayFraction, stepWorld } from './world.js';
import { createInput } from './input.js';
import { makeCamera, render, updateCamera } from './render.js';
import { createSound } from './sound.js';
import { applyShot, shotFromQuery } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const { shot, seed } = shotFromQuery();

const state = createWorld(seed);
const input = createInput(canvas);
const camera = makeCamera();
const sound = createSound();
window.__emberwild = { state, camera };

if (shot) applyShot(state, shot);

let last = performance.now();
let elapsed = 0;

function snapshot(s) {
  return {
    wood: s.inv.wood, stone: s.inv.stone, berry: s.inv.berry, meat: s.inv.meat,
    hp: Math.ceil(s.player.hp), hunger: Math.ceil(s.player.hunger),
    wolves: s.wolves.length, fires: s.fires.length, walls: s.walls.length,
    day: s.day, night: dayFraction(s) >= 0.56 && dayFraction(s) < 0.94,
    swing: s.player.swingT > 0, phase: s.phase,
  };
}

function watchSounds(before, after) {
  if (after.swing && !before.swing) sound.chop();
  const got = (after.wood - before.wood) + (after.stone - before.stone)
    + (after.berry - before.berry) + (after.meat - before.meat);
  if (got > 0) sound.pickup();
  if (after.hp < before.hp) sound.hurt();
  if (after.wolves < before.wolves) sound.wolfDown();
  if (after.fires > before.fires) { sound.build(); sound.startFire(); }
  if (after.walls > before.walls) sound.build();
  if (after.day > before.day) sound.dawn();
  if (after.night && !before.night) { sound.dusk(); sound.growl(); }
  if (after.phase === 'dead' && before.phase !== 'dead') sound.dusk();
}

window.addEventListener('keydown', (e) => {
  if (e.key === 'm' || e.key === 'M') sound.toggleMute();
});

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  elapsed += dt;
  const before = snapshot(state);
  const inp = input.poll(camera);
  stepWorld(state, inp, dt);
  input.consume();
  watchSounds(before, snapshot(state));
  updateCamera(camera, state, dt);
  render(ctx, state, camera, elapsed);
  requestAnimationFrame(frame);
}

canvas.addEventListener('mousedown', () => sound.unlock(), { once: true });
window.addEventListener('keydown', () => sound.unlock(), { once: true });
requestAnimationFrame(frame);
