// Shard Salvage — bootstrap and main loop.
// Wires input, world, audio and renderer together, runs the frame loop at a
// capped delta, and handles the screen-level keys (start, pause, restart,
// mute). A ?shot= URL freezes one deterministic frame instead of looping,
// which is how the screenshots are taken.

(function boot() {
  const canvas = document.getElementById('game');
  const params = new URLSearchParams(window.location.search);

  const rng = makeRng(Math.random);
  const game = createWorld(rng);
  const world = game.world;
  const input = createInput(canvas);
  const audio = createAudio();
  const renderer = createRenderer(canvas);

  // A read-only handle for play-testing and debugging in the console.
  window.__shardSalvage = { world, game };

  // Screenshot mode: one fixed frame, no loop, no audio.
  const shotName = params.get('shot');
  if (shotName) {
    const ok = applyShotMode(game, shotName, params.get('seed'));
    renderer.render(world);
    document.title = ok ? `Shard Salvage — ${shotName}` : 'Shard Salvage';
    return;
  }

  let last = performance.now();
  let raf = 0;

  function frame(now) {
    raf = requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.05) dt = 0.05; // tab-switch hiccups must not teleport the tug
    handleScreenKeys();
    if (world.screen === 'paused') {
      renderer.render(world);
      input.takePressed();
      input.takeClick();
      input.takeDash();
      return;
    }
    game.update(dt, input, audio);
    renderer.render(world);
  }

  // Keys that act on the screen itself rather than on the tug.
  function handleScreenKeys() {
    const pressed = input.takePressed();
    const clicked = input.takeClick();
    if (pressed.has('m')) {
      world.muted = audio.toggleMute();
    }
    if (world.screen === 'title') {
      if (pressed.has(' ') || pressed.has('Enter') || clicked) {
        audio.unlock();
        game.startRun(audio);
      }
      return;
    }
    if (world.screen === 'playing') {
      if (pressed.has('p') || pressed.has('Escape')) {
        world.screen = 'paused';
      }
      return;
    }
    if (world.screen === 'paused') {
      if (pressed.has('p') || pressed.has('Escape') || clicked) {
        world.screen = 'playing';
      }
      return;
    }
    if (world.screen === 'over') {
      if (pressed.has('r') || pressed.has(' ') || pressed.has('Enter') || clicked) {
        audio.unlock();
        game.startRun(audio);
      }
    }
  }

  // First gesture unlocks audio (browsers demand one); the loop starts now.
  window.addEventListener('pointerdown', () => audio.unlock(), { once: true });
  window.addEventListener('keydown', () => audio.unlock(), { once: true });
  last = performance.now();
  raf = requestAnimationFrame(frame);
})();
