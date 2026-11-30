// Emberwild input: keyboard and mouse, turned into one plain object per
// frame for stepWorld. Edge-triggered actions (swing, eat, build, pause)
// fire once per key press, not once per frame.
export function createInput(canvas) {
  const keys = new Set();
  const state = {
    mx: 0, my: 0,
    aimX: 0, aimY: 0, // world coordinates of the mouse
    attack: false, eatBerry: false, eatMeat: false,
    buildFire: false, buildWall: false,
    pause: false, restart: false, start: false,
    mouseDown: false,
  };
  let mouseX = 0;
  let mouseY = 0;

  function keyName(e) {
    return e.key.length === 1 ? e.key.toLowerCase() : e.key;
  }

  window.addEventListener('keydown', (e) => {
    const k = keyName(e);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    if (e.repeat) return;
    keys.add(k);
    if (k === ' ') state.attack = true;
    if (k === 'q') state.eatBerry = true;
    if (k === 'f') state.eatMeat = true;
    if (k === '1') state.buildFire = true;
    if (k === '2') state.buildWall = true;
    if (k === 'p' || k === 'Escape') state.pause = true;
    if (k === 'r') state.restart = true;
    if (k === 'Enter') state.start = true;
  });
  window.addEventListener('keyup', (e) => keys.delete(keyName(e)));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouseX = ((e.clientX - r.left) / r.width) * canvas.width;
    mouseY = ((e.clientY - r.top) / r.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    state.mouseDown = true;
    state.attack = true;
  });
  window.addEventListener('mouseup', () => { state.mouseDown = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    state,
    // Call once per frame with the camera to refresh the held/moved axes
    // and translate the mouse into world coordinates.
    poll(camera) {
      let mx = 0;
      let my = 0;
      if (keys.has('a') || keys.has('ArrowLeft')) mx -= 1;
      if (keys.has('d') || keys.has('ArrowRight')) mx += 1;
      if (keys.has('w') || keys.has('ArrowUp')) my -= 1;
      if (keys.has('s') || keys.has('ArrowDown')) my += 1;
      state.mx = mx;
      state.my = my;
      state.aimX = camera.x + mouseX;
      state.aimY = camera.y + mouseY;
      return state;
    },
    // Clear the one-shot flags after the frame consumed them.
    consume() {
      state.attack = false;
      state.eatBerry = false;
      state.eatMeat = false;
      state.buildFire = false;
      state.buildWall = false;
      state.pause = false;
      state.restart = false;
      state.start = false;
    },
  };
}
