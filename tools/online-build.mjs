// Baut den Ordner online/ für Render (GitHub-Upload). Start: node tools/online-build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'online');
const SKIP_PUBLIC = new Set(['test.html']); // Testumgebung mit Bots nur lokal

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'quizzes'), { recursive: true });
fs.mkdirSync(path.join(OUT, 'media'), { recursive: true });

fs.copyFileSync(path.join(ROOT, 'server.mjs'), path.join(OUT, 'server.mjs'));
if (fs.existsSync(path.join(ROOT, 'badges.json'))) fs.copyFileSync(path.join(ROOT, 'badges.json'), path.join(OUT, 'badges.json'));
fs.cpSync(path.join(ROOT, 'public'), path.join(OUT, 'public'), { recursive: true, filter: f => !SKIP_PUBLIC.has(path.basename(f)) });

// Quizze kopieren und nur die Medien mitnehmen, die wirklich vorkommen
const used = new Set();
for (const f of fs.readdirSync(path.join(ROOT, 'quizzes')).filter(f => f.endsWith('.json'))) {
  const txt = fs.readFileSync(path.join(ROOT, 'quizzes', f), 'utf8');
  JSON.parse(txt); // kaputtes JSON nicht hochladen
  fs.writeFileSync(path.join(OUT, 'quizzes', f), txt);
  for (const m of txt.matchAll(/\/media\/([^"'?#\s]+)/g)) used.add(decodeURIComponent(m[1]));
}
let bytes = 0; const missing = [];
for (const name of used) {
  const src = path.join(ROOT, 'media', name);
  if (!fs.existsSync(src)) { missing.push(name); continue; }
  fs.copyFileSync(src, path.join(OUT, 'media', name));
  bytes += fs.statSync(src).size;
}

fs.writeFileSync(path.join(OUT, 'package.json'), JSON.stringify({
  name: 'blitzquiz', private: true, type: 'module',
  scripts: { start: 'node server.mjs' },
  engines: { node: '>=18' },
  dependencies: { ws: '^8.18.0' },
}, null, 2));
fs.writeFileSync(path.join(OUT, '.gitignore'), 'node_modules\n');
// Render-Blueprint: Render liest das beim Verbinden des Repos (New > Blueprint) und fragt nur noch nach BQ_KEY
fs.writeFileSync(path.join(OUT, 'render.yaml'), `services:
  - type: web
    name: blitzquiz
    runtime: node
    region: frankfurt
    plan: free
    buildCommand: npm install
    startCommand: node server.mjs
    healthCheckPath: /
    envVars:
      - key: BQ_KEY
        sync: false
      - key: NODE_VERSION
        value: "20"
`);

const big = [...used].filter(n => fs.existsSync(path.join(OUT, 'media', n)) && fs.statSync(path.join(OUT, 'media', n)).size > 24e6);
console.log(`online/ fertig: ${used.size - missing.length} Medien (${(bytes / 1e6).toFixed(1)} MB)`);
if (missing.length) console.log('FEHLT in media/:', missing.join(', '));
if (big.length) console.log('ZU GROSS für GitHub-Webupload (>24 MB):', big.join(', '));
