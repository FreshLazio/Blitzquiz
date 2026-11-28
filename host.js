import { shape, SHAPES, LOGO, esc, avatarHTML, CATS, CAT_COLORS, tint, $, connect, toast, Sound, confetti, ring, TYPES, adminKey, askKey, deco, optPic } from '/common.js';

const app = $('#app'), ctrl = $('#ctrl');
const params = new URLSearchParams(location.search);
const quizId = params.get('quiz');
if (!quizId) location.href = '/studio';
let st = null, key = '', stopRing = null, ytPlayer = null, sess = JSON.parse(sessionStorage['bqHost_' + quizId] || 'null');

const net = connect(onMsg, api => {
  // Schlüssel immer mitschicken: ist das alte Spiel weg (Server-Neustart), entsteht sonst eine Schleife
  api.send({ t: 'host', quiz: quizId, admin: adminKey(), ...(sess ? { pin: sess.pin, key: sess.key } : {}) });
});

function onMsg(m) {
  if (m.t === 'error' && m.auth) { sessionStorage.removeItem('bqHost_' + quizId); if (askKey()) return location.reload(); }
  if (m.t === 'error') { app.innerHTML = `<div class="titlecard"><div class="card"><h2>${esc(m.msg)}</h2><a class="btn" href="/studio">Zum Studio</a></div></div>`; return; }
  if (m.t === 'hosted') { sess = { pin: m.pin, key: m.key }; sessionStorage['bqHost_' + quizId] = JSON.stringify(sess); return; }
  if (m.t === 'react') return flyReact(m.e, m.name);
  if (m.t === 'state') { st = m; st._recv = Date.now(); render(); }
}
const left = () => Math.max(0, (st.remaining || 0) - (Date.now() - st._recv));

const act = (a, extra) => { Sound.init(); net.send({ t: 'act', a, ...extra }); };
const optColor = (q, i) => q.type === 'tf' ? (i ? 0 : 1) : i;
const optShape = (q, i) => q.type === 'tf' ? (i ? 3 : 1) : i;

function flyReact(e, name) {
  const d = document.createElement('div'); d.className = 'react-fly';
  d.style.left = 5 + Math.random() * 90 + 'vw'; d.style.setProperty('--dx', (Math.random() - .5) * 120 + 'px');
  d.innerHTML = `${esc(e)}<small>${esc(name)}</small>`;
  document.body.append(d); setTimeout(() => d.remove(), 3300);
}

function buttons(list) {
  ctrl.innerHTML = list.map((b, i) => `<button class="btn ${b.cls || ''}" data-i="${i}">${b.t}</button>`).join('');
  ctrl.querySelectorAll('button').forEach(el => el.onclick = () => list[+el.dataset.i].f());
}

addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') { e.preventDefault(); ctrl.querySelector('.btn:not(.ghost)')?.click(); }
});

function render() {
  const s = st;
  const k = `${s.phase}|${s.qi}`;
  const same = k === key; key = k;
  if (s.phase === 'lobby') return lobby(same);
  if (same) {
    if (s.phase === 'answer') { const a = $('#answered'); if (a) a.textContent = s.answered; }
    return;
  }
  stopRing?.(); stopRing = null;
  const view = { intro, ready, media, answer, unveil, reveal, board, final }[s.phase];
  const inQ = ['intro', 'ready', 'media', 'answer', 'unveil', 'reveal'].includes(s.phase);
  tint(inQ ? s.question?.cat : null);
  deco(inQ ? s.question?.deco : null, s.phase === 'answer' || s.phase === 'reveal' || s.phase === 'media');
  // weicher Szenenwechsel: ausblenden, neu aufbauen, einblenden
  ctrl.innerHTML = '';
  app.classList.remove('scene-in'); app.classList.add('scene-out');
  const myKey = key;
  setTimeout(() => {
    if (key !== myKey) return;
    destroyYt();
    view?.();
    app.classList.remove('scene-out'); void app.offsetWidth; app.classList.add('scene-in');
  }, 420);
}

const FUN = ['💩', '🦆', '🧀', '🛸', '🥔', '🦐', '🐌', '🪿', '🧦', '🍌'];
function intro() {
  const q = st.question;
  Sound.stopLoop(); Sound.fx('go');
  const pic = q.photo
    ? `<div class="polaroid"><img src="${esc(q.photo)}"></div>`
    : `<div class="polaroid fun"><span>${FUN[Math.random() * FUN.length | 0]}</span></div>`;
  app.innerHTML = `<div class="intro">${pic}
    <div class="intro-txt">${q.cat ? `<div class="catchip" style="background:${CAT_COLORS[q.cat]};color:#fff">${CATS[q.cat]}</div>` : ''}
      <div class="num">Frage ${q.num} von ${q.total}</div>
      <h1>${q.who ? `Jetzt geht's um <span style="color:${CAT_COLORS[q.cat] || 'var(--accent)'}">${esc(q.who)}</span>` : 'Jetzt kommt irgendwas Random'}</h1></div></div>`;
  buttons([{ t: 'Weiter ▶', f: () => act('next') }]);
}

// ---------- Lobby ----------
function lobby(same) {
  const s = st;
  if (!same) {
    tint(null);
    Sound.loop('lobby');
    const url = s.join.replace(/^https?:\/\//, '');
    app.innerHTML = `
      <div class="joinbar slide-up"><div class="how">Mitspielen auf<b>${esc(url)}</b></div><div class="pin">Spiel-PIN:<b>${s.pin.slice(0, 3)} ${s.pin.slice(3)}</b></div></div>
      <div class="lobbybar"><span class="count">👤 <span id="pc">0</span></span>${LOGO}<span class="count" id="lk"></span></div>
      <div class="players" id="pls"></div>
      <p style="text-align:center;color:#aab;margin:0 0 18px">«${esc(s.title)}» · ${s.total} Fragen · Klick auf einen Namen entfernt die Person</p>`;
  }
  $('#pc').textContent = s.players.length;
  $('#lk').textContent = s.locked ? '🔒 gesperrt' : '🔓 offen';
  const box = $('#pls');
  const have = new Set([...box.children].map(c => c.dataset.id));
  const now = new Set(s.players.map(p => p.id));
  [...box.children].forEach(c => { if (!now.has(c.dataset.id)) c.remove(); });
  for (const p of s.players) {
    let el = box.querySelector(`[data-id="${p.id}"]`);
    if (!have.has(p.id)) {
      el = document.createElement('div'); el.className = 'pl'; el.dataset.id = p.id; el.innerHTML = `${avatarHTML(p.avatar)} ${esc(p.name)}`;
      el.onclick = () => confirm(`${p.name} entfernen?`) && act('kick', { id: p.id });
      box.append(el); Sound.fx('join');
    }
    el.classList.toggle('off', !p.on);
  }
  if (!s.players.length && !box.children.length) box.innerHTML = '<p style="color:#aab;font-size:22px" class="wait">Warte auf Mitspielende …</p>';
  else box.querySelector('.wait')?.remove();
  buttons([
    { t: s.locked ? '🔓 Öffnen' : '🔒 Sperren', cls: 'ghost', f: () => act('lock') },
    { t: 'Start ▶', cls: 'big', f: () => s.players.length ? act('start') : toast('Noch niemand beigetreten.') },
  ]);
}

// ---------- Frage-Ablauf ----------
function ready() {
  const q = st.question;
  Sound.fx('go'); Sound.loop('read');
  app.innerHTML = `<div class="ready">${q.cat ? `<div class="catchip pop">${CATS[q.cat]}</div>` : ''}<div class="num">Frage ${q.num} von ${q.total} · ${TYPES[q.type].icon} ${TYPES[q.type].name}${q.points === 2 ? ' · ⚡⚡ Doppelte Punkte' : ''}</div>
    <h1 class="pop">${esc(q.text)}</h1></div>`;
  const vid = q.media?.src && q.media.when === 'before' && q.type !== 'pin';
  buttons([{ t: vid ? (q.media.kind === 'image' ? 'Bild zeigen ▶' : 'Video zeigen ▶') : 'Antworten zeigen ▶', f: () => act('next') }]);
}

function mediaEl(m, onEnd) {
  if (!m?.src) return '';
  if (m.kind === 'image') return `<img src="${esc(m.src)}">`;
  if (m.kind === 'video') {
    setTimeout(() => {
      const v = $('#vid'); if (!v) return;
      v.currentTime = m.start || 0;
      if (params.has('manual')) v.muted = true; // Testmodus: stumm
      v.play().catch(() => { v.muted = true; v.play(); toast('Video ohne Ton gestartet (Browser-Regel). Klick aufs Video für Ton.'); });
      v.ontimeupdate = () => { if (m.end && v.currentTime >= m.end) { v.pause(); onEnd?.(); } };
      v.onended = () => onEnd?.();
    }, 30);
    return `<video id="vid" src="${esc(m.src)}" playsinline controls onclick="this.muted=false"></video>`;
  }
  if (m.kind === 'youtube') { setTimeout(() => makeYt(m, onEnd), 30); return `<div class="yt"><div id="ytp"></div></div>`; }
  return '';
}

let ytReady = null;
function loadYtApi() {
  if (ytReady) return ytReady;
  ytReady = new Promise(ok => {
    if (window.YT?.Player) return ok();
    window.onYouTubeIframeAPIReady = ok;
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; document.head.append(s);
  });
  return ytReady;
}
async function makeYt(m, onEnd) {
  await loadYtApi();
  if (!$('#ytp')) return;
  ytPlayer = new YT.Player('ytp', {
    videoId: m.src, host: 'https://www.youtube-nocookie.com',
    playerVars: { autoplay: 1, start: m.start || 0, ...(m.end ? { end: m.end } : {}), rel: 0, modestbranding: 1, playsinline: 1 },
    events: { onReady: e => { if (params.has('manual')) e.target.mute(); e.target.playVideo(); }, onStateChange: e => { if (e.data === 0) onEnd?.(); } },
  });
}
function destroyYt() { try { ytPlayer?.destroy(); } catch { } ytPlayer = null; }

function media() {
  const q = st.question;
  Sound.stopLoop();
  let done = false;
  const finish = () => { if (!done) { done = true; act('mediaDone'); } };
  app.innerHTML = `<div class="qhead slide-up">${esc(q.text)}</div><div class="stage" style="grid-template-columns:1fr"><div class="mid">${mediaEl(q.media, finish)}</div></div>`;
  if (q.media.kind === 'image') setTimeout(() => { }, 0);
  buttons([{ t: 'Zu den Antworten ▶', f: finish }]);
}

// Team-/Liga-Logo in einer Antwortkachel (q.logos aus dem Quiz: «t:bay», «L:bl» …)
const logoOf = (q, i) => optPic(q.logos?.[i]);
function answerArea(q) {
  if (q.type === 'quiz' || q.type === 'poll' || q.type === 'tf') {
    return `<div class="tiles${q.bigPics ? ' big' : ''}">${q.options.map((t, i) => `<div class="tile ans${optColor(q, i)}">${shape(optShape(q, i))}${logoOf(q, i)}<span>${esc(t)}</span></div>`).join('')}</div>`;
  }
  const hint = { type: '⌨️ Tippt die Antwort auf dem Handy ein!', slider: `🎚️ Schätzt mit dem Regler (${q.min}–${q.max}${q.unit ? ' ' + esc(q.unit) : ''})`, order: '🔢 Bringt die Elemente auf dem Handy in die richtige Reihenfolge!', pin: '📍 Setzt den Pin auf dem Handy an die richtige Stelle!' }[q.type];
  let extra = '';
  if (q.type === 'order') extra = `<div class="tiles${q.bigPics ? ' big ord' : ''}" style="grid-template-columns:repeat(${Math.min(3, q.items.length)},1fr);--ar:4/3">${q.items.map((it, i) => `<div class="tile ans${i % 6}">${shape(i)}${optPic(it.pic)}<span>${esc(it.t)}</span></div>`).join('')}</div>`;
  return `<p style="text-align:center;font-size:28px;font-weight:800;margin:0 0 18px">${hint}</p>${extra}`;
}

let hurryT;
function answer() {
  const q = st.question;
  const m = q.media;
  let center;
  if (q.type === 'pin' && m?.src) center = `<img src="${esc(m.src)}">`;
  else if (m?.src && m.when !== 'before') center = mediaEl(m);
  else if (q.bigPics) center = '';
  else if (m?.src && m.when === 'before' && m.kind === 'image') center = `<img src="${esc(m.src)}">`;
  else if (m?.src && m.when === 'before' && m.kind === 'video') {
    // letztes gezeigtes Bild des Videos als Standbild (statt Leerraum)
    center = `<video id="still" src="${esc(m.src)}" muted playsinline preload="auto"></video>`;
    setTimeout(() => {
      const v = $('#still'); if (!v) return;
      const seek = () => { v.currentTime = m.end ? Math.max(0, m.end - 0.04) : Math.max(0, v.duration - 0.1); };
      v.readyState >= 1 ? seek() : v.addEventListener('loadedmetadata', seek, { once: true });
    }, 30);
  }
  else center = ['quiz', 'tf'].includes(q.type) ? `<svg class="bolt" viewBox="0 0 24 24">${SHAPES[0]}</svg>` : `<div class="bigicon">${TYPES[q.type].icon}</div>`;
  const hasVideo = m?.src && m.when !== 'before' && m.kind !== 'image';
  clearTimeout(hurryT);
  if (!hasVideo) {
    Sound.loop('think');
    // letzte 5 Sekunden: Musik wird schneller
    hurryT = setTimeout(() => { if (st.phase === 'answer' && Sound.loopName === 'think') Sound.loop('hurry'); }, Math.max(0, left() - 5000));
  } else Sound.stopLoop();
  app.innerHTML = `<div class="qhead">${esc(q.text)}${q.multi ? '<div style="font-size:16px;color:var(--muted)">Mehrere Antworten möglich</div>' : ''}</div>
    <div class="stage${q.bigPics ? ' slim' : ''}"><div id="ring" style="display:grid;place-items:center"></div><div class="mid">${center}</div><div class="stat"><b id="answered">${st.answered}</b>Antworten</div></div>
    ${answerArea(q)}`;
  stopRing = ring($('#ring'), q.time, left());
  buttons([{ t: 'Beenden ⏹', cls: 'ghost', f: () => act('skip') }]);
}

// Leiste unten: wer was geantwortet hat und wie viele Punkte es gab
function peopleStrip(s, q) {
  if (!s.people?.length) return '';
  const cls = p => p.none ? 'none' : q.type === 'poll' ? 'poll' : p.ok ? 'ok' : p.part ? 'part' : 'bad';
  const mark = p => p.none ? '–' : q.type === 'poll' ? '' : p.pts ? '+' + p.pts : '✘';
  return `<div class="people">${s.people.map((p, i) => `<div class="pp ${cls(p)}" style="animation-delay:${700 + i * 80}ms">
    <span class="av">${avatarHTML(p.avatar)}</span><span class="pn"><b>${esc(p.name)}</b><small>${p.none ? 'keine Antwort' : esc(p.v) || (p.ok ? 'getroffen' : 'daneben')}</small></span><span class="pts">${mark(p)}</span></div>`).join('')}</div>`;
}

// Alle haben abgestimmt: zuerst das echte, unverdeckte Bild, dann (Host drückt) die Auflösung mit Punkten
function unveil() {
  clearTimeout(hurryT); Sound.stopLoop();
  const isVid = /\.(mp4|webm|mov)$/i.test(st.unveil || '');
  if (!isVid) Sound.fx('drum');
  app.innerHTML = `<div class="qhead">${esc(st.question.text)}</div>
    <div class="unveil"><div class="sol-lab">${isVid ? '🎬 So ging es weiter' : '📸 Das echte Bild'}</div>${isVid
      ? `<video class="pop" src="${esc(st.unveil)}" playsinline autoplay ${new URLSearchParams(location.search).has('manual') ? 'muted' : ''}></video>`
      : `<img class="pop" src="${esc(st.unveil)}" alt="">`}</div>`;
  buttons([{ t: 'Auflösung ▶', f: () => act('next') }]);
}

function voters(q, s, i) {
  document.querySelector('.voters')?.remove();
  const list = s.people.filter(p => !p.none && (Array.isArray(p.raw) ? p.raw : [p.raw]).includes(i));
  const ok = q.type !== 'poll' && s.correct.includes(i);
  const box = document.createElement('div');
  box.className = 'voters';
  box.innerHTML = `<div class="vbox pop"><div class="vhead ans${optColor(q, i)}">${shape(optShape(q, i))}${logoOf(q, i)}<b>${esc(q.options[i])}</b>${q.type === 'poll' ? '' : `<span>${ok ? '✔ richtig' : '✘ falsch'}</span>`}</div>
    <div class="vlist">${list.map(p => `<div class="vp ${q.type === 'poll' ? '' : p.ok ? 'ok' : 'bad'}"><span class="av">${avatarHTML(p.avatar)}</span><b>${esc(p.name)}</b><small>${p.pts ? '+' + p.pts : ''}</small></div>`).join('') || '<p style="opacity:.7;text-align:center">Niemand hat das gewählt.</p>'}</div>
    <p class="vclose">Klick zum Schliessen</p></div>`;
  box.onclick = () => box.remove();
  document.body.append(box);
}

function reveal() {
  const q = st.question, s = st.stats;
  Sound.stopLoop(); Sound.fx('gong');
  let body = '';
  if (q.type === 'quiz' || q.type === 'poll' || q.type === 'tf') {
    const max = Math.max(1, ...s.counts);
    body = `<div class="chart">${s.counts.map((n, i) => `<div class="col ${q.type !== 'poll' && !s.correct.includes(i) ? 'dim' : ''}"><div class="lab">${q.type !== 'poll' && s.correct.includes(i) ? '✔' : ''} ${n}</div><div class="b ans${optColor(q, i)}" data-h="${n / max * 100}"></div><div class="lab">${shape(optShape(q, i))}${logoOf(q, i)}</div><div style="font-size:15px;font-weight:700;text-align:center;max-width:130px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(q.options[i])}</div></div>`).join('')}</div>`;
  } else if (q.type === 'type') {
    body = `<div class="solve"><div class="sol-lab">✔ Richtige Antwort</div><div class="sol-big">${esc(s.accept[0] || '')}</div>
      ${s.accept.length > 1 ? `<div class="sol-also">zählt auch: ${esc(s.accept.slice(1).join(' · '))}</div>` : ''}
      <div class="tags" style="margin-top:14px">${s.top.map(t => `<span class="${t.correct ? 'ok' : ''}">${esc(t.text)}<i>×${t.n}</i></span>`).join('') || '<span>Keine Antworten</span>'}</div></div>`;
  } else if (q.type === 'slider') {
    const pos = v => Math.max(0, Math.min(100, ((v - s.min) / (s.max - s.min || 1)) * 100));
    const marks = s.people.filter(p => !p.none).map(p => ({ ...p, x: pos(+p.raw) })).sort((a, b) => a.x - b.x);
    let lastX = [-99, -99, -99]; // Namen in 3 Etagen, damit sie sich nicht überdecken
    marks.forEach(m => { let lv = lastX.findIndex(x => m.x - x > 9); if (lv < 0) lv = lastX.indexOf(Math.min(...lastX)); m.lv = lv; lastX[lv] = m.x; });
    body = `<div class="solve"><div class="sol-lab">✔ Richtig: <b>${s.correctValue.toLocaleString('de-CH')}${s.unit ? ' ' + esc(s.unit) : ''}</b></div>
      <div class="line"><div class="axis"></div>
      ${s.tolerance ? `<div class="tol" style="left:${pos(s.correctValue - s.tolerance)}%;width:${pos(s.correctValue + s.tolerance) - pos(s.correctValue - s.tolerance)}%"></div>` : ''}
      <div class="cor" style="left:${pos(s.correctValue)}%"></div>
      ${marks.map((m, i) => `<div class="mk ${m.ok ? 'ok' : ''}" style="left:${m.x}%;--lv:${m.lv};animation-delay:${400 + i * 120}ms"><i></i><span>${avatarHTML(m.avatar)} ${esc(m.name)}</span></div>`).join('')}
      <div class="ends"><span>${s.min.toLocaleString('de-CH')}</span><span>${s.max.toLocaleString('de-CH')}</span></div></div></div>`;
  } else if (q.type === 'order') {
    body = `<div class="solve"><div class="sol-lab">✔ Richtige Reihenfolge</div>
      <div class="ordsol">${s.items.map((t, i) => `<div class="os ans${i % 6}" style="animation-delay:${300 + i * 450}ms"><b>${i + 1}</b>${optPic(s.itemPics?.[i])}<span>${esc(t)}</span></div>`).join('')}</div></div>`;
  } else if (q.type === 'pin') {
    const pts = s.people.filter(p => !p.none && p.raw && p.raw.x != null);
    // Ebene exakt über dem Bild (nicht über dem Container), damit Ziel und Pins genau sitzen
    body = `<div style="text-align:center;height:100%;display:grid;place-items:center"><div class="pinres"><img src="${esc(s.image)}" id="pimg"><div class="pov" id="pov"><div class="tgt" id="ptg" style="left:${s.target.x * 100}%;top:${s.target.y * 100}%"></div>
      ${pts.map((p, i) => `<div class="p ${p.ok ? 'ok' : p.part ? 'part' : ''}" style="left:${p.raw.x * 100}%;top:${p.raw.y * 100}%;animation-delay:${500 + i * 150}ms"><small>${esc(p.name)}</small></div>`).join('')}</div></div></div>`;
  }
  const head = q.type === 'poll' ? `${s.answered} Stimmen` : `${s.correctCount} von ${s.answered} richtig`;
  app.innerHTML = `<div class="qhead">${esc(q.text)}</div><p style="text-align:center;font-size:22px;font-weight:800;margin:12px 0 0">${head}</p>
    <div class="stage" style="grid-template-columns:1fr;padding-bottom:10px"><div class="mid">${body}</div></div>${peopleStrip(s, q)}`;
  setTimeout(() => app.querySelectorAll('.b[data-h]').forEach(b => b.style.height = `calc(${b.dataset.h}% - 60px)`), 60);
  // Klick auf einen Balken: wer hat diese Antwort gewählt?
  app.querySelectorAll('.chart .col').forEach((c, i) => { c.style.cursor = 'pointer'; c.title = 'Wer hat das gewählt?'; c.onclick = () => voters(q, s, i); });
  if (q.type !== 'poll' && s.correctCount > 0) setTimeout(() => confetti(1800), 650); // kurzer Jubel, wenn jemand richtig lag
  const img = $('#pimg');
  if (img) {
    const size = () => {
      const o = $('#pov'); if (!o) return;
      Object.assign(o.style, { left: img.offsetLeft + 'px', top: img.offsetTop + 'px', width: img.offsetWidth + 'px', height: img.offsetHeight + 'px' });
      const t = $('#ptg'); t.style.width = t.style.height = s.target.r * 2 * img.offsetWidth + 'px';
    };
    img.complete ? size() : img.onload = size; addEventListener('resize', size);
  }
  const last = st.qi >= st.total - 1;
  buttons([{ t: last ? 'Zum Podest 🏆' : 'Weiter ▶', f: () => act('next') }]);
}

function board() {
  const b = st.board.slice(0, 5);
  app.innerHTML = `<div class="ready" style="align-content:start;padding-top:40px"><h1 style="font-size:52px">Rangliste</h1><div class="list" id="bl"></div></div>`;
  const list = $('#bl');
  // erst in alter Reihenfolge zeigen, dann an neue Position rutschen
  const old = [...b].sort((x, y) => x.prev - y.prev);
  list.innerHTML = old.map(p => `<div class="row" data-id="${p.id}" data-rank="${p.rank}"><span class="rk">${p.prev}</span><span>${avatarHTML(p.avatar)}</span><span class="nm">${esc(p.name)} ${p.streak >= 2 ? `<span style="font-size:16px;color:#ff7a00">🔥${p.streak}</span>` : ''}</span><span class="gain">${p.gain ? '+' + p.gain : ''}</span><span class="arrow">${p.prev > p.rank ? '<span style="color:var(--ok)">▲' + (p.prev - p.rank) + '</span>' : p.prev < p.rank ? '<span style="color:var(--bad)">▼</span>' : ''}</span><span class="sc" data-from="${p.score - (p.gain || 0)}" data-to="${p.score}">${p.score - (p.gain || 0)}</span></div>`).join('');
  const rows = [...list.children];
  const hRow = rows[0]?.offsetHeight + 10 || 70;
  rows.forEach((r, i) => r.style.animationDelay = i * 140 + 'ms');
  setTimeout(() => list.querySelectorAll('.sc').forEach(el => countUp(el, +el.dataset.from, +el.dataset.to)), 900);
  setTimeout(() => {
    rows.forEach((r, oldIdx) => { const p = b.find(x => x.id === r.dataset.id); r.style.transform = `translateY(${(b.indexOf(p) - oldIdx) * hRow}px)`; });
    setTimeout(() => rows.forEach(r => { r.querySelector('.rk').textContent = r.dataset.rank; r.querySelector('.arrow').classList.add('show'); }), 900);
  }, 2200);
  if (b.length) Sound.fx('right');
  setTimeout(() => { if (st.phase === 'board') Sound.loop('board'); }, 600);
  buttons([{ t: 'Nächste Frage ▶', f: () => act('next') }]);
}

function countUp(el, a, b) {
  const t0 = performance.now(), d = 1300;
  const f = now => { const k = Math.min(1, (now - t0) / d); el.textContent = Math.round(a + (b - a) * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}

function final() {
  Sound.stopLoop();
  const b = st.board;
  const top = [b[1], b[0], b[2]];
  app.innerHTML = `<div style="text-align:center;padding-top:24px">${LOGO}<h2 style="margin:6px 0 0">${esc(st.title)}</h2></div>
    <div class="podium">${top.map((p, i) => p ? `<div class="pod p${[2, 1, 3][i]}" data-r="${[2, 1, 3][i]}"><div class="av">${avatarHTML(p.avatar)}</div><div class="nm">${esc(p.name)}</div><div class="sc">${p.score} Punkte</div><div class="blk">${[2, 1, 3][i]}</div></div>` : '<div class="pod" style="width:240px"></div>').join('')}</div>`;
  Sound.fx('drum');
  const show = r => app.querySelector(`.pod[data-r="${r}"]`)?.classList.add('show');
  setTimeout(() => show(3), 1400);
  setTimeout(() => { show(2); Sound.fx('drum'); }, 2800);
  setTimeout(() => { show(1); Sound.fx('fanfare'); confetti(6000); }, 4400);
  setTimeout(() => { if (st.phase === 'final') Sound.loop('win'); }, 5800);
  buttons([
    { t: 'Alle Ergebnisse', cls: 'ghost', f: allResults },
    { t: 'CSV ⬇', cls: 'ghost', f: csv },
    { t: 'Neues Spiel', f: () => { sessionStorage.removeItem('bqHost_' + quizId); location.reload(); } },
  ]);
}

function allResults() {
  const r = st.report;
  const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;background:#000c;z-index:70;display:grid;place-items:center;padding:30px';
  d.innerHTML = `<div class="card" style="max-height:90vh;overflow:auto;max-width:96vw"><h2 style="margin-top:0">Alle Ergebnisse</h2>
    <table style="border-collapse:collapse;font-size:15px"><tr><th style="text-align:left;padding:6px">#</th><th style="text-align:left;padding:6px">Name</th><th style="padding:6px">Total</th>${r.questions.map((_, i) => `<th style="padding:6px">F${i + 1}</th>`).join('')}</tr>
    ${r.rows.map(x => `<tr style="border-top:1px solid #e5e7f2"><td style="padding:6px">${x.rank}</td><td style="padding:6px;font-weight:700">${esc(x.name)}</td><td style="padding:6px;text-align:center;font-weight:800">${x.score}</td>${x.hist.map(h => `<td style="padding:6px;text-align:center;color:${h > 0 ? '#1a9e58' : '#c33'}">${h === '·' ? '·' : h || '✖'}</td>`).join('')}</tr>`).join('')}</table>
    <button class="btn dark" style="margin-top:14px">Schliessen</button></div>`;
  d.querySelector('button').onclick = () => d.remove();
  document.body.append(d);
}

function csv() {
  const r = st.report;
  const q = s => `"${String(s).replace(/"/g, '""')}"`;
  const lines = [['Rang', 'Name', 'Punkte', ...r.questions.map((t, i) => `F${i + 1}: ${t}`)].map(q).join(';'), ...r.rows.map(x => [x.rank, x.name, x.score, ...x.hist].map(q).join(';'))];
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + lines.join('\n')], { type: 'text/csv' }));
  a.download = (st.title || 'blitzquiz').replace(/[^\w-]+/g, '_') + '-ergebnisse.csv'; a.click();
}

Sound.button();
document.addEventListener('pointerdown', () => Sound.init(), { once: true });
