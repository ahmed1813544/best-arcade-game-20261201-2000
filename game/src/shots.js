// Shard Salvage — deterministic screenshot states.
// ?shot=start | play | end (with &seed=N) freezes the game into one fixed,
// reproducible frame so the screenshots in screenshots/ are real renders of
// this code, taken the same way every time. The seeded RNG replaces the
// live one, the world is stepped a fixed number of frames, and the loop
// then renders exactly one frame and stops.

function applyShotMode(api, name, seed) {
  const seedNum = Number(seed) || 7;
  const rng = makeRng(mulberry32(seedNum));
  const w = api.world;
  const audio = { catchShard() {}, nearMiss() {}, mineHit() {}, dash() {}, waveClear() {}, waveStart() {}, gameOver() {}, start() {} };

  // Rebuild the scenery and the title drift from the seeded stream.
  w.stars = [];
  w.rocks = [];
  w.shards = [];
  w.mines = [];
  w.floaters = [];
  w.particles = [];
  api.reseed(rng);
  for (let i = 0; i < 6; i++) {
    api.spawnShard(undefined, rng.range(40, 80));
    w.shards[i].y = rng.range(40, 320);
  }

  const input = {
    steer() { return 0; },
    mouseTarget() { return null; },
    takeDash() { return false; },
  };
  const step = (n) => {
    for (let i = 0; i < n; i++) api.update(1 / 60, input, audio);
  };

  if (name === 'start') {
    w.screen = 'title';
    step(150); // let the title drift settle into a lively frame
  } else if (name === 'play') {
    api.startRun(audio);
    w.score = 1250;
    w.lives = 3;
    w.wave = 3;
    w.combo = 7;
    w.bestCombo = 9;
    w.caught = 34;
    w.waveTime = 9;
    // A hand-placed moment: shards to catch, mines to fear, tug mid-dash.
    w.tug.x = 430;
    w.tug.vx = 260;
    w.tug.dashT = 0.08;
    w.tug.dashCd = 0.4;
    const placed = [
      { kind: 'shard', x: 380, y: 300 },
      { kind: 'shard', x: 470, y: 220 },
      { kind: 'shard', x: 540, y: 350 },
      { kind: 'shard', x: 620, y: 150 },
      { kind: 'shard', x: 250, y: 120 },
      { kind: 'mine', x: 700, y: 260 },
      { kind: 'mine', x: 180, y: 330 },
      { kind: 'mine', x: 560, y: 90 },
    ];
    for (const p of placed) {
      if (p.kind === 'shard') {
        api.spawnShard(p.x, 120);
        const s = w.shards[w.shards.length - 1];
        s.y = p.y;
      } else {
        api.spawnMine(p.x, 100);
        const m = w.mines[w.mines.length - 1];
        m.y = p.y;
      }
    }
    api.addFloater(330, 250, '+20  x2', CONFIG.COLORS.shard, true);
    step(40); // a short burst of motion so particles and sway are visible
    w.screen = 'playing';
    w.banner = { text: 'WAVE 3', sub: 'clear bonus +150', t: 0.5, life: 1.6 };
  } else if (name === 'end') {
    api.startRun(audio);
    w.score = 3420;
    w.best = 3420;
    w.wave = 5;
    w.caught = 96;
    w.nearMisses = 11;
    w.bestCombo = 14;
    w.lives = 0;
    w.screen = 'over';
    w.banner = null; // the startRun banner must not show through the panel
    step(30);
  } else {
    return false;
  }
  return true;
}
