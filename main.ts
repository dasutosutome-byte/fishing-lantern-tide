// Lantern Tide hand-in program (Node 22, standard library only).
//
// The game itself is plain static files under game/ — index.html plus the
// ES modules in game/src/, no build step and no network requests. This
// program copies game/ and screenshots/ beside it into /output (or
// MAKEFUN_OUTPUT_DIR outside the grader) and writes /output/dossier.json
// with the kit's buildDossier, which is the summary the judge reads:
// the screenshots first, then an outline of the source files.
//
// Run it locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const repoRoot = fileURLToPath(new URL(".", import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The caps the scorer enforces, so a local run refuses exactly what the
// grader would: at most 4 screenshots of 256 KiB, a game tree of at most
// 993 entries and 48 MiB, paths up to 1000 bytes, dossier text 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn(): void {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, "game"), join(outputDir, "game"), { recursive: true });
  mkdirSync(join(outputDir, "screenshots"), { recursive: true });
  const shots = join(repoRoot, "screenshots");
  if (existsSync(shots)) {
    cpSync(shots, join(outputDir, "screenshots"), { recursive: true });
  }
  try {
    writeFileSync(join(outputDir, "dossier.json"), buildDossier(outputDir, caps));
    console.log(`Lantern Tide handed in: game, screenshots and dossier.json in ${outputDir}`);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(`dossier refused: ${err.message}`);
    console.error("Check screenshots/ holds 3-4 JPEG/PNG files, each at most 256 KiB,");
    console.error("and that game/index.html plus its modules reference only files in game/.");
    process.exitCode = 1;
  }
}

handIn();
