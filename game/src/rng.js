// Shard Salvage — a tiny seeded random source.
// Gameplay uses Math.random so every run feels different; the screenshot mode
// swaps in a seeded stream so a still can be reproduced exactly.

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A small helper bag around one random function: ranges, picks, chance rolls.
function makeRng(randomFn) {
  const rnd = randomFn || Math.random;
  return {
    next: rnd,
    range(min, max) {
      return min + rnd() * (max - min);
    },
    int(min, max) {
      return Math.floor(this.range(min, max + 1));
    },
    pick(list) {
      return list[Math.floor(rnd() * list.length)];
    },
    chance(p) {
      return rnd() < p;
    },
    sign() {
      return rnd() < 0.5 ? -1 : 1;
    },
  };
}
