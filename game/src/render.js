// Shard Salvage — rendering: every pixel is drawn here, on one canvas.
// Deep-space gradient, drifting asteroids and twinkling stars behind the
// play; neon shards, spiked mines and the little salvage tug in front; the
// HUD (score, lives, wave) on top; title and game-over screens as full
// painted panels. No images anywhere — shapes, gradients and glow only.

function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const W = CONFIG.FIELD_W;
  const H = CONFIG.FIELD_H;
  const C = CONFIG.COLORS;

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // ---- backdrop ----

  function drawBackground(world) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, C.spaceTop);
    g.addColorStop(1, C.spaceBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Two soft nebulas, fixed in place.
    nebula(170, 120, 260, C.nebulaA, 0.55);
    nebula(790, 380, 300, C.nebulaB, 0.5);
    nebula(760, 70, 170, C.nebulaA, 0.35);

    // Stars, twinkling with time.
    for (const s of world.stars) {
      const a = 0.45 + 0.55 * Math.abs(Math.sin(world.time * 1.4 + s.tw));
      ctx.globalAlpha = a;
      ctx.fillStyle = C.star;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Drifting asteroids, dark rock with a lit rim.
    for (const r of world.rocks) {
      ctx.save();
      ctx.translate(r.x, r.y);
      ctx.rotate(r.rot);
      ctx.beginPath();
      for (let i = 0; i < r.verts.length; i++) {
        const a = (i / r.verts.length) * Math.PI * 2;
        const rad = r.r * r.verts[i];
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = C.rockDark;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = C.rockEdge;
      ctx.globalAlpha = 0.8;
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = C.rock;
      ctx.beginPath();
      ctx.arc(-r.r * 0.25, -r.r * 0.2, r.r * 0.22, 0, Math.PI * 2);
      ctx.arc(r.r * 0.3, r.r * 0.28, r.r * 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // The deck the tug flies over: a lit salvage platform.
    const deck = ctx.createLinearGradient(0, CONFIG.GROUND_Y - 26, 0, H);
    deck.addColorStop(0, '#241a4d');
    deck.addColorStop(1, '#120b2e');
    ctx.fillStyle = deck;
    ctx.fillRect(0, CONFIG.GROUND_Y - 26, W, H - CONFIG.GROUND_Y + 26);
    ctx.fillStyle = C.tugTrim;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(0, CONFIG.GROUND_Y - 26, W, 2);
    ctx.globalAlpha = 1;
    // Hazard chevrons along the deck edge.
    ctx.fillStyle = C.gold;
    for (let x = 12; x < W; x += 56) {
      ctx.globalAlpha = 0.35 + 0.2 * Math.sin(world.time * 2 + x * 0.05);
      ctx.beginPath();
      ctx.moveTo(x, CONFIG.GROUND_Y - 8);
      ctx.lineTo(x + 12, CONFIG.GROUND_Y - 8);
      ctx.lineTo(x + 6, CONFIG.GROUND_Y - 18);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function nebula(x, y, r, color, alpha) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = 1;
  }

  // ---- entities ----

  function drawShard(s) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.rot);
    ctx.shadowColor = C.shard;
    ctx.shadowBlur = 14;
    ctx.fillStyle = C.shard;
    const sz = s.size;
    ctx.beginPath();
    ctx.moveTo(0, -sz);
    ctx.lineTo(sz * 0.62, 0);
    ctx.lineTo(0, sz);
    ctx.lineTo(-sz * 0.62, 0);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = C.shardCore;
    ctx.beginPath();
    ctx.moveTo(0, -sz * 0.5);
    ctx.lineTo(sz * 0.3, 0);
    ctx.lineTo(0, sz * 0.5);
    ctx.lineTo(-sz * 0.3, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawMine(m) {
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(m.rot);
    ctx.shadowColor = C.mine;
    ctx.shadowBlur = 12;
    // Spikes.
    ctx.strokeStyle = C.mine;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * m.r * 0.8, Math.sin(a) * m.r * 0.8);
      ctx.lineTo(Math.cos(a) * (m.r + 8), Math.sin(a) * (m.r + 8));
      ctx.stroke();
    }
    // Body.
    ctx.fillStyle = C.mine;
    ctx.beginPath();
    ctx.arc(0, 0, m.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = C.mineCore;
    ctx.beginPath();
    ctx.arc(-m.r * 0.25, -m.r * 0.28, m.r * 0.34, 0, Math.PI * 2);
    ctx.fill();
    // Blinking eye: the mine is armed.
    const blink = 0.5 + 0.5 * Math.sin(m.born * 6 + m.phase);
    ctx.fillStyle = blink > 0.6 ? '#fff' : '#7a0e22';
    ctx.beginPath();
    ctx.arc(m.r * 0.3, m.r * 0.2, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawTug(world) {
    const tug = world.tug;
    if (!tug) return;
    ctx.save();
    ctx.translate(tug.x, tug.y);
    // Blink while invulnerable after a hit.
    if (tug.invuln > 0 && Math.floor(world.time * 14) % 2 === 0) {
      ctx.globalAlpha = 0.35;
    }
    ctx.shadowColor = C.tugTrim;
    ctx.shadowBlur = 12;
    // Thruster flame, stronger when moving fast or dashing.
    const flameLen = 14 + tug.flame * 26 + (tug.dashT > 0 ? 22 : 0);
    const flick = 0.85 + 0.3 * Math.sin(world.time * 40);
    const fg = ctx.createLinearGradient(-tug.dir * 30, 0, -tug.dir * (30 + flameLen), 0);
    fg.addColorStop(0, C.flameA);
    fg.addColorStop(1, 'rgba(255,106,61,0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-tug.dir * 28, -6);
    ctx.lineTo(-tug.dir * (28 + flameLen * flick), 0);
    ctx.lineTo(-tug.dir * 28, 6);
    ctx.closePath();
    ctx.fill();
    // Hull: a chunky little tug with a claw arm underneath.
    ctx.fillStyle = C.tugHull;
    rr(-30, -13, 60, 26, 10);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = C.tugTrim;
    ctx.fillRect(-30, 8, 60, 4);
    // Cockpit glass.
    ctx.fillStyle = C.tugGlass;
    ctx.beginPath();
    ctx.arc(tug.dir * 12, -4, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(tug.dir * 12 + 2.5, -6.5, 2.4, 0, Math.PI * 2);
    ctx.fill();
    // Salvage claw.
    ctx.strokeStyle = C.tugTrim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-8, 13);
    ctx.lineTo(-12, 22);
    ctx.moveTo(8, 13);
    ctx.lineTo(12, 22);
    ctx.stroke();
    ctx.fillStyle = C.shard;
    ctx.beginPath();
    ctx.arc(0, 23, 3.4, 0, Math.PI * 2);
    ctx.fill();
    // Dash cooldown: a small arc over the tug while it recharges.
    if (tug.dashCd > 0) {
      const frac = 1 - tug.dashCd / CONFIG.DASH_COOLDOWN;
      ctx.strokeStyle = 'rgba(244,247,255,0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 40, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawParticles(world) {
    for (const p of world.particles) {
      ctx.globalAlpha = 1 - p.t / p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawFloaters(world) {
    ctx.textAlign = 'center';
    for (const f of world.floaters) {
      const a = f.t < 0.15 ? f.t / 0.15 : 1 - (f.t - 0.15) / (CONFIG.FLOATER_LIFE - 0.15);
      ctx.globalAlpha = Math.max(0, a);
      ctx.font = f.big ? 'bold 22px "Trebuchet MS", Verdana, sans-serif' : 'bold 16px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  // ---- HUD ----

  function drawHud(world) {
    ctx.textBaseline = 'alphabetic';
    // Score, top centre, big.
    ctx.textAlign = 'center';
    ctx.font = 'bold 34px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = C.hud;
    ctx.shadowColor = C.shard;
    ctx.shadowBlur = 10;
    ctx.fillText(String(world.score).padStart(6, '0'), W / 2, 44);
    ctx.shadowBlur = 0;
    // Combo under the score.
    if (world.combo >= 2) {
      ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = world.combo >= CONFIG.COMBO_STEP ? C.gold : C.hudDim;
      const mult = 1 + Math.floor(world.combo / CONFIG.COMBO_STEP);
      ctx.fillText(
        `COMBO x${Math.min(mult, CONFIG.COMBO_MAX_MULT)}  ·  ${world.combo} IN A ROW`,
        W / 2, 66,
      );
    }
    // Lives, top left, as little tugs.
    ctx.textAlign = 'left';
    ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = C.hudDim;
    ctx.fillText('LIVES', 20, 24);
    for (let i = 0; i < CONFIG.START_LIVES; i++) {
      const x = 26 + i * 30;
      const y = 42;
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = i < world.lives ? C.tugHull : 'rgba(154,167,199,0.25)';
      rr(-11, -6, 22, 12, 5);
      ctx.fill();
      ctx.fillStyle = i < world.lives ? C.tugGlass : 'rgba(154,167,199,0.25)';
      ctx.beginPath();
      ctx.arc(4, -1, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Wave, top right.
    ctx.textAlign = 'right';
    ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = C.hudDim;
    ctx.fillText('WAVE', W - 20, 24);
    ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = C.hud;
    ctx.fillText(String(world.wave), W - 20, 54);
    // Wave progress bar under the wave number.
    const frac = world.screen === 'playing'
      ? Math.min(1, world.waveTime / CONFIG.WAVE_SECONDS)
      : 0;
    ctx.fillStyle = 'rgba(154,167,199,0.3)';
    ctx.fillRect(W - 140, 62, 120, 5);
    ctx.fillStyle = C.tugTrim;
    ctx.fillRect(W - 140, 62, 120 * frac, 5);
    ctx.textAlign = 'left';
    // Best score, bottom left, quiet.
    ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = C.hudDim;
    ctx.fillText(`BEST ${world.best}`, 20, H - 14);
    ctx.fillStyle = C.hudDim;
    ctx.textAlign = 'right';
    ctx.fillText('M mute · P pause', W - 20, H - 14);
    ctx.textAlign = 'left';
  }

  // ---- screens ----

  function panel(x, y, w, h) {
    ctx.fillStyle = 'rgba(8,5,28,0.82)';
    rr(x, y, w, h, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(57,230,255,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function drawBanner(world) {
    if (!world.banner) return;
    const b = world.banner;
    const a = b.t < 0.2 ? b.t / 0.2 : (b.t > b.life - 0.4 ? Math.max(0, (b.life - b.t) / 0.4) : 1);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.font = 'bold 44px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = C.gold;
    ctx.shadowColor = C.gold;
    ctx.shadowBlur = 18;
    ctx.fillText(b.text, W / 2, 150);
    ctx.shadowBlur = 0;
    if (b.sub) {
      ctx.font = 'bold 17px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = C.hud;
      ctx.fillText(b.sub, W / 2, 178);
    }
    ctx.restore();
  }

  function drawTitle(world) {
    ctx.fillStyle = 'rgba(6,3,20,0.45)';
    ctx.fillRect(0, 0, W, H);
    panel(W / 2 - 330, 92, 660, 330);
    ctx.textAlign = 'center';
    ctx.font = 'bold 64px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = C.shard;
    ctx.shadowColor = C.shard;
    ctx.shadowBlur = 24;
    ctx.fillText('SHARD', W / 2, 178);
    ctx.fillStyle = C.gold;
    ctx.shadowColor = C.gold;
    ctx.fillText('SALVAGE', W / 2, 240);
    ctx.shadowBlur = 0;
    ctx.font = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = C.hud;
    ctx.fillText('Catch the falling star-shards. Dodge the mines.', W / 2, 282);
    ctx.fillText('A mine that misses you by a hair pays a bonus.', W / 2, 308);
    ctx.font = '15px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = C.hudDim;
    ctx.fillText('← → or A / D to steer · mouse steers too · SPACE or click to DASH', W / 2, 344);
    ctx.fillText('Catch shards in a row to raise your combo multiplier.', W / 2, 368);
    const pulse = 0.6 + 0.4 * Math.sin(world.time * 4);
    ctx.globalAlpha = pulse;
    ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = C.gold;
    ctx.fillText('PRESS SPACE OR CLICK TO LAUNCH', W / 2, 402);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  function drawPaused(world) {
    ctx.fillStyle = 'rgba(6,3,20,0.6)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.font = 'bold 52px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = C.hud;
    ctx.fillText('PAUSED', W / 2, H / 2 - 8);
    ctx.font = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = C.hudDim;
    ctx.fillText('Press P to keep salvaging', W / 2, H / 2 + 28);
    ctx.textAlign = 'left';
  }

  function drawGameOver(world) {
    ctx.fillStyle = 'rgba(10,4,24,0.55)';
    ctx.fillRect(0, 0, W, H);
    panel(W / 2 - 300, 96, 600, 330);
    ctx.textAlign = 'center';
    ctx.font = 'bold 46px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = C.danger;
    ctx.shadowColor = C.danger;
    ctx.shadowBlur = 18;
    ctx.fillText('SALVAGE RUN OVER', W / 2, 168);
    ctx.shadowBlur = 0;
    ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = C.hudDim;
    ctx.fillText('FINAL SCORE', W / 2, 214);
    ctx.font = 'bold 58px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = C.gold;
    ctx.fillText(String(world.score), W / 2, 278);
    ctx.font = 'bold 17px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = C.hud;
    ctx.fillText(
      `BEST ${world.best}   ·   WAVE ${world.wave}   ·   ${world.caught} SHARDS   ·   ${world.nearMisses} NEAR MISSES`,
      W / 2, 316,
    );
    ctx.fillStyle = world.bestCombo >= 10 ? C.gold : C.hudDim;
    ctx.fillText(`BEST COMBO ${world.bestCombo} IN A ROW`, W / 2, 342);
    const pulse = 0.6 + 0.4 * Math.sin(world.time * 4);
    ctx.globalAlpha = pulse;
    ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = C.gold;
    ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', W / 2, 396);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  // ---- frame ----

  function render(world) {
    ctx.save();
    if (world.shake > 0) {
      const mag = world.shake * 22;
      ctx.translate(
        (Math.random() - 0.5) * mag,
        (Math.random() - 0.5) * mag,
      );
    }
    drawBackground(world);
    for (const s of world.shards) drawShard(s);
    for (const m of world.mines) drawMine(m);
    drawTug(world);
    drawParticles(world);
    drawFloaters(world);
    ctx.restore();

    drawHud(world);
    drawBanner(world);
    if (world.screen === 'title') drawTitle(world);
    else if (world.screen === 'paused') drawPaused(world);
    else if (world.screen === 'over') drawGameOver(world);
  }

  return { render };
}
