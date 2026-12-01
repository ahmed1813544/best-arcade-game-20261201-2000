// Shard Salvage — the world: state, entities, spawning, scoring.
// The tug sits at the bottom of a neon asteroid field. Star-shards drift down
// and are worth points; mines drift down and cost a life. Waves escalate the
// spawn rate, the mine share and the fall speed, and every few waves the
// field throws a pattern — a shard shower or a mine wall with one gap.
// Catching shards in a row builds a combo multiplier; letting one hit the
// deck breaks it. A mine that slips past the tug by a hair pays a near-miss
// bonus instead of costing anything.

function createWorld(rng) {
  const C = CONFIG.COLORS;

  const world = {
    screen: 'title', // title | playing | paused | over
    score: 0,
    best: 0,
    lives: CONFIG.START_LIVES,
    wave: 1,
    waveTime: 0,
    combo: 0,
    bestCombo: 0,
    caught: 0,
    missed: 0,
    nearMisses: 0,
    time: 0,
    shake: 0,
    banner: null, // { text, sub, t }
    shards: [],
    mines: [],
    floaters: [],
    particles: [],
    rocks: [],
    stars: [],
    tug: null,
    spawnTimer: 0,
    patternTimer: 0,
    muted: false,
  };

  // ---- scenery (pure backdrop, no gameplay) ----

  function seedScenery() {
    world.stars = [];
    for (let i = 0; i < 130; i++) {
      world.stars.push({
        x: rng.range(0, CONFIG.FIELD_W),
        y: rng.range(0, CONFIG.FIELD_H),
        r: rng.range(0.5, 1.9),
        tw: rng.range(0, Math.PI * 2),
        speed: rng.range(0.4, 1.6),
      });
    }
    world.rocks = [];
    for (let i = 0; i < 9; i++) {
      const edge = rng.pick(['left', 'right', 'top']);
      const rock = {
        r: rng.range(26, 74),
        rot: rng.range(0, Math.PI * 2),
        spin: rng.range(-0.25, 0.25),
        drift: rng.range(6, 18) * rng.sign(),
        verts: [],
      };
      for (let v = 0; v < 8; v++) {
        rock.verts.push(rng.range(0.72, 1.18));
      }
      if (edge === 'left') {
        rock.x = rng.range(-30, 90);
        rock.y = rng.range(30, 300);
      } else if (edge === 'right') {
        rock.x = rng.range(CONFIG.FIELD_W - 90, CONFIG.FIELD_W + 30);
        rock.y = rng.range(30, 300);
      } else {
        rock.x = rng.range(60, CONFIG.FIELD_W - 60);
        rock.y = rng.range(-40, 60);
      }
      world.rocks.push(rock);
    }
  }

  // ---- tug ----

  function freshTug() {
    return {
      x: CONFIG.FIELD_W / 2,
      y: CONFIG.TUG_Y,
      vx: 0,
      dir: 1, // which way the nose points
      dashT: 0,
      dashCd: 0,
      invuln: 0,
      flame: 0,
    };
  }

  // ---- spawning ----

  function spawnShard(x, speed, value) {
    world.shards.push({
      x: x !== undefined ? x : rng.range(24, CONFIG.FIELD_W - 24),
      y: -18,
      vy: speed || rng.range(CONFIG.SHARD_FALL_MIN, CONFIG.SHARD_FALL_MAX),
      sway: rng.range(14, 42),
      phase: rng.range(0, Math.PI * 2),
      spin: rng.range(-2.4, 2.4),
      rot: rng.range(0, Math.PI * 2),
      size: rng.range(11, 15),
      value: value || 1,
      born: world.time,
    });
  }

  function spawnMine(x, speed) {
    world.mines.push({
      x: x !== undefined ? x : rng.range(30, CONFIG.FIELD_W - 30),
      y: -22,
      vy: speed || rng.range(CONFIG.MINE_FALL_MIN, CONFIG.MINE_FALL_MAX),
      sway: rng.range(8, 26),
      phase: rng.range(0, Math.PI * 2),
      spin: rng.range(-1.6, 1.6),
      rot: rng.range(0, Math.PI * 2),
      r: rng.range(15, 19),
      nearMissed: false,
      born: world.time,
    });
  }

  // A burst of shards across the field, all at once — a wave-3+ pattern.
  function shardShower() {
    const n = 7 + Math.min(6, world.wave);
    for (let i = 0; i < n; i++) {
      spawnShard(
        40 + (i / (n - 1)) * (CONFIG.FIELD_W - 80) + rng.range(-18, 18),
        rng.range(120, 190),
      );
    }
    showBanner('SHARD SHOWER', 'catch them all');
  }

  // A row of mines with exactly one safe gap — a wave-4+ pattern.
  function mineWall() {
    const gapX = rng.range(120, CONFIG.FIELD_W - 120);
    const gapW = 150;
    for (let x = 40; x < CONFIG.FIELD_W - 20; x += 62) {
      if (Math.abs(x - gapX) < gapW / 2) continue;
      spawnMine(x + rng.range(-8, 8), rng.range(85, 120));
    }
    showBanner('MINE WALL', 'mind the gap');
  }

  // ---- feedback helpers ----

  function showBanner(text, sub) {
    world.banner = { text, sub: sub || '', t: 0, life: 1.6 };
  }

  function addFloater(x, y, text, color, big) {
    world.floaters.push({ x, y, text, color, big: !!big, t: 0 });
  }

  function burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = rng.range(0, Math.PI * 2);
      const s = rng.range(speed * 0.3, speed);
      world.particles.push({
        x, y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 30,
        r: rng.range(1.5, 4),
        color,
        t: 0,
        life: rng.range(0.4, 0.9),
      });
    }
  }

  function comboMultiplier() {
    return Math.min(
      CONFIG.COMBO_MAX_MULT,
      1 + Math.floor(world.combo / CONFIG.COMBO_STEP),
    );
  }

  // ---- scoring events ----

  function catchShard(shard, audio) {
    world.caught++;
    world.combo++;
    world.bestCombo = Math.max(world.bestCombo, world.combo);
    const mult = comboMultiplier();
    const pts = CONFIG.SHARD_POINTS * shard.value * mult;
    world.score += pts;
    addFloater(
      shard.x, shard.y,
      mult > 1 ? `+${pts}  x${mult}` : `+${pts}`,
      C.shard,
      mult > 1,
    );
    burst(shard.x, shard.y, C.shard, 10, 170);
    if (audio) audio.catchShard(world.combo);
  }

  function missShard(shard) {
    world.missed++;
    if (world.combo >= CONFIG.COMBO_STEP) {
      addFloater(shard.x, CONFIG.GROUND_Y - 14, 'COMBO LOST', C.danger, false);
    }
    world.combo = 0;
    burst(shard.x, CONFIG.GROUND_Y, C.hudDim, 5, 90);
  }

  function hitMine(mine, audio) {
    world.lives--;
    world.combo = 0;
    world.shake = CONFIG.SHAKE_TIME;
    world.tug.invuln = CONFIG.INVULN_TIME;
    burst(mine.x, mine.y, C.mine, 26, 300);
    burst(mine.x, mine.y, C.flameB, 14, 220);
    addFloater(mine.x, mine.y - 10, 'HULL HIT!', C.danger, true);
    if (audio) audio.mineHit();
    if (world.lives <= 0) {
      endRun(audio);
    }
  }

  function nearMiss(mine, audio) {
    mine.nearMissed = true;
    world.nearMisses++;
    world.score += CONFIG.NEAR_MISS_POINTS;
    addFloater(
      mine.x, mine.y - 16,
      `NEAR MISS +${CONFIG.NEAR_MISS_POINTS}`,
      C.gold,
      true,
    );
    burst(mine.x, mine.y, C.gold, 8, 140);
    if (audio) audio.nearMiss();
  }

  function endRun(audio) {
    world.screen = 'over';
    if (world.score > world.best) {
      world.best = world.score;
      try {
        localStorage.setItem('shard-salvage-best', String(world.best));
      } catch (e) { /* private mode: best score just lives for the session */ }
    }
    if (audio) audio.gameOver();
  }

  // ---- flow ----

  function startRun(audio) {
    world.screen = 'playing';
    world.score = 0;
    world.lives = CONFIG.START_LIVES;
    world.wave = 1;
    world.waveTime = 0;
    world.combo = 0;
    world.bestCombo = 0;
    world.caught = 0;
    world.missed = 0;
    world.nearMisses = 0;
    world.shards = [];
    world.mines = [];
    world.floaters = [];
    world.particles = [];
    world.tug = freshTug();
    world.spawnTimer = 0.6;
    world.patternTimer = 9;
    world.shake = 0;
    showBanner('WAVE 1', 'catch the shards — dodge the mines');
    if (audio) {
      audio.start();
      audio.waveStart();
    }
  }

  function nextWave(audio) {
    world.wave++;
    world.waveTime = 0;
    const bonus = CONFIG.WAVE_CLEAR_BONUS * world.wave;
    world.score += bonus;
    world.patternTimer = 8 + rng.range(0, 4);
    showBanner(`WAVE ${world.wave}`, `clear bonus +${bonus}`);
    if (audio) audio.waveClear(world.wave);
  }

  // ---- per-frame update ----

  function update(dt, input, audio) {
    world.time += dt;
    if (world.banner) {
      world.banner.t += dt;
      if (world.banner.t > world.banner.life) world.banner = null;
    }
    // Scenery always drifts, even on the title screen.
    for (const s of world.stars) {
      s.y += s.speed * dt * 6;
      if (s.y > CONFIG.FIELD_H + 2) {
        s.y = -2;
        s.x = rng.range(0, CONFIG.FIELD_W);
      }
    }
    for (const r of world.rocks) {
      r.x += r.drift * dt;
      r.rot += r.spin * dt;
      if (r.x < -110) r.x = CONFIG.FIELD_W + 100;
      if (r.x > CONFIG.FIELD_W + 110) r.x = -100;
    }
    updateParticles(dt);
    updateFloaters(dt);
    if (world.screen !== 'playing') return;

    const tug = world.tug;
    const tuning = waveTuning(world.wave);

    // Wave clock: a wave ends, the next one begins.
    world.waveTime += dt;
    if (world.waveTime >= CONFIG.WAVE_SECONDS) nextWave(audio);

    // Spawning.
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      world.spawnTimer = tuning.spawnGap * rng.range(0.85, 1.2);
      if (rng.chance(tuning.mineShare)) {
        spawnMine(undefined, rng.range(CONFIG.MINE_FALL_MIN, CONFIG.MINE_FALL_MAX) + tuning.fallBoost);
      } else {
        spawnShard(undefined, rng.range(CONFIG.SHARD_FALL_MIN, CONFIG.SHARD_FALL_MAX) + tuning.fallBoost);
      }
    }
    // Patterns on later waves.
    world.patternTimer -= dt;
    if (world.patternTimer <= 0) {
      if (tuning.wallEvery && rng.chance(0.45)) mineWall();
      else if (tuning.showerEvery) shardShower();
      world.patternTimer = 9 + rng.range(0, 5);
    }

    // Steering: keyboard arrows, or ease toward the mouse.
    const steer = input.steer();
    if (steer !== 0) {
      tug.vx += steer * CONFIG.TUG_ACCEL * dt;
      tug.dir = steer;
    } else {
      const target = input.mouseTarget();
      if (target !== null) {
        const dx = target - tug.x;
        tug.vx += Math.max(-CONFIG.TUG_ACCEL, Math.min(CONFIG.TUG_ACCEL, dx * 14)) * dt;
        if (Math.abs(dx) > 4) tug.dir = dx > 0 ? 1 : -1;
      } else {
        const drag = CONFIG.TUG_FRICTION * dt;
        if (Math.abs(tug.vx) <= drag) tug.vx = 0;
        else tug.vx -= Math.sign(tug.vx) * drag;
      }
    }
    tug.vx = Math.max(-CONFIG.TUG_SPEED, Math.min(CONFIG.TUG_SPEED, tug.vx));

    // Dash: a burst of speed, a short cooldown, and a magnet pull on shards.
    if (input.takeDash() && tug.dashCd <= 0 && tug.dashT <= 0) {
      tug.dashT = CONFIG.DASH_TIME;
      tug.dashCd = CONFIG.DASH_COOLDOWN;
      tug.vx = tug.dir * CONFIG.DASH_SPEED;
      if (audio) audio.dash();
      burst(tug.x - tug.dir * 30, tug.y + 8, C.flameA, 8, 160);
    }
    if (tug.dashT > 0) {
      tug.dashT -= dt;
      tug.vx = tug.dir * CONFIG.DASH_SPEED;
      for (const s of world.shards) {
        const dx = tug.x - s.x;
        const dy = tug.y - s.y;
        const d = Math.hypot(dx, dy);
        if (d < CONFIG.DASH_PULL && d > 1) {
          s.x += (dx / d) * 190 * dt;
          s.y += (dy / d) * 190 * dt;
        }
      }
    }
    if (tug.dashCd > 0) tug.dashCd -= dt;
    if (tug.invuln > 0) tug.invuln -= dt;
    tug.x += tug.vx * dt;
    tug.x = Math.max(CONFIG.TUG_HALF_W, Math.min(CONFIG.FIELD_W - CONFIG.TUG_HALF_W, tug.x));
    tug.flame = Math.min(1, Math.abs(tug.vx) / CONFIG.TUG_SPEED);

    // Shards fall, sway and spin.
    for (let i = world.shards.length - 1; i >= 0; i--) {
      const s = world.shards[i];
      s.y += s.vy * dt;
      s.x += Math.sin(world.time * 2 + s.phase) * s.sway * dt;
      s.rot += s.spin * dt;
      const dx = s.x - tug.x;
      const dy = s.y - tug.y;
      if (Math.abs(dx) < CONFIG.TUG_HALF_W + 12 && Math.abs(dy) < CONFIG.TUG_HALF_H + 14) {
        catchShard(s, audio);
        world.shards.splice(i, 1);
      } else if (s.y > CONFIG.GROUND_Y) {
        missShard(s);
        world.shards.splice(i, 1);
      }
    }

    // Mines fall; a touch costs a life, a hair's breadth pays a bonus.
    for (let i = world.mines.length - 1; i >= 0; i--) {
      const m = world.mines[i];
      m.y += m.vy * dt;
      m.x += Math.sin(world.time * 1.6 + m.phase) * m.sway * dt;
      m.rot += m.spin * dt;
      const dx = Math.abs(m.x - tug.x);
      const dy = Math.abs(m.y - tug.y);
      const hitR = m.r * 0.82 + 12;
      if (dx < CONFIG.TUG_HALF_W + hitR * 0.6 && dy < CONFIG.TUG_HALF_H + hitR * 0.55) {
        if (tug.invuln <= 0) {
          hitMine(m, audio);
          world.mines.splice(i, 1);
          if (world.screen !== 'playing') return;
        } else {
          world.mines.splice(i, 1);
          burst(m.x, m.y, C.mine, 8, 150);
        }
      } else if (!m.nearMissed && m.y > tug.y - 6 && m.y < tug.y + 70
        && dx < CONFIG.TUG_HALF_W + CONFIG.NEAR_MISS_RANGE
        && dx > CONFIG.TUG_HALF_W + 6) {
        nearMiss(m, audio);
      } else if (m.y > CONFIG.GROUND_Y + 30) {
        world.mines.splice(i, 1);
      }
    }

    if (world.shake > 0) world.shake -= dt;
  }

  function updateParticles(dt) {
    for (let i = world.particles.length - 1; i >= 0; i--) {
      const p = world.particles[i];
      p.t += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 160 * dt;
      if (p.t >= p.life) world.particles.splice(i, 1);
    }
  }

  function updateFloaters(dt) {
    for (let i = world.floaters.length - 1; i >= 0; i--) {
      const f = world.floaters[i];
      f.t += dt;
      f.y -= CONFIG.FLOATER_RISE * dt;
      if (f.t >= CONFIG.FLOATER_LIFE) world.floaters.splice(i, 1);
    }
  }

  // ---- setup ----

  seedScenery();
  world.tug = freshTug();
  try {
    world.best = Number(localStorage.getItem('shard-salvage-best') || 0) || 0;
  } catch (e) { world.best = 0; }
  // A few shards drift on the title screen so it is alive before play.
  for (let i = 0; i < 6; i++) {
    spawnShard(undefined, rng.range(40, 80));
    world.shards[i].y = rng.range(40, 320);
  }

  return {
    world,
    startRun,
    nextWave,
    update,
    comboMultiplier,
    seedScenery,
    spawnShard,
    spawnMine,
    showBanner,
    addFloater,
    // Swap the random stream (screenshot mode) and rebuild the scenery
    // from it, so a still is reproducible.
    reseed(newRng) {
      rng = newRng;
      seedScenery();
    },
  };
}
