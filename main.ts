// The Clockwork Garden — entrypoint: stage the entry and write dossier.json.
//
// Usage:
//   MAKEFUN_OUTPUT_DIR=out node main.ts
//
// It copies this repo's game/ and screenshots/ into the output directory
// (MAKEFUN_OUTPUT_DIR, or /output when unset), then asks the kit's
// buildDossier to describe that directory and writes the result as
// dossier.json beside them. Node 22+, standard library only; run it from
// this repo's root.
import { cpSync, existsSync, mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the bounty gate hands the scorer: the text budget, the
// screenshot count and size, and the game tree limits.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function stageDirectory(name: string): void {
  const from = join(repoRoot, name);
  const to = join(outDir, name);
  if (!existsSync(from)) throw new Error(`missing ${name}/ beside main.ts`);
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
  console.log(`staged ${name}/ -> ${to}`);
}

function main(): void {
  mkdirSync(outDir, { recursive: true });
  stageDirectory('game');
  stageDirectory('screenshots');

  const dossier = buildDossier(outDir, caps);
  const dossierPath = join(outDir, 'dossier.json');
  writeFileSync(dossierPath, dossier);
  console.log(`wrote ${dossierPath} (${dossier.length} bytes)`);

  const shotNames = ['1-start.jpg', '2-play.jpg', '3-puzzle.jpg', '4-end.jpg'];
  for (const name of shotNames) {
    const p = join(outDir, 'screenshots', name);
    if (!existsSync(p)) throw new Error(`missing screenshot ${name}`);
    console.log(`screenshot ${name}: ${statSync(p).size} bytes`);
  }
}

main();
