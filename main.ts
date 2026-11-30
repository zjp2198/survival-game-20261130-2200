// Emberfall Hollow — the entry program (Node 22, standard library only).
// It hands the game in: it copies game/ and screenshots/ from beside this file into
// /output (or MAKEFUN_OUTPUT_DIR outside the grader) and writes /output/dossier.json
// with buildDossier from the vendored make.fun library. It never deletes the output
// directory itself — it only clears what is inside it — and it never writes a dossier
// of its own: the gate rebuilds the dossier byte for byte from the same library.
import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Empty the output directory's contents without removing the directory itself. */
function clearOutputContents(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

clearOutputContents(outDir);
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the dossier bytes; the rest refuse
// an entry the scorer would refuse (more than 4 screenshots or one over 256 KiB; more
// than 993 files in game/ or 48 MiB of game files in all, or a path under game/ over
// 1000 bytes; game/ counts beside /output's own 1000-entry cap with screenshots/ and
// dossier.json).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${describeRefusals(outDir, caps, err)}`);
  process.exitCode = 1;
}

/** Human-readable list of everything buildDossier would refuse about this entry. */
function describeRefusals(dir: string, caps: DossierCaps, err: Error): string {
  const found: string[] = [];
  const gameDir = join(dir, 'game');
  if (!existsSync(gameDir)) found.push('dossier: game/ is missing (a directory of static files, its index.html at its root)');
  else {
    let entries = 0;
    let bytes = 0;
    const walk = (path: string): void => {
      for (const entry of readdirSync(path, { withFileTypes: true })) {
        entries += 1;
        const full = join(path, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (entry.isFile()) bytes += lstatSync(full).size;
        else found.push(`dossier: game/${full.slice(gameDir.length + 1)} is a symbolic link or special file`);
      }
    };
    walk(gameDir);
    if (entries > caps.game_max_files) found.push(`dossier cap: game/ has ${entries} files and directories (max ${caps.game_max_files})`);
    if (bytes > caps.game_max_bytes) found.push(`dossier cap: game/'s files come to ${bytes} bytes (max ${caps.game_max_bytes})`);
    const indexPath = join(gameDir, 'index.html');
    if (!existsSync(indexPath)) found.push('dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
    else if (lstatSync(indexPath).size > 1048576) found.push('dossier cap: game/index.html is over 1 MiB');
  }
  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!existsSync(shotsDir)) found.push('dossier: screenshots/ is missing (it holds your PNG or JPEG screenshots, the first by name the cover)');
  else {
    const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > maxShots) found.push(`dossier cap: screenshots/ has ${shots.length} files (max ${maxShots})`);
    for (const name of shots) {
      const full = join(shotsDir, name);
      const stat = lstatSync(full);
      if (stat.size > maxShotBytes) found.push(`dossier cap: screenshots/${name} is ${stat.size} bytes (max ${maxShotBytes})`);
      const head = readFileSync(full).subarray(0, 8);
      const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  if (found.length === 0) return err.message;
  return [
    `buildDossier refuses this entry (${found.length} ${found.length === 1 ? 'reason' : 'reasons'}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
