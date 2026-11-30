/*
 * Builds the public, brand-free demo into dist-public/: the same site without the company's
 * name or slogan, for hosting where anyone can open it.
 *
 *   node tools/build-public.mjs            (writes dist-public/)
 *   node tools/build-public.mjs <out-dir>
 *
 * The hosted Vercel demo uses this as its build command, with dist-public as the output.
 */

import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Text swaps per file. Each must match exactly once, so a wording change can't slip through unbranded. */
const SWAPS = {
  'index.html': [
    ['<title>Reclaim Yourself · Find your retreat (prototype)</title>', '<title>Retreat Finder (prototype)</title>'],
    ['<span>Reclaim Yourself</span>', '<span>Retreat Finder</span>'],
    ['<p class="wordmark wordmark--footer">Reclaim Yourself</p>', '<p class="wordmark wordmark--footer">Retreat Finder</p>'],
    ['Prototype for discussion. Trip details, teachers and images are placeholders.', 'Prototype for discussion. The brand name is left out; images are placeholders and trip tags are estimates.'],
    ['>Find yourself somewhere wild.<', '>Small-group retreats in wild places.<'],
    ['Premium small-group wellness adventures and restorative retreats', 'Small-group wellness adventures and restorative retreats'],
  ],
  'js/app.js': [['The Reclaim Yourself retreat guide:', 'Our retreat guide:']],
  'css/styles.css': [['/* Reclaim Yourself: "Find your retreat" prototype.', '/* Retreat Finder prototype.']],
};

const COPY = ['index.html', 'favicon.svg', 'robots.txt', 'trips.json', 'css', 'js', 'fonts'];

function textFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return textFiles(path);
    return /\.(html|css|js|json|svg|txt)$/.test(name) ? [path] : [];
  });
}

export function buildPublic(outDir = join(ROOT, 'dist-public')) {
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  for (const item of COPY) cpSync(join(ROOT, item), join(outDir, item), { recursive: true });

  for (const [file, pairs] of Object.entries(SWAPS)) {
    let text = readFileSync(join(outDir, file), 'utf8');
    for (const [from, to] of pairs) {
      const count = text.split(from).length - 1;
      if (count !== 1) throw new Error(`${file}: expected "${from.slice(0, 50)}" once, found ${count}`);
      text = text.replace(from, to);
    }
    writeFileSync(join(outDir, file), text);
  }

  // Nothing visible may still carry the name or slogan ('reclaim-hero' is an internal drawing seed).
  for (const path of textFiles(outDir)) {
    const text = readFileSync(path, 'utf8').replaceAll("'reclaim-hero'", '');
    if (/reclaim|somewhere wild/i.test(text)) throw new Error(`Brand name still in ${path.slice(outDir.length + 1)}`);
  }
  return outDir;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = buildPublic(process.argv[2] ? join(process.cwd(), process.argv[2]) : undefined);
  console.log(`Built the public demo in ${out}`);
}
