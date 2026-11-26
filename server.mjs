// Blitzquiz: Live-Quiz mit Host-Bildschirm und Handys (LAN). Start: node server.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUB = path.join(ROOT, 'public');
const MEDIA = path.join(ROOT, 'media');
const QUIZ = path.join(ROOT, 'quizzes');
const PORT = Number(process.env.PORT || 5215);
// Online (Render): BQ_KEY schützt Quizze, Editor, Uploads und das Erstellen von Spielen. Lokal ohne BQ_KEY ist alles offen.
const KEY = process.env.BQ_KEY || '';
const PUBLIC_URL = (process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || '').replace(/\/$/, '');
const sha = s => crypto.createHash('sha256').update(String(s)).digest();
const keyOk = k => !KEY || (!!k && crypto.timingSafeEqual(sha(k), sha(KEY)));
const fails = new Map(); // ip → [Zeitpunkte falscher Schlüssel]
function authed(req, url) {
  if (!KEY) return true;
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',')[0].trim();
  const recent = (fails.get(ip) || []).filter(t => Date.now() - t < 3600e3);
  if (recent.length >= 15) return false;
  const ok = keyOk(req.headers['x-bq-key'] || url.searchParams.get('k'));
  if (!ok && (req.headers['x-bq-key'] || url.searchParams.get('k'))) { recent.push(Date.now()); fails.set(ip, recent); }
  return ok;
}
for (const d of [MEDIA, QUIZ]) fs.mkdirSync(d, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.avif': 'image/avif', '.mp4': 'video/mp4',
  '.webm': 'video/webm', '.mov': 'video/quicktime', '.m4v': 'video/mp4', '.ogg': 'video/ogg', '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav', '.ico': 'image/x-icon',
};

function lanIp() {
  for (const list of Object.values(os.networkInterfaces())) {
    for (const i of list || []) if (i.family === 'IPv4' && !i.internal && !i.address.startsWith('169.254')) return i.address;
  }
  return 'localhost';
}

function safeJoin(base, rel) {
  const p = path.normalize(path.join(base, decodeURIComponent(rel)));
  return p.startsWith(base) ? p : null;
}

function serveFile(req, res, file) {
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); return res.end('Nicht gefunden'); }
    const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
    const range = req.headers.range;
    if (range) {
      const m = /bytes=(\d*)-(\d*)/.exec(range);
      let start = m && m[1] ? +m[1] : 0;
      let end = m && m[2] ? +m[2] : st.size - 1;
      if (!m || start >= st.size) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); return res.end(); }
      end = Math.min(end, st.size - 1);
      res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1 });
      return fs.createReadStream(file, { start, end }).pipe(res);
    }
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': st.size, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' });
    fs.createReadStream(file).pipe(res);
  });
}

function json(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(obj));
}

function readBody(req, limit) {
  return new Promise((ok, fail) => {
    const chunks = []; let n = 0;
    req.on('data', c => { n += c.length; if (n > limit) { fail(new Error('zu gross')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => ok(Buffer.concat(chunks)));
    req.on('error', fail);
  });
}

const quizId = s => String(s || '').replace(/[^a-z0-9-]/gi, '').slice(0, 40);

function listQuizzes() {
  return fs.readdirSync(QUIZ).filter(f => f.endsWith('.json')).map(f => {
    try {
      const q = JSON.parse(fs.readFileSync(path.join(QUIZ, f), 'utf8'));
      return { id: f.slice(0, -5), title: q.title || 'Ohne Titel', count: (q.questions || []).length, updated: fs.statSync(path.join(QUIZ, f)).mtimeMs, cover: q.cover || '' };
    } catch { return null; }
  }).filter(Boolean).sort((a, b) => b.updated - a.updated);
}

function loadQuiz(id) {
  const f = path.join(QUIZ, quizId(id) + '.json');
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  try {
    if (p === '/api/info') return json(res, 200, { ip: lanIp(), port: PORT });
    if (p === '/api/badges') return json(res, 200, badges);
    if (p === '/api/open') return json(res, 200, [...games.values()].filter(g => g.phase === 'lobby' && !g.locked && g.host).map(g => ({ pin: g.pin, title: g.quiz.title, players: g.players.size })));
    if (p === '/api/auth') return json(res, 200, { need: !!KEY, ok: authed(req, url) });
    if ((p.startsWith('/api/quizzes') || p === '/api/upload') && !authed(req, url)) return json(res, 401, { error: 'Schlüssel nötig' });
    if (p === '/api/quizzes' && req.method === 'GET') return json(res, 200, listQuizzes());
    if (p.startsWith('/api/quizzes/')) {
      const id = quizId(p.split('/')[3]);
      const file = path.join(QUIZ, id + '.json');
      if (req.method === 'GET') return fs.existsSync(file) ? serveFile(req, res, file) : json(res, 404, { error: 'fehlt' });
      if (req.method === 'PUT' || req.method === 'POST') {
        const q = JSON.parse((await readBody(req, 5e6)).toString('utf8'));
        fs.writeFileSync(file, JSON.stringify(q, null, 1));
        return json(res, 200, { ok: true, id });
      }
      if (req.method === 'DELETE') { if (fs.existsSync(file)) fs.unlinkSync(file); return json(res, 200, { ok: true }); }
    }
    if (p === '/api/upload' && req.method === 'POST') {
      const orig = String(url.searchParams.get('name') || 'datei');
      const ext = path.extname(orig).toLowerCase();
      if (!MIME[ext] || !/^(image|video|audio)/.test(MIME[ext])) return json(res, 400, { error: 'Dateityp nicht erlaubt' });
      const base = path.basename(orig, ext).replace(/[^a-z0-9_-]/gi, '_').slice(0, 30) || 'datei';
      const name = `${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}-${base}${ext}`;
      const out = fs.createWriteStream(path.join(MEDIA, name));
      let n = 0, failed = false;
      req.on('data', c => { n += c.length; if (n > 1.5e9 && !failed) { failed = true; out.destroy(); req.destroy(); } });
      req.pipe(out);
      out.on('finish', () => { if (!failed) json(res, 200, { url: '/media/' + name, kind: MIME[ext].split('/')[0] }); });
      out.on('error', () => json(res, 500, { error: 'Speichern fehlgeschlagen' }));
      return;
    }
    if (p.startsWith('/media/')) {
      const f = safeJoin(MEDIA, p.slice(7));
      return f ? serveFile(req, res, f) : json(res, 400, {});
    }
    let rel = p === '/' ? 'index.html' : p.slice(1);
    if (!path.extname(rel)) rel += '.html';
    const f = safeJoin(PUB, rel);
    return f ? serveFile(req, res, f) : json(res, 400, {});
  } catch (e) {
    json(res, 500, { error: String(e.message || e) });
  }
});

// ---------------- Klub-Logos (TheSportsDB, einmal holen und zwischenspeichern) ----------------
const BADGE_FILE = path.join(ROOT, 'badges.json');
const BADGE_QUERIES = {
  ska: ['SKA Saint Petersburg', 'Ice Hockey'], cska: ['CSKA Moscow', 'Ice Hockey'], akb: ['Ak Bars Kazan', 'Ice Hockey'],
  mmg: ['Metallurg Magnitogorsk', 'Ice Hockey'], lok: ['Lokomotiv Yaroslavl', 'Ice Hockey'], din: ['Dynamo Moscow', 'Ice Hockey'],
  avg: ['Avangard Omsk', 'Ice Hockey'], slv: ['Salavat Yulaev Ufa', 'Ice Hockey'], trk: ['Traktor Chelyabinsk', 'Ice Hockey'],
  amr: ['Amur Khabarovsk', 'Ice Hockey'], spa: ['Spartak Moscow', 'Ice Hockey'], kun: ['Kunlun Red Star', 'Ice Hockey'],
  yb: ['Young Boys', 'Soccer'], fcb: ['Basel', 'Soccer'], fcz: ['Zurich', 'Soccer'], gc: ['Grasshoppers', 'Soccer'],
  fcsg: ['St Gallen', 'Soccer'], fcl: ['Luzern', 'Soccer'], sfc: ['Servette', 'Soccer'], lug: ['Lugano', 'Soccer'],
  sion: ['Sion', 'Soccer'], thun: ['Thun', 'Soccer'], fcw: ['Winterthur', 'Soccer'], lsm: ['Lausanne', 'Soccer'],
};
Object.assign(BADGE_QUERIES, { cska: ['HC CSKA Moscow|CSKA Moscow', 'Ice Hockey'], din: ['HC Dynamo Moscow|Dynamo Moscow', 'Ice Hockey'], spa: ['HC Spartak Moscow|Spartak Moscow', 'Ice Hockey'], lsm: ['Lausanne-Sport|Lausanne Sport|Lausanne', 'Soccer'] });
const NHL = { ana: 'Anaheim Ducks', bos: 'Boston Bruins', buf: 'Buffalo Sabres', cgy: 'Calgary Flames', car: 'Carolina Hurricanes', chi: 'Chicago Blackhawks', col: 'Colorado Avalanche', cbj: 'Columbus Blue Jackets', dal: 'Dallas Stars', det: 'Detroit Red Wings', edm: 'Edmonton Oilers', fla: 'Florida Panthers', lak: 'Los Angeles Kings', min: 'Minnesota Wild', mtl: 'Montreal Canadiens', nsh: 'Nashville Predators', njd: 'New Jersey Devils', nyi: 'New York Islanders', nyr: 'New York Rangers', ott: 'Ottawa Senators', phi: 'Philadelphia Flyers', pit: 'Pittsburgh Penguins', sjs: 'San Jose Sharks', sea: 'Seattle Kraken', stl: 'St. Louis Blues', tbl: 'Tampa Bay Lightning', tor: 'Toronto Maple Leafs', uta: 'Utah Mammoth|Utah Hockey Club', van: 'Vancouver Canucks', vgk: 'Vegas Golden Knights', wsh: 'Washington Capitals', wpg: 'Winnipeg Jets' };
for (const [id, n] of Object.entries(NHL)) BADGE_QUERIES[id] = [n, 'Ice Hockey'];
const CHL = { aar: 'Aarau', vad: 'Vaduz', xam: 'Neuchatel Xamax', wil: 'Wil', yvs: 'Yverdon', slo: 'Stade Lausanne-Ouchy|Lausanne-Ouchy', bel: 'Bellinzona', eca: 'Etoile Carouge|Carouge', rap: 'Rapperswil-Jona', nyo: 'Stade Nyonnais|Nyon' };
for (const [id, n] of Object.entries(CHL)) BADGE_QUERIES[id] = [n, 'Soccer'];
// Teams, die nur als Verzierung in Fragen vorkommen (Fussball, Basketball)
Object.assign(BADGE_QUERIES, {
  bay: ['Bayern Munich|Bayern Munchen', 'Soccer'], fcu: ['Union Berlin', 'Soccer'], svw: ['Werder Bremen', 'Soccer'],
  scf: ['SC Freiburg|Freiburg', 'Soccer'], m05: ['Mainz|FSV Mainz 05', 'Soccer'], b04: ['Bayer Leverkusen', 'Soccer'],
  roma: ['AS Roma|Roma', 'Soccer'], cos: ['Cosenza', 'Soccer'], psg: ['Paris SG|Paris Saint-Germain', 'Soccer'],
  bce: ['Boston Celtics', 'Basketball'], skh: ['SKA-Khabarovsk|SKA Khabarovsk|SKA-Energiya', 'Soccer'], boca: ['Boca Juniors', 'Soccer'], river: ['River Plate', 'Soccer'],
});
// alle Bundesliga-Klubs 2025/26
Object.assign(BADGE_QUERIES, {
  bvb: ['Borussia Dortmund|Dortmund', 'Soccer'], rbl: ['RB Leipzig', 'Soccer'], vfb: ['VfB Stuttgart|Stuttgart', 'Soccer'],
  sge: ['Eintracht Frankfurt', 'Soccer'], wob: ['VfL Wolfsburg|Wolfsburg', 'Soccer'], bmg: ['Borussia Monchengladbach|Monchengladbach', 'Soccer'],
  fca: ['FC Augsburg|Augsburg', 'Soccer'], tsg: ['TSG Hoffenheim|Hoffenheim', 'Soccer'], fch: ['FC Heidenheim|Heidenheim', 'Soccer'],
  stp: ['FC St. Pauli|St Pauli', 'Soccer'], hsv: ['Hamburger SV|Hamburg', 'Soccer'], koe: ['FC Koln|Koln|FC Cologne', 'Soccer'],
});
// Liga-Logos: TheSportsDB-IDs, gespeichert als «L:<kürzel>»
const LEAGUES = { bl: 4331, arg: 4406, nhl: 4380, ssl: 4675, khl: 4920, sa: 4332, l1: 4334, nba: 4387 };
let badges = {};
try { badges = JSON.parse(fs.readFileSync(BADGE_FILE, 'utf8')); } catch { }
(async () => {
  for (const [k, id] of Object.entries(LEAGUES)) {
    if (badges['L:' + k]) continue;
    for (let tries = 0; tries < 4; tries++) {
      try {
        const r = await fetch('https://www.thesportsdb.com/api/v1/json/123/lookupleague.php?id=' + id);
        if (r.status === 429) { await new Promise(r => setTimeout(r, 65000)); continue; }
        const b = (await r.json()).leagues?.[0]?.strBadge;
        if (b) { badges['L:' + k] = b; fs.writeFileSync(BADGE_FILE, JSON.stringify(badges, null, 1)); }
      } catch { }
      break;
    }
    await new Promise(r => setTimeout(r, 4000));
  }
  for (const [id, [names, sport]] of Object.entries(BADGE_QUERIES)) {
    for (const name of names.split('|')) {
      if (badges[id]) break;
      for (let tries = 0; tries < 4; tries++) {
        try {
          const r = await fetch('https://www.thesportsdb.com/api/v1/json/123/searchteams.php?t=' + encodeURIComponent(name));
          if (r.status === 429) { await new Promise(r => setTimeout(r, 65000)); continue; } // Rate-Limit: warten
          const t = (await r.json()).teams?.find(x => x.strSport === sport && x.strBadge);
          if (t) { badges[id] = t.strBadge; fs.writeFileSync(BADGE_FILE, JSON.stringify(badges, null, 1)); }
          break;
        } catch { break; }
      }
      await new Promise(r => setTimeout(r, 4000));
    }
  }
})();

// ---------------- Spiel-Logik ----------------
const games = new Map();
const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

function lev(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

function newPin() {
  let pin;
  do pin = String(100000 + crypto.randomInt(900000)); while (games.has(pin));
  return pin;
}

const send = (ws, obj) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(obj)); };

function shuffled(arr, seed) {
  const a = arr.map((v, i) => [v, i]);
  let s = seed;
  for (let i = a.length - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; const j = Math.floor(s / 233280 * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Serien-Modus: Sammlung mischen und immer Freund → Ich → Random abwechseln
const CATS = ['me', 'friend', 'random']; // pro Runde: Rafael → Freunde → Random
function seriesOrder(qs) {
  const pools = Object.fromEntries(CATS.map(c => [c, []]));
  for (const q of qs) pools[CATS.includes(q.cat) ? q.cat : 'random'].push(q);
  for (const c of CATS) { const a = pools[c]; for (let i = a.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } }
  const out = [];
  while (CATS.some(c => pools[c].length)) for (const c of CATS) if (pools[c].length) out.push(pools[c].shift());
  return out;
}

function cur(g) { return g.quiz.questions[g.qi]; }

function publicQuestion(g, forPlayer) {
  const q = cur(g);
  if (!q) return null;
  const o = { type: q.type, text: q.text, time: q.time, cat: g.quiz.series ? (q.cat || 'random') : null, who: q.who || '', photo: g.quiz.people?.[q.who] || '', points: q.points ?? 1, multi: !!q.multi, num: g.qi + 1, total: g.quiz.questions.length, deco: Array.isArray(q.deco) ? q.deco.slice(0, 9) : [] };
  if (q.type === 'quiz' || q.type === 'poll') { o.options = q.options.map(x => x.text); if (q.options.some(x => x.logo)) o.logos = q.options.map(x => x.logo || ''); }
  if (q.bigPics) o.bigPics = true;
  if (q.type === 'tf') o.options = ['Wahr', 'Falsch'];
  if (q.type === 'slider') Object.assign(o, { min: q.min, max: q.max, step: q.step || 1, unit: q.unit || '' });
  if (q.type === 'order') o.items = g.orderShuffle.map(([t, i]) => ({ t, i, pic: q.itemPics?.[i] || '' }));
  if (q.type === 'pin' || (forPlayer && q.media?.phone && q.media.kind === 'image')) o.image = q.media?.src || '';
  if (q.type === 'pin') o.aspect = q.media?.aspect || 1;
  if (!forPlayer) o.media = q.media || null;
  return o;
}

function evaluate(q, a) {
  // gibt { correct, quality 0..1 } zurück
  if (q.type === 'poll') return { correct: null, quality: 0 };
  if (q.type === 'quiz') {
    const right = q.options.map((o, i) => o.correct ? i : -1).filter(i => i >= 0);
    const pick = Array.isArray(a) ? a : [a];
    if (q.multi) {
      const ok = pick.length === right.length && pick.every(i => right.includes(i));
      return { correct: ok, quality: ok ? 1 : 0 };
    }
    const ok = right.includes(pick[0]);
    return { correct: ok, quality: ok ? 1 : 0 };
  }
  if (q.type === 'tf') { const ok = (a === 0) === !!q.answer; return { correct: ok, quality: ok ? 1 : 0 }; }
  if (q.type === 'type') {
    const n = norm(a);
    const ok = (q.accept || []).some(x => { const m = norm(x); return m === n || (m.length >= 5 && lev(m, n) <= 1); });
    return { correct: ok, quality: ok ? 1 : 0 };
  }
  if (q.type === 'slider') {
    const v = Number(a); const tol = Number(q.tolerance || 0); const diff = Math.abs(v - q.correct);
    if (diff <= tol) return { correct: true, quality: 1 };
    const span = (q.max - q.min) * 0.2 || 1;
    return { correct: false, quality: Math.max(0, 1 - (diff - tol) / span) * 0.7 };
  }
  if (q.type === 'order') {
    const arr = Array.isArray(a) ? a : [];
    const hits = arr.filter((v, i) => v === i).length;
    const ok = hits === q.items.length && arr.length === q.items.length;
    return { correct: ok, quality: ok ? 1 : (hits / q.items.length >= 0.5 ? hits / q.items.length * 0.5 : 0) };
  }
  if (q.type === 'pin') {
    const asp = q.media?.aspect || 1; // Breite/Höhe
    const dx = (a?.x ?? -9) - q.target.x, dy = ((a?.y ?? -9) - q.target.y) / asp;
    const dist = Math.hypot(dx, dy); const r = q.target.r || 0.08;
    // Punkte nur nach Distanz (Zeit zählt hier nicht): Mitte 1000, Kreisrand 800, danach abnehmend
    if (dist <= r) return { correct: true, quality: 1 - 0.2 * dist / r };
    return { correct: false, quality: Math.max(0, 1 - (dist - r) / (r * 4)) * 0.6 };
  }
  return { correct: false, quality: 0 };
}

function ranked(g) {
  return [...g.players.values()].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
}

function stats(g) {
  const q = cur(g); const ans = [...g.answers.values()];
  const s = { type: q.type, answered: ans.length, players: g.players.size, correctCount: ans.filter(x => x.correct).length };
  if (q.type === 'quiz' || q.type === 'poll' || q.type === 'tf') {
    const n = q.type === 'tf' ? 2 : q.options.length;
    s.counts = Array(n).fill(0);
    for (const x of ans) for (const i of (Array.isArray(x.a) ? x.a : [x.a])) if (s.counts[i] !== undefined) s.counts[i]++;
    s.correct = q.type === 'tf' ? [q.answer ? 0 : 1] : q.type === 'poll' ? [] : q.options.map((o, i) => o.correct ? i : -1).filter(i => i >= 0);
  } else if (q.type === 'type') {
    const m = new Map();
    for (const x of ans) { const k = norm(x.a); const e = m.get(k) || { text: String(x.a).trim().slice(0, 40), n: 0, correct: x.correct }; e.n++; m.set(k, e); }
    s.top = [...m.values()].sort((a, b) => b.n - a.n).slice(0, 8);
    s.accept = q.accept || [];
  } else if (q.type === 'slider') {
    s.values = ans.map(x => Number(x.a));
    s.correctValue = q.correct; s.min = q.min; s.max = q.max; s.unit = q.unit || ''; s.tolerance = q.tolerance || 0;
    s.avg = s.values.length ? s.values.reduce((a, b) => a + b, 0) / s.values.length : null;
  } else if (q.type === 'order') {
    s.items = q.items; s.itemPics = q.itemPics || [];
  } else if (q.type === 'pin') {
    s.points = ans.map(x => ({ x: x.a?.x, y: x.a?.y, ok: x.correct }));
    s.target = q.target; s.image = q.media?.src; s.aspect = q.media?.aspect || 1;
  }
  // Wer hat was geantwortet (für die Auflösung auf dem grossen Bildschirm)
  const shown = a => {
    if (q.type === 'type') return String(a ?? '').trim().slice(0, 30);
    if (q.type === 'slider') return Number(a).toLocaleString('de-CH') + (q.unit ? ' ' + q.unit : '');
    if (q.type === 'order') { const arr = Array.isArray(a) ? a : []; return `${arr.filter((v, i) => v === i).length}/${q.items.length} am richtigen Platz`; }
    if (q.type === 'tf') return a === 0 ? 'Wahr' : 'Falsch';
    if (q.type === 'quiz' || q.type === 'poll') return (Array.isArray(a) ? a : [a]).map(i => q.options[i]?.text).filter(Boolean).join(', ').slice(0, 40);
    return '';
  };
  s.people = [...g.players.values()].map(p => {
    const a = g.answers.get(p.id);
    return { name: p.name, avatar: p.avatar, none: !a, ok: !!a?.correct, part: !!a && !a.correct && a.quality > 0, pts: a?.points || 0, v: a ? shown(a.a) : '', raw: a?.a ?? null };
  }).sort((x, y) => y.pts - x.pts || x.none - y.none || x.name.localeCompare(y.name));
  return s;
}

function hostState(g) {
  const base = {
    t: 'state', role: 'host', pin: g.pin, join: PUBLIC_URL || `http://${lanIp()}:${PORT}`, phase: g.phase, locked: g.locked,
    title: g.quiz.title, qi: g.qi, total: g.quiz.questions.length,
    players: [...g.players.values()].map(p => ({ id: p.id, name: p.name, avatar: p.avatar, score: p.score, on: !!p.ws })),
  };
  if (['intro', 'ready', 'media', 'answer', 'unveil', 'reveal'].includes(g.phase)) base.question = publicQuestion(g, false);
  if (g.phase === 'unveil') base.unveil = cur(g).unveil;
  if (g.phase === 'answer') { base.remaining = Math.max(0, g.deadline - Date.now()); base.answered = g.answers.size; }
  if (g.phase === 'ready') base.remaining = Math.max(0, g.readyUntil - Date.now());
  if (g.phase === 'reveal') base.stats = g.lastStats;
  if (g.phase === 'board' || g.phase === 'final') {
    base.board = ranked(g).map((p, i) => ({ id: p.id, name: p.name, avatar: p.avatar, score: p.score, gain: p.lastGain, streak: p.streak, rank: i + 1, prev: p.prevRank || i + 1 }));
  }
  if (g.phase === 'final') base.report = report(g);
  return base;
}

function report(g) {
  return { questions: g.quiz.questions.map(q => q.text), rows: ranked(g).map((p, i) => ({ rank: i + 1, name: p.name, score: p.score, hist: p.hist })) };
}

function playerState(g, p) {
  const r = ranked(g); const rank = r.indexOf(p) + 1;
  const o = { t: 'state', role: 'player', phase: g.phase, name: p.name, avatar: p.avatar, score: p.score, rank, of: r.length, title: g.quiz.title };
  if (['ready', 'answer'].includes(g.phase)) o.question = publicQuestion(g, true);
  if (g.phase === 'ready') o.remaining = Math.max(0, g.readyUntil - Date.now());
  if (g.phase === 'media' || g.phase === 'unveil') o.question = { num: g.qi + 1, total: g.quiz.questions.length, text: cur(g).text, type: cur(g).type };
  if (g.phase === 'intro') { const pq = publicQuestion(g, true); o.question = { num: pq.num, total: pq.total, cat: pq.cat, who: pq.who, deco: pq.deco }; }
  if (o.question && !o.question.cat && cur(g) && g.quiz.series) o.question.cat = cur(g).cat || 'random';
  if (g.phase === 'answer') { o.remaining = Math.max(0, g.deadline - Date.now()); o.answered = g.answers.has(p.id); }
  if (g.phase === 'reveal' || g.phase === 'board') {
    const a = g.answers.get(p.id);
    const above = rank > 1 ? r[rank - 2] : null;
    o.result = { answered: !!a, correct: a ? a.correct : false, quality: a?.quality || 0, gain: a ? a.points : 0, streak: p.streak, poll: cur(g)?.type === 'poll', behind: above ? { name: above.name, diff: above.score - p.score } : null };
  }
  return o;
}

function broadcast(g) {
  send(g.host, hostState(g));
  for (const p of g.players.values()) send(p.ws, playerState(g, p));
}

function setPhase(g, ph) {
  clearTimeout(g.timer);
  g.phase = ph;
  const q = cur(g);
  if (ph === 'intro' || ph === 'ready') {
    g.answers = new Map();
    if (q.type === 'order') g.orderShuffle = shuffled(q.items, g.qi * 7919 + Number(g.pin));
  }
  if (ph === 'ready') {
    // Frage steht allein da, bis der Host «Antworten zeigen» drückt (kein Timer)
    g.readyUntil = Date.now();
  } else if (ph === 'answer') {
    g.qStart = Date.now();
    g.deadline = g.qStart + (q.time || 20) * 1000;
    g.timer = setTimeout(() => finishQuestion(g), (q.time || 20) * 1000 + 300);
  } else if (ph === 'final') {
    for (const p of g.players.values()) p.prevRank = p.prevRank || 1;
  }
  broadcast(g);
}

function finishQuestion(g) {
  if (g.phase !== 'answer') return;
  const q = cur(g);
  const r0 = ranked(g); r0.forEach((p, i) => { p.prevRank = i + 1; });
  for (const p of g.players.values()) {
    const a = g.answers.get(p.id);
    if (q.type === 'poll') { p.lastGain = 0; p.hist.push(a ? '·' : ''); continue; }
    if (!a) { p.streak = 0; p.lastGain = 0; p.hist.push(0); continue; }
    if (a.correct) p.streak++; else p.streak = 0;
    const mult = q.points ?? 1;
    let pts = 0;
    if (a.quality > 0 && mult > 0) {
      const t = q.type === 'pin' ? 0 : Math.min(1, a.ms / ((q.time || 20) * 1000)); // Pin: nur der Ort zählt
      pts = Math.round(1000 * mult * a.quality * (1 - t / 2));
      // kein Streak-Bonus: genau die Kahoot-Formel round(1000 × (1 − t/2T))
    }
    a.points = pts; p.score += pts; p.lastGain = pts; p.hist.push(pts);
  }
  g.lastStats = stats(g);
  // optional: zuerst das echte (unverdeckte) Bild zeigen, Host drückt dann «Auflösung»
  setPhase(g, q.unveil ? 'unveil' : 'reveal');
}

function hostAction(g, m) {
  const first = () => setPhase(g, g.quiz.series ? 'intro' : 'ready');
  if (m.a === 'start' && g.phase === 'lobby') { if (!g.players.size) return; g.qi = 0; return first(); }
  if (m.a === 'next' && g.phase === 'intro') return setPhase(g, 'ready');
  if (m.a === 'lock') { g.locked = !g.locked; return broadcast(g); }
  if (m.a === 'kick') { const p = g.players.get(m.id); if (p) { send(p.ws, { t: 'kicked' }); p.ws?.close(); g.players.delete(m.id); broadcast(g); } return; }
  if (m.a === 'mediaDone' && g.phase === 'media') return setPhase(g, 'answer');
  if (m.a === 'skip' && g.phase === 'answer') return finishQuestion(g);
  if ((m.a === 'skip' || m.a === 'next') && g.phase === 'ready') return setPhase(g, cur(g).media?.src && cur(g).media.when === 'before' && cur(g).type !== 'pin' ? 'media' : 'answer');
  if (m.a === 'next' && g.phase === 'unveil') return setPhase(g, 'reveal');
  if (m.a === 'next') {
    const last = g.qi >= g.quiz.questions.length - 1;
    if (g.phase === 'reveal') return setPhase(g, last ? 'final' : 'board');
    if (g.phase === 'board') { g.qi++; return first(); }
  }
  if (m.a === 'end') { setPhase(g, 'final'); }
}

const wss = new WebSocketServer({ server });
wss.on('connection', ws => {
  let g = null, me = null, isHost = false;
  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (m.t === 'host') {
      if (m.key && m.pin && games.get(m.pin)?.hostKey === m.key) {
        g = games.get(m.pin);
      } else {
        if (!keyOk(m.admin)) return send(ws, { t: 'error', msg: 'Schlüssel nötig', auth: true });
        const quiz = loadQuiz(m.quiz);
        if (!quiz || !quiz.questions?.length) return send(ws, { t: 'error', msg: 'Quiz nicht gefunden oder leer.' });
        if (quiz.series) quiz.questions = seriesOrder(quiz.questions);
        g = { pin: newPin(), quiz, hostKey: crypto.randomBytes(8).toString('hex'), players: new Map(), qi: -1, phase: 'lobby', answers: new Map(), locked: false };
        games.set(g.pin, g);
      }
      isHost = true; g.host = ws; clearTimeout(g.dropTimer);
      send(ws, { t: 'hosted', pin: g.pin, key: g.hostKey });
      return broadcast(g);
    }
    if (m.t === 'join') {
      const gg = games.get(String(m.pin || '').trim());
      if (!gg) return send(ws, { t: 'error', msg: 'Kein Spiel mit dieser PIN.' });
      if (m.id && gg.players.has(m.id) && gg.players.get(m.id).key === m.key) {
        me = gg.players.get(m.id); g = gg;
        if (me.ws && me.ws !== ws) me.ws.close();
        me.ws = ws;
        send(ws, { t: 'joined', id: me.id, key: me.key, pin: g.pin });
        return broadcast(g);
      }
      if (m.check) return send(ws, { t: 'pinok', pin: gg.pin });
      const name = String(m.name || '').replace(/\s+/g, ' ').trim().slice(0, 16);
      if (!name) return send(ws, { t: 'error', msg: 'Bitte einen Namen eingeben.' });
      if (gg.locked) return send(ws, { t: 'error', msg: 'Das Spiel ist gesperrt.' });
      if ([...gg.players.values()].some(p => p.name.toLowerCase() === name.toLowerCase())) return send(ws, { t: 'error', msg: 'Name schon vergeben.' });
      g = gg;
      me = { id: crypto.randomBytes(5).toString('hex'), key: crypto.randomBytes(6).toString('hex'), name, avatar: String(m.avatar || '🦊').slice(0, 12), score: 0, streak: 0, lastGain: 0, ws, hist: Array(g.phase === 'lobby' ? 0 : ['unveil', 'reveal', 'board', 'final'].includes(g.phase) ? g.qi + 1 : g.qi).fill(0) };
      g.players.set(me.id, me);
      send(ws, { t: 'joined', id: me.id, key: me.key, pin: g.pin });
      return broadcast(g);
    }
    if (!g) return;
    if (isHost && m.t === 'act') return hostAction(g, m);
    if (me && m.t === 'answer' && g.phase === 'answer' && !g.answers.has(me.id)) {
      const ev = evaluate(cur(g), m.a);
      g.answers.set(me.id, { a: m.a, ms: Date.now() - g.qStart, ...ev, points: 0 });
      send(ws, playerState(g, me));
      send(g.host, hostState(g));
      if (g.answers.size >= [...g.players.values()].filter(p => p.ws).length) finishQuestion(g);
    }
    if (me && m.t === 'react') send(g.host, { t: 'react', e: String(m.e).slice(0, 4), name: me.name });
  });
  ws.on('close', () => {
    if (!g) return;
    if (isHost && g.host === ws) {
      g.host = null;
      g.dropTimer = setTimeout(() => { if (!g.host) { for (const p of g.players.values()) send(p.ws, { t: 'ended' }); clearTimeout(g.timer); games.delete(g.pin); } }, 10 * 60 * 1000);
    } else if (me && me.ws === ws) {
      me.ws = null;
      if (g.phase === 'lobby') {
        // in der Lobby kurz warten, dann entfernen (Handy-Wechsel)
        const id = me.id;
        setTimeout(() => { const p = g.players.get(id); if (p && !p.ws && g.phase === 'lobby') { g.players.delete(id); broadcast(g); } }, 60 * 1000);
      }
      broadcast(g);
    }
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Blitzquiz läuft: http://localhost:${PORT}  (im WLAN: http://${lanIp()}:${PORT})`);
});
