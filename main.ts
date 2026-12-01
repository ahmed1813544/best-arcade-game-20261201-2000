// Shard Salvage — the hand-in program (Node 22, standard library only).
//
// The game is plain static files under game/ (game/index.html and its
// scripts, no library, no network request) and the screenshots in
// screenshots/. This program copies both into /output and writes
// /output/dossier.json with the vendored make.fun library, which is the
// summary the judge reads. Outside the grader, MAKEFUN_OUTPUT_DIR stands
// in for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps, from the kit: the dossier text is capped at
// 160 KiB, at most 4 screenshots of at most 256 KiB each, and game/ holds
// at most 993 files and directories totalling at most 48 MiB, with no path
// over 1000 bytes. buildDossier enforces them; a refusal is a failed run.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });

// Pre-flight: the two things the hand-in cannot be without. buildDossier
// would refuse later, but a missing page or an empty screenshots folder is
// a build mistake, and it is cheaper to say so here in plain words.
if (!existsSync(join(here, 'game', 'index.html'))) {
  console.error('main.ts: game/index.html is missing — nothing to hand in.');
  process.exit(1);
} else if (!existsSync(join(here, 'screenshots'))) {
  console.error('main.ts: screenshots/ is missing — the entry needs 3 or 4 shots of the game.');
  process.exit(1);
} else {
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`Shard Salvage handed in: ${out}/dossier.json (${dossier.length} bytes)`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
