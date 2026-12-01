// Shard Salvage — tuning constants.
// One place for every number that shapes how the game feels: the field size,
// the tug's handling, what things are worth, and how each wave gets meaner.

const CONFIG = {
  // Playfield (internal canvas resolution; the page scales it to the window).
  FIELD_W: 960,
  FIELD_H: 540,
  GROUND_Y: 512,

  // The salvage tug.
  TUG_Y: 478,
  TUG_HALF_W: 34,
  TUG_HALF_H: 16,
  TUG_SPEED: 430,
  TUG_ACCEL: 2600,
  TUG_FRICTION: 2400,
  DASH_SPEED: 1150,
  DASH_TIME: 0.16,
  DASH_COOLDOWN: 1.1,
  DASH_PULL: 96, // shards within this many px get tugged toward a dashing tug

  // Lives and scoring.
  START_LIVES: 3,
  SHARD_POINTS: 10,
  NEAR_MISS_POINTS: 25,
  NEAR_MISS_RANGE: 40,
  WAVE_CLEAR_BONUS: 50,
  COMBO_STEP: 5, // every 5 catches in a row raises the multiplier by 1
  COMBO_MAX_MULT: 5,

  // Waves.
  WAVE_SECONDS: 22,
  SPAWN_START: 1.05, // seconds between spawns on wave 1
  SPAWN_FLOOR: 0.34, // fastest spawn gap, reached on later waves
  MINE_SHARE_START: 0.22, // share of spawns that are mines on wave 1
  MINE_SHARE_STEP: 0.035,
  MINE_SHARE_CAP: 0.48,
  SHARD_FALL_MIN: 95,
  SHARD_FALL_MAX: 165,
  MINE_FALL_MIN: 75,
  MINE_FALL_MAX: 135,
  FALL_PER_WAVE: 11,

  // Feel.
  SHAKE_TIME: 0.35,
  INVULN_TIME: 1.6,
  FLOATER_RISE: 46,
  FLOATER_LIFE: 0.9,

  // Palette — neon salvage yard on deep space.
  COLORS: {
    spaceTop: '#0a0624',
    spaceBottom: '#160a33',
    nebulaA: '#3b1d6e',
    nebulaB: '#0e3a5c',
    star: '#e8f4ff',
    rock: '#5a5470',
    rockDark: '#3a3550',
    rockEdge: '#8a84a8',
    shard: '#39e6ff',
    shardCore: '#d8fbff',
    mine: '#ff3b5c',
    mineCore: '#ff8fa3',
    tugHull: '#ffc233',
    tugTrim: '#2de1a8',
    tugGlass: '#bff3ff',
    flameA: '#ffb347',
    flameB: '#ff6a3d',
    hud: '#f4f7ff',
    hudDim: '#9aa7c7',
    gold: '#ffd75e',
    danger: '#ff4d6d',
  },
};

// How a wave is built: spawn gap, mine share and fall speed all tighten as
// the wave number climbs, so wave 1 teaches and wave 6 punishes.
function waveTuning(wave) {
  const w = Math.max(1, wave);
  return {
    spawnGap: Math.max(
      CONFIG.SPAWN_FLOOR,
      CONFIG.SPAWN_START - 0.09 * (w - 1),
    ),
    mineShare: Math.min(
      CONFIG.MINE_SHARE_CAP,
      CONFIG.MINE_SHARE_START + CONFIG.MINE_SHARE_STEP * (w - 1),
    ),
    fallBoost: CONFIG.FALL_PER_WAVE * (w - 1),
    showerEvery: w >= 3, // from wave 3, shard showers arrive in bursts
    wallEvery: w >= 4, // from wave 4, mines sometimes fall as a wall with a gap
  };
}
