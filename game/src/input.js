// Shard Salvage — keyboard and mouse.
// One object owns every control: arrows or A/D to steer, Space to dash, P to
// pause, R to restart, M to mute. The mouse steers too, and a click dashes
// (or starts / restarts, depending on the screen). Keys are edge-triggered
// where they act once, level-triggered where they steer.

function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set(); // keys hit since the last frame was consumed
  let mouseX = null;
  let mouseInside = false;
  let clicked = false;
  let dashQueued = false;

  function keyName(e) {
    return e.key.length === 1 ? e.key.toLowerCase() : e.key;
  }

  function onKeyDown(e) {
    const k = keyName(e);
    if ([' ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
      e.preventDefault();
    }
    if (!e.repeat) {
      pressed.add(k);
      if (k === ' ' || k === 'Spacebar') dashQueued = true;
    }
    keys.add(k);
  }

  function onKeyUp(e) {
    keys.delete(keyName(e));
  }

  function onMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    mouseX = ((e.clientX - rect.left) / rect.width) * CONFIG.FIELD_W;
    mouseInside = true;
  }

  function onMouseDown(e) {
    e.preventDefault();
    clicked = true;
    dashQueued = true;
    const rect = canvas.getBoundingClientRect();
    mouseX = ((e.clientX - rect.left) / rect.width) * CONFIG.FIELD_W;
    mouseInside = true;
  }

  function onMouseLeave() {
    mouseInside = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  canvas.addEventListener('mouseleave', onMouseLeave);

  return {
    // Steering: -1 left, +1 right, 0 still. Keyboard wins; the mouse takes
    // over only when no arrow key is held, so the two never fight.
    steer() {
      const left = keys.has('ArrowLeft') || keys.has('a');
      const right = keys.has('ArrowRight') || keys.has('d');
      if (left && !right) return -1;
      if (right && !left) return 1;
      return 0;
    },
    mouseTarget() {
      return mouseInside ? mouseX : null;
    },
    // One-shot actions, consumed by the game loop each frame.
    takePressed() {
      const out = new Set(pressed);
      pressed.clear();
      return out;
    },
    takeClick() {
      const out = clicked;
      clicked = false;
      return out;
    },
    takeDash() {
      const out = dashQueued;
      dashQueued = false;
      return out;
    },
    // Audio needs a user gesture before it may start; any key or click counts.
    anyGesture() {
      return pressed.size > 0 || clicked;
    },
  };
}
