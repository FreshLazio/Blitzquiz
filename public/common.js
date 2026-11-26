// Gemeinsame Helfer: Formen, Sound, WebSocket, Konfetti
export const SHAPES = [
  // Blitz, Stern, Herz, Mond, Tropfen, Blatt
  '<path d="M13 2 4 14h6l-1 8 9-12h-6z"/>',
  '<path d="m12 2 3 6.6 7 .8-5.2 4.8 1.4 7L12 17.7 5.8 21.2l1.4-7L2 9.4l7-.8z"/>',
  '<path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6-8 11-8 11z"/>',
  '<path d="M20 15.5A8.5 8.5 0 0 1 8.5 4a8.5 8.5 0 1 0 11.5 11.5z"/>',
  '<path d="M12 2s7 7.6 7 12.5A7 7 0 0 1 5 14.5C5 9.6 12 2 12 2z"/>',
  '<path d="M20 4S8 3 5 11c-2 5 1 9 1 9s1-6 7-9c-4 4-5 7-5 7 9 1 12-6 12-14z"/>',
];
// Schrift + schwebende Formen im Hintergrund (alle Seiten)
{
  const l = document.createElement('link'); l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?family=Nunito:wght@600;800;900&display=swap'; document.head.append(l);
  const d = document.createElement('div'); d.className = 'bgshapes';
  for (let i = 0; i < 14; i++) {
    const s = 30 + Math.random() * 90;
    d.innerHTML += `<svg viewBox="0 0 24 24" style="left:${Math.random() * 100}vw;width:${s}px;height:${s}px;animation-duration:${25 + Math.random() * 30}s;animation-delay:-${Math.random() * 50}s">${['<path d="M13 2 4 14h6l-1 8 9-12h-6z"/>', '<path d="m12 2 3 6.6 7 .8-5.2 4.8 1.4 7L12 17.7 5.8 21.2l1.4-7L2 9.4l7-.8z"/>', '<path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6-8 11-8 11z"/>', '<path d="M20 15.5A8.5 8.5 0 0 1 8.5 4a8.5 8.5 0 1 0 11.5 11.5z"/>'][i % 4]}</svg>`;
  }
  (document.body ? Promise.resolve() : new Promise(r => addEventListener('DOMContentLoaded', r))).then(() => document.body.prepend(d));
}
// Charaktere: Tiere (Emoji) oder Klub-Wappen in Klubfarben (eigene Gestaltung, keine Original-Logos)
export const ANIMALS = [['🦊', 'Fuchs'], ['🐼', 'Panda'], ['🐸', 'Frosch'], ['🦉', 'Eule'], ['🐙', 'Krake'], ['🦄', 'Einhorn'], ['🐯', 'Tiger'], ['🐧', 'Pinguin'], ['🦖', 'Dino'], ['🐝', 'Biene'], ['🐳', 'Wal'], ['🦔', 'Igel'], ['🐨', 'Koala'], ['🦁', 'Löwe'], ['🐵', 'Affe'], ['🐰', 'Hase'], ['🐢', 'Schildkröte'], ['🦩', 'Flamingo'], ['🐻', 'Bär'], ['🐷', 'Schwein']];
// [id, Kürzel, Name, Farbe1, Farbe2, Schriftfarbe]
export const TEAMS = {
  khl: [
    ['ska', 'SKA', 'SKA St. Petersburg', '#1d4fa3', '#d3202f'], ['cska', 'ZSKA', 'ZSKA Moskau', '#c8102e', '#0b2a6b'],
    ['akb', 'AKB', 'Ak Bars Kasan', '#0a8a3e', '#ffffff'], ['mmg', 'MMG', 'Metallurg Magnitogorsk', '#0d2b5c', '#f08a1c'],
    ['lok', 'LOK', 'Lokomotive Jaroslawl', '#c8102e', '#1b1b1b'], ['din', 'DIN', 'Dynamo Moskau', '#1450a0', '#ffffff'],
    ['avg', 'AVG', 'Awangard Omsk', '#151515', '#c8102e'], ['slv', 'SJU', 'Salawat Julajew Ufa', '#0b7a4b', '#1f4fa0'],
    ['trk', 'TRK', 'Traktor Tscheljabinsk', '#151515', '#3a8dde'], ['amr', 'AMUR', 'Amur Chabarowsk', '#c8102e', '#ffffff'],
    ['spa', 'SPA', 'Spartak Moskau', '#c8102e', '#ffffff'], ['kun', 'KRS', 'Kunlun Red Star', '#c8102e', '#d4af37'],
  ],
  ch: [
    ['yb', 'YB', 'BSC Young Boys', '#ffd200', '#151515', '#151515'], ['fcb', 'FCB', 'FC Basel', '#d3202f', '#1d3f94'],
    ['fcz', 'FCZ', 'FC Zürich', '#ffffff', '#1e5aa8', '#1e5aa8'], ['gc', 'GC', 'Grasshoppers', '#1e5aa8', '#ffffff'],
    ['fcsg', 'FCSG', 'FC St. Gallen', '#0b8a3e', '#ffffff'], ['fcl', 'FCL', 'FC Luzern', '#1e5aa8', '#ffffff'],
    ['sfc', 'SFC', 'Servette FC', '#7a1230', '#ffffff'], ['lug', 'LUG', 'FC Lugano', '#151515', '#ffffff'],
    ['sion', 'SION', 'FC Sion', '#d3202f', '#ffffff'], ['thun', 'THUN', 'FC Thun', '#d3202f', '#ffffff'],
    ['fcw', 'FCW', 'FC Winterthur', '#d3202f', '#ffffff'], ['lsm', 'LS', 'Lausanne-Sport', '#1e5aa8', '#ffffff'],
  ],
  nhl: [
    ['ana', 'ANA', 'Anaheim Ducks', '#f47a38', '#111'], ['bos', 'BOS', 'Boston Bruins', '#ffb81c', '#111', '#111'],
    ['buf', 'BUF', 'Buffalo Sabres', '#003087', '#ffb81c'], ['cgy', 'CGY', 'Calgary Flames', '#c8102e', '#f1be48'],
    ['car', 'CAR', 'Carolina Hurricanes', '#ce1126', '#111'], ['chi', 'CHI', 'Chicago Blackhawks', '#cf0a2c', '#111'],
    ['col', 'COL', 'Colorado Avalanche', '#6f263d', '#236192'], ['cbj', 'CBJ', 'Columbus Blue Jackets', '#002654', '#ce1126'],
    ['dal', 'DAL', 'Dallas Stars', '#006847', '#8f8f8c'], ['det', 'DET', 'Detroit Red Wings', '#ce1126', '#fff'],
    ['edm', 'EDM', 'Edmonton Oilers', '#041e42', '#ff4c00'], ['fla', 'FLA', 'Florida Panthers', '#c8102e', '#041e42'],
    ['lak', 'LAK', 'Los Angeles Kings', '#111', '#a2aaad'], ['min', 'MIN', 'Minnesota Wild', '#154734', '#a6192e'],
    ['mtl', 'MTL', 'Montréal Canadiens', '#af1e2d', '#192168'], ['nsh', 'NSH', 'Nashville Predators', '#ffb81c', '#041e42', '#041e42'],
    ['njd', 'NJD', 'New Jersey Devils', '#ce1126', '#111'], ['nyi', 'NYI', 'New York Islanders', '#00539b', '#f47d30'],
    ['nyr', 'NYR', 'New York Rangers', '#0038a8', '#ce1126'], ['ott', 'OTT', 'Ottawa Senators', '#c52032', '#111'],
    ['phi', 'PHI', 'Philadelphia Flyers', '#f74902', '#111'], ['pit', 'PIT', 'Pittsburgh Penguins', '#111', '#fcb514'],
    ['sjs', 'SJS', 'San Jose Sharks', '#006d75', '#111'], ['sea', 'SEA', 'Seattle Kraken', '#001628', '#99d9d9'],
    ['stl', 'STL', 'St. Louis Blues', '#002f87', '#fcb514'], ['tbl', 'TBL', 'Tampa Bay Lightning', '#002868', '#fff'],
    ['tor', 'TOR', 'Toronto Maple Leafs', '#00205b', '#fff'], ['uta', 'UTA', 'Utah Mammoth', '#6cace4', '#111'],
    ['van', 'VAN', 'Vancouver Canucks', '#00205b', '#00843d'], ['vgk', 'VGK', 'Vegas Golden Knights', '#b4975a', '#333f42'],
    ['wsh', 'WSH', 'Washington Capitals', '#041e42', '#c8102e'], ['wpg', 'WPG', 'Winnipeg Jets', '#041e42', '#ac162c'],
  ],
  chl: [
    ['aar', 'FCA', 'FC Aarau', '#111', '#fff'], ['vad', 'VAD', 'FC Vaduz', '#c8102e', '#1e3a8a'],
    ['xam', 'NEX', 'Neuchâtel Xamax', '#c8102e', '#111'], ['wil', 'WIL', 'FC Wil', '#c8102e', '#fff'],
    ['yvs', 'YS', 'Yverdon-Sport', '#0a7a3c', '#fff'], ['slo', 'SLO', 'Stade Lausanne-Ouchy', '#1e5aa8', '#fff'],
    ['bel', 'ACB', 'AC Bellinzona', '#c8102e', '#fff'], ['eca', 'ECA', 'Étoile Carouge', '#0a7a3c', '#fff'],
    ['rap', 'RJ', 'FC Rapperswil-Jona', '#1e5aa8', '#fff'], ['nyo', 'SN', 'Stade Nyonnais', '#c8102e', '#fff'],
  ],
};
const TEAM_BY_ID = Object.fromEntries(Object.values(TEAMS).flat().map(t => [t[0], t]));
// Host-Schlüssel (nur online nötig): wird bei /api/-Aufrufen mitgeschickt, bei 401 einmal nachgefragt
export const adminKey = () => localStorage.bqKey || '';
export function askKey() {
  const k = prompt('Host-Schlüssel eingeben (nur wer das Quiz leitet):', '');
  if (k) localStorage.bqKey = k.trim();
  return !!k;
}
const rawFetch = window.fetch.bind(window);
const withKey = (o = {}) => ({ ...o, headers: { ...(o.headers || {}), 'x-bq-key': adminKey() } });
window.fetch = async (u, o) => {
  if (typeof u !== 'string' || !u.startsWith('/api/')) return rawFetch(u, o);
  let r = await rawFetch(u, withKey(o));
  if (r.status === 401 && askKey()) r = await rawFetch(u, withKey(o));
  return r;
};
// Fehlendes Bild: klarer Hinweis statt kaputtem Symbol
document.addEventListener('error', e => {
  const im = e.target;
  if (im.tagName !== 'IMG' || im.classList.contains('logo-av') || im.dataset.noMiss) return;
  const d = document.createElement('div'); d.className = 'imgmiss';
  d.textContent = '🖼 Bild fehlt: ' + decodeURIComponent((im.getAttribute('src') || '').split('/').pop());
  im.replaceWith(d);
}, true);
export const BADGES = {};
fetch('/api/badges').then(r => r.json()).then(b => Object.assign(BADGES, b)).catch(() => { });
export function avatarHTML(av) {
  const t = String(av || '').startsWith('t:') && TEAM_BY_ID[av.slice(2)];
  if (!t) return esc(av || '🦊');
  if (BADGES[t[0]]) return `<img class="logo-av" src="${esc(BADGES[t[0]])}/small" onerror="this.onerror=null;this.src='${esc(BADGES[t[0]])}'" alt="${esc(t[2])}" title="${esc(t[2])}">`;
  const [, abbr, name, c1, c2, tc = '#fff'] = t;
  return `<span class="badge" title="${esc(name)}" style="--c1:${c1};--c2:${c2};color:${tc}"><b style="font-size:${abbr.length > 3 ? .3 : .38}em">${esc(abbr)}</b></span>`;
}
export const avatarName = av => { const t = String(av || '').startsWith('t:') && TEAM_BY_ID[av.slice(2)]; return t ? t[2] : (ANIMALS.find(a => a[0] === av)?.[1] || ''); };
export const shape = i => `<svg class="shape" viewBox="0 0 24 24">${SHAPES[i % 6]}</svg>`;
export const LOGO = `<span class="logo"><svg viewBox="0 0 24 24" style="fill:var(--accent)">${SHAPES[0]}</svg>Blitz<b>quiz</b></span>`;
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (s, el = document) => el.querySelector(s);
export const TYPES = {
  quiz: { name: 'Quiz', icon: '🔤', desc: '2–6 Antworten, eine oder mehrere richtig' },
  tf: { name: 'Wahr / Falsch', icon: '⚖️', desc: 'Zwei Felder, schnell entschieden' },
  type: { name: 'Antwort tippen', icon: '⌨️', desc: 'Freitext, kleine Tippfehler zählen trotzdem' },
  slider: { name: 'Schätz-Regler', icon: '🎚️', desc: 'Zahl schätzen, nah dran gibt Teilpunkte' },
  order: { name: 'Reihenfolge', icon: '🔢', desc: 'Elemente in die richtige Ordnung bringen' },
  pin: { name: 'Pin aufs Bild', icon: '📍', desc: 'Auf die richtige Stelle im Bild tippen' },
  poll: { name: 'Umfrage', icon: '📊', desc: 'Meinung abfragen, keine Punkte' },
};

export const CATS = { me: '🙋 Rafael-Frage', friend: '👥 Freundes-Frage', random: '🎲 Random Shit' };
export const CAT_COLORS = { friend: '#00c2a8', me: '#9b5cff', random: '#ff7a1a' };
// Farbschleier im Hintergrund je nach Kategorie (weicher Übergang)
export function tint(cat) {
  let t = document.getElementById('tint');
  if (!t) {
    t = document.createElement('div'); t.id = 'tint';
    t.style.cssText = 'position:fixed;inset:0;z-index:-1;pointer-events:none;opacity:0;transition:opacity 1.4s ease, background 1.4s ease';
    document.body.prepend(t);
  }
  document.body.dataset.cat = cat && CAT_GRAD[cat] ? cat : '';
  if (cat && CAT_GRAD[cat]) {
    const [a, b] = CAT_GRAD[cat];
    t.style.background = `${CAT_PATTERN[cat]}, radial-gradient(70% 60% at 20% 20%, ${a}, transparent 70%), radial-gradient(60% 60% at 85% 85%, ${b}, transparent 70%), linear-gradient(135deg, ${a}cc, ${b}cc)`;
    t.style.opacity = 1;
  }
  else t.style.opacity = 0;
}
// Kräftiger Hintergrund je Kategorie (zwei Farben)
// Jede Kategorie hat ihr eigenes Muster: Freunde Punkte, Rafael Neon-Streifen, Random Comic-Karos
const CAT_PATTERN = {
  friend: 'radial-gradient(circle at 12px 12px, #ffffff26 4px, transparent 5px) 0 0/44px 44px',
  me: 'repeating-linear-gradient(135deg, #ffffff12 0 16px, transparent 16px 44px)',
  random: 'conic-gradient(#00000018 25%, transparent 0 50%, #00000018 0 75%, transparent 0) 0 0/70px 70px',
};
export const CAT_GRAD = { friend: ['#00c9a7', '#0b5ed7'], me: ['#9b5cff', '#e0338a'], random: ['#ff7a1a', '#d4245a'] };

// Verzierung passend zum Thema: Team-Logos («t:yb»), Liga-Logos («L:bl») oder Emojis, schweben am Rand
export function decoItem(d) {
  const url = d.startsWith('t:') ? BADGES[d.slice(2)] : d.startsWith('L:') ? BADGES[d] : null;
  if (url) return `<img src="${esc(url)}/small" data-no-miss="1" onerror="this.onerror=null;this.src='${esc(url)}'" alt="">`;
  if (/^(\/|https?:)/.test(d)) return `<img src="${esc(d)}" data-no-miss="1" alt="" loading="eager">`; // eigenes Bild / Foto
  return /^[tL]:/.test(d) ? '' : esc(d);
}
// Bild in einer Antwortkachel: Logo (rund) oder Foto (grösser, eckig)
export function optPic(src) {
  const inner = src ? decoItem(src) : '';
  if (!inner) return '';
  const photo = /^(\/|https?:)/.test(src);
  return `<i class="tlogo${photo ? ' pic' + (/sprites|\.svg|\.png$/i.test(src) ? ' fit' : '') : ''}">${inner}</i>`;
}
const SPOTS = [[5, 22], [93, 18], [4, 60], [94, 56], [11, 88], [87, 88], [28, 7], [70, 7], [50, 94],
  [16, 8], [83, 8], [3, 40], [96, 37], [4, 80], [95, 76], [31, 95], [69, 95], [14, 50], [86, 47]];
export function deco(list, dim) {
  let d = document.getElementById('deco');
  if (!d) { d = document.createElement('div'); d.id = 'deco'; document.body.append(d); }
  const items = (list || []).filter(x => decoItem(x));
  const sig = items.join('|');
  if (d.dataset.sig !== sig) {
    d.dataset.sig = sig;
    // wenige Verzierungen: 9 Plätze; viele Logos (z. B. alle Bundesliga-Klubs): alle Plätze, dafür kleiner
    const spots = items.length > 9 ? SPOTS : SPOTS.slice(0, 9);
    d.classList.toggle('many', items.length > 9);
    d.innerHTML = items.length ? spots.map(([x, y], i) => `<span class="di" style="left:${x}%;top:${y}%;animation-delay:${-i * 1.7}s;--r:${(i % 2 ? 1 : -1) * (5 + i * 2)}deg">${decoItem(items[i % items.length])}</span>`).join('') : '';
  }
  d.classList.toggle('on', items.length > 0); d.classList.toggle('dim', !!dim);
}

export function connect(onMsg, onOpen) {
  let ws, closed = false;
  const api = { send: o => ws?.readyState === 1 && ws.send(JSON.stringify(o)), close() { closed = true; ws?.close(); } };
  const open = () => {
    ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
    ws.onopen = () => onOpen?.(api);
    ws.onmessage = e => onMsg(JSON.parse(e.data), api);
    ws.onclose = () => { if (!closed) setTimeout(open, 1200); };
  };
  open();
  return api;
}

export function toast(msg) {
  const d = document.createElement('div'); d.className = 'toast pop'; d.textContent = msg;
  document.body.append(d); setTimeout(() => d.remove(), 2600);
}

// ---------- Sound (alles per WebAudio erzeugt, eigene Melodien) ----------
const params = new URLSearchParams(location.search);
export const Sound = {
  ctx: null, muted: params.has('manual') || localStorage.bqMuted === '1', loopTimer: null, loopName: '',
  init() { if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)(); if (this.ctx.state === 'suspended') this.ctx.resume(); },
  tone(f, t0, dur, type = 'square', vol = .06) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = f; o.connect(g); g.connect(this.out());
    const t = c.currentTime + t0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.start(t); o.stop(t + dur + .02);
  },
  seq(notes, step, type, vol) { notes.forEach((n, i) => n && this.tone(440 * 2 ** ((n - 69) / 12), i * step, step * .9, type, vol)); },
  fx(name) {
    if (this.muted) return; this.init();
    const s = {
      join: () => this.seq([76, 83], .07, 'triangle', .08),
      tick: () => this.tone(1200, 0, .04, 'square', .03),
      go: () => this.seq([60, 64, 67, 72], .08, 'square', .06),
      lock: () => this.seq([79], .08, 'triangle', .09),
      right: () => this.seq([72, 76, 79, 84], .09, 'triangle', .1),
      wrong: () => this.seq([55, 50], .16, 'sawtooth', .05),
      gong: () => { this.tone(110, 0, 1.4, 'sine', .25); this.tone(220, 0, 1, 'triangle', .08); },
      drum: () => { for (let i = 0; i < 18; i++) this.tone(90 + Math.random() * 30, i * .07, .06, 'square', .05); },
      fanfare: () => this.seq([67, 0, 67, 72, 0, 76, 79, 0, 84, 84, 84], .11, 'square', .07),
    }[name]; s?.();
  },
  // Hintergrundmusik: eigene Loops mit Schlagzeug, Bass, Akkorden und Melodie (Ablauf wie bei Quiz-Shows:
  // Lobby-Song bis zum Start, leise Spannung beim Lesen, Groove beim Antworten, schneller in den letzten 5 s,
  // Gong bei Zeitende, lockerer Groove bei der Rangliste, Trommelwirbel + Siegermusik am Schluss)
  loop(name) {
    this.stopLoop(); this.loopName = name; if (this.muted) return; this.init();
    const s = SONGS[name]; if (!s) return;
    const c = this.ctx; let step = 0, next = c.currentTime + .06;
    const dt = 60 / s.bpm / 4;
    const sched = () => {
      if (this.muted) return;
      while (next < c.currentTime + .15) { if (next > c.currentTime - .05) playStep(this, s, step, next - c.currentTime); next += dt; step = (step + 1) % s.len; }
    };
    sched(); this.loopTimer = setInterval(sched, 25);
  },
  stopLoop() { clearInterval(this.loopTimer); this.loopTimer = null; },
  out() {
    // gemeinsamer Ausgang mit Kompressor, damit nichts übersteuert
    if (!this.master) { const c = this.ctx; this.master = c.createGain(); this.master.gain.value = .9; const k = c.createDynamicsCompressor(); this.master.connect(k); k.connect(c.destination); }
    return this.master;
  },
  noise() {
    if (!this.nbuf) { const c = this.ctx, b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.nbuf = b; }
    return this.nbuf;
  },
  drum(kind, t0, vol = 1) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const c = this.ctx, t = c.currentTime + t0, g = c.createGain(); g.connect(this.out());
    if (kind === 'k') {
      const o = c.createOscillator(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + .14);
      g.gain.setValueAtTime(.55 * vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .3); o.connect(g); o.start(t); o.stop(t + .32); return;
    }
    const n = c.createBufferSource(); n.buffer = this.noise(); const f = c.createBiquadFilter();
    f.type = 'highpass'; f.frequency.value = kind === 'h' ? 7000 : kind === 'o' ? 6000 : 1400; n.connect(f); f.connect(g);
    const len = kind === 'h' ? .035 : kind === 'o' ? .18 : .16, v = (kind === 'h' ? .07 : kind === 'o' ? .06 : .22) * vol;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); n.start(t, Math.random() * .5); n.stop(t + len + .02);
    if (kind === 's') { const o = c.createOscillator(), g2 = c.createGain(); o.type = 'triangle'; o.frequency.value = 185; g2.gain.setValueAtTime(.12 * vol, t); g2.gain.exponentialRampToValueAtTime(.001, t + .1); o.connect(g2); g2.connect(this.out()); o.start(t); o.stop(t + .12); }
  },
  note(m, t0, dur, type, vol, cutoff) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const c = this.ctx, t = c.currentTime + t0, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = 440 * 2 ** ((m - 69) / 12);
    let last = o; if (cutoff) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff; o.connect(f); last = f; }
    last.connect(g); g.connect(this.out());
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.02, dur / 3)); g.gain.setValueAtTime(vol, t + dur * .6); g.gain.exponentialRampToValueAtTime(.0005, t + dur);
    o.start(t); o.stop(t + dur + .02);
  },
  // Browser erlauben Ton erst nach der ersten Berührung: dann Audio freischalten und laufende Musik neu starten
  unlock() {
    const go = () => {
      if (this.muted) return;
      const was = this.ctx?.state === 'running';
      this.init();
      if (!was && this.loopName && this.loopTimer) this.ctx.resume().then(() => this.loop(this.loopName));
    };
    ['pointerdown', 'keydown', 'touchend'].forEach(ev => addEventListener(ev, go, { capture: true }));
  },
  button() {
    const b = document.createElement('button'); b.className = 'sound-btn'; b.title = 'Ton an/aus';
    const upd = () => b.textContent = this.muted ? '🔇' : '🔊'; upd();
    b.onclick = () => { this.muted = !this.muted; localStorage.bqMuted = this.muted ? '1' : '0'; upd(); if (this.muted) this.stopLoop(); else { this.init(); if (this.loopName) this.loop(this.loopName); } };
    document.body.append(b);
  },
};
Sound.unlock();

// ---------- Eigene Songs (Schrittsequenzer, 16 Schritte pro Takt) ----------
// drums: k Kick, s Snare, h Hi-Hat, o offene Hi-Hat | bass: R Grundton, O Oktave, F Quinte | stab/arp: x = Anschlag
// mel: pro Takt 8 Achtelnoten (MIDI, 0 = Pause)
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const chordOf = n => { const r = PC[n[0]] + (n[1] === '#' ? 1 : 0), minor = /m$/.test(n); const t = [r, r + (minor ? 3 : 4), r + 7].map(x => 57 + ((x - 57) % 12 + 12) % 12); return { bass: 36 + r, tones: t.sort((a, b) => a - b) }; };
const SONGS = {
  lobby: {
    bpm: 124, bars: 8, chords: ['C', 'G', 'Am', 'F', 'C', 'G', 'Am', 'G'],
    drums: { k: 'x...x...x...x...', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', o: '..x...x...x...x.' },
    fill: { s: '....x.......xxxx', k: 'x...x...x.x.x...' },
    bass: 'R..RO.R.R..RO.RF', stab: '..x...x...x...x.',
    mel: [[72, 0, 76, 79, 0, 76, 74, 72], [74, 0, 71, 74, 0, 79, 77, 74], [76, 0, 72, 76, 0, 81, 79, 76], [77, 76, 74, 72, 0, 0, 69, 71],
          [72, 0, 76, 79, 0, 84, 83, 79], [81, 0, 79, 77, 0, 74, 71, 74], [72, 0, 76, 81, 79, 76, 72, 76], [74, 0, 71, 0, 79, 0, 83, 0]],
  },
  read: { bpm: 96, bars: 2, chords: ['Am', 'F'], pad: true, drums: { h: '....x.......x...' }, arp: 'x...x...x...x...', soft: true },
  think: {
    bpm: 118, bars: 4, chords: ['Am', 'Am', 'F', 'E'], pad: true,
    drums: { k: 'x.....x...x.....', s: '....x.......x...', h: 'xxxxxxxxxxxxxxxx' },
    bass: 'R.R.R.R.R.R.R.RO', arp: 'x.xxx.xxx.xxx.xx',
  },
  hurry: {
    bpm: 146, bars: 4, chords: ['Am', 'Am', 'F', 'E'], pad: true, up: 12,
    drums: { k: 'x...x...x...x...', s: '....x..x....x.xx', h: 'xxxxxxxxxxxxxxxx', o: '..x...x...x...x.' },
    bass: 'RRRRRRRRRRRRRRRO', arp: 'xxxxxxxxxxxxxxxx',
  },
  board: {
    bpm: 108, bars: 4, chords: ['C', 'Am', 'F', 'G'], pad: true,
    drums: { k: 'x.......x.x.....', s: '....x.......x...', h: '..x...x...x...x.' },
    bass: 'R..R..R.R...F...', stab: '..x...x...x...x.',
  },
  win: {
    bpm: 128, bars: 4, chords: ['C', 'F', 'G', 'C'],
    drums: { k: 'x...x...x...x...', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', o: '..x...x...x...x.' },
    fill: { s: '....x...x.x.xxxx' },
    bass: 'R.OR.OR.R.OR.OR.', stab: '..x...x...x...x.',
    mel: [[72, 72, 76, 79, 0, 79, 76, 79], [77, 77, 81, 84, 0, 81, 77, 81], [79, 79, 83, 86, 0, 83, 79, 83], [84, 0, 79, 0, 76, 0, 72, 0]],
  },
};
for (const s of Object.values(SONGS)) { s.len = s.bars * 16; s.ch = s.chords.map(chordOf); }

function playStep(S, s, i, t) {
  const bar = Math.floor(i / 16), st = i % 16, ch = s.ch[bar % s.ch.length], dt = 60 / s.bpm / 4, last = bar === s.bars - 1;
  for (const k in s.drums) { const p = (last && s.fill?.[k]) || s.drums[k]; if (p[st] === 'x') S.drum(k, t, s.soft ? .5 : 1); }
  const b = s.bass?.[st]; if (b && b !== '.') S.note(ch.bass + (b === 'O' ? 12 : b === 'F' ? 7 : 0), t, dt * 1.7, 'sawtooth', .13, 520);
  if (s.pad && st === 0) ch.tones.forEach(m => S.note(m, t, dt * 16, 'triangle', s.soft ? .03 : .022));
  if (s.stab?.[st] === 'x') ch.tones.forEach(m => S.note(m + 12, t, dt * 1.4, 'square', .018, 2200));
  if (s.arp?.[st] === 'x') S.note(ch.tones[[0, 1, 2, 1][st % 4]] + 12 + (s.up || 0), t, dt * .9, 'triangle', s.soft ? .04 : .05);
  if (s.mel && st % 2 === 0) { const m = s.mel[bar % s.mel.length][st / 2]; if (m) { S.note(m, t, dt * 1.8, 'square', .04, 3200); S.note(m + 12, t, dt * 1.5, 'triangle', .02); } }
}

export function confetti(ms = 4000) {
  const c = document.createElement('canvas'); c.className = 'confetti'; document.body.append(c);
  const x = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight;
  const cols = ['#ff5a5f', '#00b8a9', '#ffb400', '#7b5cff', '#3a86ff', '#8ac926', '#ffd23f'];
  const P = Array.from({ length: 180 }, () => ({ x: Math.random() * c.width, y: -Math.random() * c.height, vx: (Math.random() - .5) * 3, vy: 2 + Math.random() * 4, r: Math.random() * 6.28, vr: (Math.random() - .5) * .3, s: 6 + Math.random() * 8, c: cols[Math.random() * cols.length | 0] }));
  const end = performance.now() + ms;
  (function f(now) {
    x.clearRect(0, 0, c.width, c.height);
    for (const p of P) {
      p.x += p.vx; p.y += p.vy; p.r += p.vr; if (p.y > c.height && now < end) { p.y = -10; p.x = Math.random() * c.width; }
      x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore();
    }
    if (now < end + 3000) requestAnimationFrame(f); else c.remove();
  })(performance.now());
}

export function ring(el, total, remaining) {
  // Countdown-Ring; gibt Stop-Funktion zurück
  el.innerHTML = `<div class="ring"><svg viewBox="0 0 100 100"><circle class="bgc" cx="50" cy="50" r="44"/><circle class="fg" cx="50" cy="50" r="44" stroke-dasharray="276.5"/></svg><span></span></div>`;
  const fg = el.querySelector('.fg'), sp = el.querySelector('span'), r = el.querySelector('.ring');
  const end = performance.now() + remaining; let last = -1, raf;
  const f = now => {
    const left = Math.max(0, end - now), sec = Math.ceil(left / 1000);
    fg.style.strokeDashoffset = 276.5 * (1 - left / (total * 1000));
    if (sec !== last) { last = sec; sp.textContent = sec; r.classList.toggle('warn', sec <= 5); if (sec <= 5 && sec > 0) Sound.fx('tick'); }
    if (left > 0) raf = requestAnimationFrame(f);
  };
  raf = requestAnimationFrame(f);
  return () => cancelAnimationFrame(raf);
}
