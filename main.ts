// main.ts — entry program for LANTERN TIDE
// (best-fishing-game-20261213-1200, make.fun).
//
// What it does: copy game/ and screenshots/ out of this repository
// into the output directory and write dossier.json there, using
// buildDossier from vendor/makefun-game.ts. Node 22, standard library
// only, no network, no randomness: the same repository always yields
// the same bytes, because files are copied in sorted order and the
// dossier is a deterministic function of their contents.
//
// Run locally:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// (node needs --experimental-strip-types or a TS runner for the .ts
// extension; the grader runs it its own way.)
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// Caps from the competition kit (dossier_max_bytes 1.5 MiB,
// 3-4 screenshots of at most 256 KiB each).
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copySorted(srcDir: string, destDir: string): void {
  mkdirSync(destDir, { recursive: true });
  const entries = readdirSync(srcDir, { withFileTypes: true });
  entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const entry of entries) {
    const src = join(srcDir, entry.name);
    const dest = join(destDir, entry.name);
    if (entry.isDirectory()) copySorted(src, dest);
    else if (entry.isFile()) cpSync(src, dest);
  }
}

function main(): void {
  const gameDir = join(repoRoot, 'game');
  const shotsDir = join(repoRoot, 'screenshots');
  if (!existsSync(gameDir)) throw new Error('game/ is missing from the repository');
  if (!existsSync(shotsDir)) throw new Error('screenshots/ is missing from the repository');

  // The gate needs 3-4 screenshots; fail here, loudly, rather than
  // handing the grader a bundle that can never pass.
  const shots = readdirSync(shotsDir).filter((f) => /\.(png|jpe?g|webp)$/i.test(f));
  if (shots.length < 3 || shots.length > 4) {
    throw new Error('screenshots/ must hold 3-4 image files, found ' + shots.length);
  }

  // Start clean so a stale file can never leak into the submission.
  // The grader's /output is a root-owned mount: entries inside it may
  // be removed, but the directory itself must not be recreated.
  mkdirSync(outDir, { recursive: true });
  for (const entry of readdirSync(outDir)) {
    rmSync(join(outDir, entry), { recursive: true, force: true });
  }

  copySorted(gameDir, join(outDir, 'game'));
  copySorted(shotsDir, join(outDir, 'screenshots'));

  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
}

main();
