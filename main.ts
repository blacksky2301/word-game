// BROKEN TYPE — the hand-in program (Node 22, standard library only).
// It copies game/ and screenshots/ from beside this file to /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored make.fun
// library. Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for
// /output:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './game/vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  // Hand in exactly the screenshots shots.json names. A repository can hold
  // stale images from an earlier version (a web upload never deletes), and
  // buildDossier refuses more than 4 screenshots, so copying the whole
  // directory would fail the whole entry over files that are not part of it.
  let names = null;
  try {
    const manifest = JSON.parse(readFileSync(join(here, 'shots.json'), 'utf8'));
    names = manifest.shots.map((s) => s.name);
  } catch { /* no readable manifest: fall back to the directory listing */ }
  const files = readdirSync(join(here, 'screenshots'))
    .filter((f) => /\.(png|jpe?g)$/i.test(f) && !f.startsWith('.'))
    .sort();
  const wanted = names
    ? files.filter((f) => names.includes(f.replace(/\.(png|jpe?g)$/i, '')))
    : files;
  for (const f of (wanted.length ? wanted : files).slice(0, 4)) {
    cpSync(join(here, 'screenshots', f), join(out, 'screenshots', f));
  }
}

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the
// bytes; the others refuse an entry the scorer would refuse (more than 4
// screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of
// game files in all, or a path under game/ over 1000 bytes).
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('dossier written to', join(out, 'dossier.json'));
} catch (err) {
  if (err instanceof DossierError) {
    console.error('main.ts: no dossier.json written:', err.message);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
