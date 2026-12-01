// Emberwild — hand-in program for the make.fun survival-game bounty.
//
// Copies game/ and screenshots/ from this repository into the output
// directory, then writes the dossier buildDossier derives from them.
// Run: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// (Node 22 runs this TypeScript file as-is; standard library only.)

import { buildDossier } from './vendor/makefun-game.ts';
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? 'out');

// The grader mounts the output dir itself (root-owned): the program may
// write inside it but cannot remove, rename or chmod the dir itself, so
// clear only its entries, never the directory.
if (existsSync(outDir)) {
  for (const entry of readdirSync(outDir)) {
    rmSync(join(outDir, entry), { recursive: true, force: true });
  }
} else {
  mkdirSync(outDir, { recursive: true });
}
for (const part of ['game', 'screenshots']) {
  cpSync(join(repoRoot, part), join(outDir, part), { recursive: true });
}

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`dossier.json written: ${dossier.length} bytes -> ${join(outDir, 'dossier.json')}`);
