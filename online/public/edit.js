import { shape, esc, $, TYPES, toast, CATS, adminKey } from '/common.js';

const id = new URLSearchParams(location.search).get('id');
let quiz = null, sel = 0, saveT = null;
$('#host').href = '/host?quiz=' + id;

const TIMES = [5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 240];
export function ytId(u) { const m = /(?:youtu\.be\/|v=|shorts\/|embed\/|live\/)([\w-]{11})/.exec(u || ''); return m ? m[1] : (/^[\w-]{11}$/.test(u) ? u : null); }

function fresh(type) {
  const q = { type, text: '', time: 20, points: 1, media: null };
  if (type === 'quiz') Object.assign(q, { options: [{ text: '', correct: true }, { text: '', correct: false }, { text: '', correct: false }, { text: '', correct: false }], multi: false });
  if (type === 'poll') Object.assign(q, { options: [{ text: '' }, { text: '' }, { text: '' }, { text: '' }], points: 0 });
  if (type === 'tf') q.answer = true;
  if (type === 'type') Object.assign(q, { accept: [], time: 30 });
  if (type === 'slider') Object.assign(q, { min: 0, max: 100, step: 1, correct: 50, tolerance: 0, unit: '' });
  if (type === 'order') Object.assign(q, { items: ['', '', '', ''], time: 30 });
  if (type === 'pin') Object.assign(q, { target: { x: .5, y: .5, r: .08 }, time: 30 });
  return q;
}

function save(now) {
  clearTimeout(saveT); $('#saved').textContent = 'Ungespeichert …';
  saveT = setTimeout(async () => {
    const r = await fetch('/api/quizzes/' + id, { method: 'PUT', body: JSON.stringify(quiz) });
    $('#saved').textContent = r.ok ? '✓ Gespeichert' : '⚠ Fehler beim Speichern';
  }, now ? 0 : 700);
}

function upload(file, onProg) {
  return new Promise((ok, fail) => {
    const x = new XMLHttpRequest();
    x.open('POST', '/api/upload?name=' + encodeURIComponent(file.name));
    x.setRequestHeader('x-bq-key', adminKey());
    x.upload.onprogress = e => onProg?.(e.loaded / e.total);
    x.onload = () => { const r = JSON.parse(x.responseText); x.status === 200 ? ok(r) : fail(new Error(r.error)); };
    x.onerror = () => fail(new Error('Upload fehlgeschlagen'));
    x.send(file);
  });
}

function imgAspect(src) {
  return new Promise(ok => { const i = new Image(); i.onload = () => ok(i.naturalWidth / i.naturalHeight || 1); i.onerror = () => ok(1); i.src = src; });
}

// ---------- Fragenliste ----------
function renderList() {
  $('#qlist').innerHTML = quiz.questions.map((q, i) => `
    <div class="qitem ${i === sel ? 'sel' : ''}" data-i="${i}">
      <div class="n"><span>${i + 1} · ${quiz.series ? CATS[q.cat || 'random'].split(' ')[0] + ' ' : ''}${TYPES[q.type].icon} ${TYPES[q.type].name}</span><span>${q.media ? (q.media.kind === 'image' ? '🖼️' : '🎬') : ''} ${q.time}s</span></div>
      <div class="t">${esc(q.text) || '<i style="opacity:.5">Frage eingeben …</i>'}</div>
      <div class="tools"><button data-m="-1" title="Nach oben">↑</button><button data-m="1" title="Nach unten">↓</button><button data-d title="Kopieren">⧉</button><button data-x title="Löschen">🗑</button></div>
    </div>`).join('');
  $('#qlist').querySelectorAll('.qitem').forEach(el => {
    const i = +el.dataset.i;
    el.onclick = e => {
      const b = e.target.closest('button');
      if (b?.dataset.m) { const j = i + +b.dataset.m; if (j < 0 || j >= quiz.questions.length) return; [quiz.questions[i], quiz.questions[j]] = [quiz.questions[j], quiz.questions[i]]; sel = j; save(); }
      else if (b?.hasAttribute('data-d')) { quiz.questions.splice(i + 1, 0, structuredClone(quiz.questions[i])); sel = i + 1; save(); }
      else if (b?.hasAttribute('data-x')) { if (!confirm('Frage löschen?')) return; quiz.questions.splice(i, 1); sel = Math.max(0, Math.min(sel, quiz.questions.length - 1)); save(); }
      else sel = i;
      renderAll();
    };
  });
}

function pickType(cb) {
  const d = document.createElement('div'); d.className = 'pop-types';
  d.innerHTML = `<div class="card"><h3 style="grid-column:1/-1;margin:0 0 6px">Fragetyp wählen</h3>${Object.entries(TYPES).map(([k, t]) => `<button data-k="${k}"><b>${t.icon} ${t.name}</b><small class="muted">${t.desc}</small></button>`).join('')}</div>`;
  d.onclick = e => { const b = e.target.closest('button'); if (b) cb(b.dataset.k); if (b || e.target === d) d.remove(); };
  document.body.append(d);
}

$('#add').onclick = () => pickType(t => { quiz.questions.splice(sel + 1, 0, fresh(t)); sel = quiz.questions.length === 1 ? 0 : sel + 1; save(); renderAll(); setTimeout(() => $('.qtext')?.focus(), 30); });

// ---------- Medien ----------
function mediaBlock(q, box, onChange) {
  const m = q.media;
  if (!m) {
    box.className = 'media';
    box.innerHTML = `<div><div style="font-size:40px">🖼️ 🎬</div><b>Bild oder Video hierher ziehen</b>
      <div class="row"><label class="btn small">Datei wählen<input type="file" accept="image/*,video/*" hidden></label></div>
      <div class="row"><input type="text" id="yt" placeholder="YouTube-Link oder Bild-/Video-URL einfügen"><button class="btn small ghost" id="ytb">Übernehmen</button></div>
      <div class="prog hide"><i></i></div></div>`;
    const prog = box.querySelector('.prog');
    const doFile = async f => {
      if (!f) return;
      prog.classList.remove('hide');
      try {
        const r = await upload(f, p => prog.firstChild.style.width = p * 100 + '%');
        q.media = { kind: r.kind === 'video' ? 'video' : 'image', src: r.url, when: r.kind === 'video' ? 'before' : 'during', phone: false };
        if (q.media.kind === 'image') q.media.aspect = await imgAspect(r.url);
        onChange();
      } catch (e) { toast(e.message); prog.classList.add('hide'); }
    };
    box.querySelector('input[type=file]').onchange = e => doFile(e.target.files[0]);
    box.ondragover = e => { e.preventDefault(); box.classList.add('drag'); };
    box.ondragleave = () => box.classList.remove('drag');
    box.ondrop = e => { e.preventDefault(); box.classList.remove('drag'); doFile(e.dataTransfer.files[0]); };
    box.querySelector('#ytb').onclick = async () => {
      const u = box.querySelector('#yt').value.trim(); if (!u) return;
      const y = ytId(u);
      if (y) q.media = { kind: 'youtube', src: y, start: 0, end: 0, when: 'before' };
      else if (/\.(mp4|webm|mov|m4v|ogg)(\?|$)/i.test(u)) q.media = { kind: 'video', src: u, when: 'before', start: 0, end: 0 };
      else q.media = { kind: 'image', src: u, when: 'during', phone: false, aspect: await imgAspect(u) };
      onChange();
    };
    return;
  }
  box.className = 'media';
  let inner = '';
  if (m.kind === 'image') {
    if (q.type === 'pin') {
      const t = q.target;
      inner = `<div class="pinedit"><img src="${esc(m.src)}" draggable="false"><div class="tgt" style="left:${t.x * 100}%;top:${t.y * 100}%"></div></div><p class="hint">Klick ins Bild setzt das Ziel. Grösse im Feld rechts.</p>`;
    } else inner = `<img src="${esc(m.src)}" draggable="false">`;
  } else if (m.kind === 'video') inner = `<video src="${esc(m.src)}${m.start ? '#t=' + m.start : ''}" controls preload="metadata"></video>`;
  else inner = `<iframe src="https://www.youtube-nocookie.com/embed/${esc(m.src)}?start=${m.start || 0}${m.end ? '&end=' + m.end : ''}" allow="autoplay; encrypted-media" allowfullscreen></iframe>`;
  box.innerHTML = inner + `<button class="btn small dark rm">✕ Entfernen</button>`;
  box.querySelector('.rm').onclick = () => { q.media = null; onChange(); };
  const pe = box.querySelector('.pinedit');
  if (pe) {
    const tg = pe.querySelector('.tgt'), img = pe.querySelector('img');
    const size = () => { tg.style.width = tg.style.height = q.target.r * 2 * img.clientWidth + 'px'; };
    img.onload = size; size();
    pe.onclick = e => { const r = img.getBoundingClientRect(); q.target.x = +((e.clientX - r.left) / r.width).toFixed(4); q.target.y = +((e.clientY - r.top) / r.height).toFixed(4); tg.style.left = q.target.x * 100 + '%'; tg.style.top = q.target.y * 100 + '%'; save(); };
    pe.sizeTarget = size;
  }
}

// ---------- Antwortbereich ----------
function answerBlock(q, el) {
  const rerender = () => { save(); renderAll(); };
  if (q.type === 'quiz' || q.type === 'poll') {
    el.innerHTML = `<div class="opts">${q.options.map((o, i) => `
      <div class="opt ans${i}">${shape(i)}<input type="text" maxlength="90" placeholder="Antwort ${i + 1}${i > 1 ? ' (optional)' : ''}" value="${esc(o.text)}" data-i="${i}">
      ${q.type === 'quiz' ? `<button class="chk ${o.correct ? 'on' : ''}" data-c="${i}" title="Richtig?">${o.correct ? '✓' : ''}</button>` : ''}
      ${q.options.length > 2 ? `<button class="x" data-r="${i}" title="Entfernen">✕</button>` : ''}</div>`).join('')}</div>
      ${q.options.length < 6 ? '<button class="btn ghost small" id="addo" style="margin-top:12px">＋ Antwort</button>' : ''}`;
    el.querySelectorAll('input[data-i]').forEach(inp => inp.oninput = () => { q.options[+inp.dataset.i].text = inp.value; save(); });
    el.querySelectorAll('[data-c]').forEach(b => b.onclick = () => {
      const i = +b.dataset.c;
      if (q.multi) q.options[i].correct = !q.options[i].correct; else q.options.forEach((o, j) => o.correct = j === i);
      if (!q.options.some(o => o.correct)) q.options[i].correct = true;
      rerender();
    });
    el.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { q.options.splice(+b.dataset.r, 1); if (q.type === 'quiz' && !q.options.some(o => o.correct)) q.options[0].correct = true; rerender(); });
    $('#addo', el)?.addEventListener('click', () => { q.options.push(q.type === 'quiz' ? { text: '', correct: false } : { text: '' }); rerender(); });
  } else if (q.type === 'tf') {
    el.innerHTML = `<div class="opts">${['Wahr', 'Falsch'].map((t, i) => `<div class="opt ans${i ? 0 : 1}" style="cursor:pointer" data-v="${i}">${shape(i ? 3 : 1)}<b style="flex:1;font-size:20px">${t}</b><span class="chk ${(i === 0) === q.answer ? 'on' : ''}" style="display:grid;place-items:center">${(i === 0) === q.answer ? '✓' : ''}</span></div>`).join('')}</div><p class="hint">Klick auf die richtige Antwort.</p>`;
    el.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { q.answer = b.dataset.v === '0'; rerender(); });
  } else if (q.type === 'type') {
    el.innerHTML = `<div class="panel"><b>Akzeptierte Antworten</b><div class="tags">${q.accept.map((a, i) => `<span>${esc(a)}<button data-r="${i}">✕</button></span>`).join('') || '<span style="background:#ffffff22">noch keine</span>'}</div>
      <div style="display:flex;gap:8px"><input id="acc" maxlength="60" placeholder="z. B. Bern" style="flex:1"><button class="btn small" id="acb">Hinzufügen</button></div>
      <p class="hint">Gross/klein, Akzente und ein Tippfehler (ab 5 Buchstaben) werden toleriert. Mehrere Schreibweisen einzeln hinzufügen.</p></div>`;
    const add = () => { const v = $('#acc').value.trim(); if (v && q.accept.length < 12) { q.accept.push(v); rerender(); setTimeout(() => $('#acc')?.focus(), 0); } };
    $('#acb').onclick = add; $('#acc').onkeydown = e => { if (e.key === 'Enter') add(); };
    el.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { q.accept.splice(+b.dataset.r, 1); rerender(); });
  } else if (q.type === 'slider') {
    el.innerHTML = `<div class="panel"><div class="row3"><label>Minimum<input type="number" data-k="min" value="${q.min}"></label><label>Maximum<input type="number" data-k="max" value="${q.max}"></label><label>Schritt<input type="number" data-k="step" value="${q.step}" min="0"></label></div>
      <div class="row3"><label>Richtige Zahl<input type="number" data-k="correct" value="${q.correct}"></label><label>Toleranz ±<input type="number" data-k="tolerance" value="${q.tolerance}" min="0"></label><label>Einheit<input type="text" data-k="unit" value="${esc(q.unit)}" placeholder="z. B. km"></label></div>
      <p class="hint">Innerhalb der Toleranz = voll richtig. Etwas daneben gibt noch Teilpunkte.</p></div>`;
    el.querySelectorAll('[data-k]').forEach(inp => inp.oninput = () => { const k = inp.dataset.k; q[k] = k === 'unit' ? inp.value : Number(inp.value); save(); });
  } else if (q.type === 'order') {
    el.innerHTML = `<div class="panel"><b>In der richtigen Reihenfolge eingeben</b> <span class="hint">Die Spieler sehen sie gemischt.</span>
      ${q.items.map((t, i) => `<div class="ord"><b>${i + 1}</b><input maxlength="60" value="${esc(t)}" data-i="${i}" placeholder="Element ${i + 1}"><button data-u="${i}">↑</button><button data-dn="${i}">↓</button>${q.items.length > 2 ? `<button data-r="${i}">✕</button>` : ''}</div>`).join('')}
      ${q.items.length < 6 ? '<button class="btn ghost small" id="addi">＋ Element</button>' : ''}</div>`;
    el.querySelectorAll('input[data-i]').forEach(inp => inp.oninput = () => { q.items[+inp.dataset.i] = inp.value; save(); });
    const mv = (i, j) => { if (j < 0 || j >= q.items.length) return; [q.items[i], q.items[j]] = [q.items[j], q.items[i]]; rerender(); };
    el.querySelectorAll('[data-u]').forEach(b => b.onclick = () => mv(+b.dataset.u, +b.dataset.u - 1));
    el.querySelectorAll('[data-dn]').forEach(b => b.onclick = () => mv(+b.dataset.dn, +b.dataset.dn + 1));
    el.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { q.items.splice(+b.dataset.r, 1); rerender(); });
    $('#addi', el)?.addEventListener('click', () => { q.items.push(''); rerender(); });
  } else if (q.type === 'pin') {
    el.innerHTML = `<div class="panel">${q.media?.kind === 'image' ? '<b>Ziel oben im Bild anklicken.</b>' : '<b>⚠ Für «Pin aufs Bild» braucht die Frage ein Bild.</b>'}<span class="hint">Die Spieler sehen das Bild auf dem Handy und tippen die Stelle an. Im Ziel = voll, knapp daneben = Teilpunkte.</span></div>`;
  }
}

// ---------- Einstellungen rechts ----------
function settings(q) {
  const s = $('#set');
  const m = q.media;
  s.innerHTML = `${quiz.series ? `<h4>Kategorie (Serie)</h4><select id="ct">${Object.entries(CATS).map(([k, t]) => `<option value="${k}" ${(q.cat || 'random') === k ? 'selected' : ''}>${t}</option>`).join('')}</select>` : ''}
    <h4>Fragetyp</h4><div class="types">${Object.entries(TYPES).map(([k, t]) => `<button data-t="${k}" class="${k === q.type ? 'sel' : ''}"><span style="font-size:20px">${t.icon}</span><span>${t.name}<small>${t.desc}</small></span></button>`).join('')}</div>
    <h4>Zeitlimit</h4><select id="tm">${TIMES.map(t => `<option value="${t}" ${t === q.time ? 'selected' : ''}>${t < 60 ? t + ' Sekunden' : t / 60 + ' Minute' + (t > 60 ? 'n' : '')}</option>`).join('')}</select>
    ${q.type !== 'poll' ? `<h4>Punkte</h4><select id="pt"><option value="1" ${q.points === 1 ? 'selected' : ''}>Normal</option><option value="2" ${q.points === 2 ? 'selected' : ''}>Doppelt ⚡⚡</option><option value="0" ${q.points === 0 ? 'selected' : ''}>Keine Punkte</option></select>` : ''}
    ${q.type === 'quiz' ? `<h4>Antwortmodus</h4><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="mu" ${q.multi ? 'checked' : ''}> Mehrfachauswahl (alle richtigen wählen)</label>` : ''}
    ${q.type === 'pin' ? `<h4>Zielgrösse</h4><input type="range" id="pr" min="0.02" max="0.25" step="0.01" value="${q.target.r}">` : ''}
    ${m ? `<h4>Medium</h4>
      ${m.kind !== 'image' ? `<div class="row2"><label style="font-size:12px;color:#ccd">Start (s)<input type="number" id="ms" min="0" value="${m.start || 0}"></label><label style="font-size:12px;color:#ccd">Ende (s, 0 = bis Schluss)<input type="number" id="me" min="0" value="${m.end || 0}"></label></div>` : ''}
      ${q.type !== 'pin' ? `<label style="display:flex;gap:8px;margin-top:8px"><input type="radio" name="wh" value="before" ${m.when === 'before' ? 'checked' : ''}> Zuerst zeigen, danach Antworten</label>
      <label style="display:flex;gap:8px"><input type="radio" name="wh" value="during" ${m.when !== 'before' ? 'checked' : ''}> Während der Antwortzeit zeigen</label>` : ''}
      ${m.kind === 'image' && q.type !== 'pin' ? `<label style="display:flex;gap:8px;margin-top:6px"><input type="checkbox" id="ph" ${m.phone ? 'checked' : ''}> Bild auch auf den Handys zeigen</label>` : ''}` : ''}`;
  s.querySelectorAll('[data-t]').forEach(b => b.onclick = () => {
    const t = b.dataset.t; if (t === q.type) return;
    const nq = fresh(t); nq.text = q.text; nq.media = q.media; nq.time = q.time;
    if ((t === 'quiz' || t === 'poll') && q.options) nq.options = q.options.map(o => t === 'quiz' ? { text: o.text, correct: !!o.correct } : { text: o.text });
    if (t === 'quiz' && !nq.options.some(o => o.correct)) nq.options[0].correct = true;
    quiz.questions[sel] = nq; save(); renderAll();
  });
  $('#ct')?.addEventListener('change', e => { q.cat = e.target.value; save(); renderList(); });
  $('#tm').onchange = e => { q.time = +e.target.value; save(); renderList(); };
  $('#pt')?.addEventListener('change', e => { q.points = +e.target.value; save(); });
  $('#mu')?.addEventListener('change', e => { q.multi = e.target.checked; if (!q.multi) { let f = false; q.options.forEach(o => { if (o.correct && !f) f = true; else o.correct = false; }); } save(); renderAll(); });
  $('#pr')?.addEventListener('input', e => { q.target.r = +e.target.value; save(); document.querySelector('.pinedit')?.sizeTarget?.(); });
  $('#ms')?.addEventListener('input', e => { m.start = +e.target.value || 0; save(); });
  $('#me')?.addEventListener('input', e => { m.end = +e.target.value || 0; save(); });
  $('#ms')?.addEventListener('change', () => renderAll());
  $('#me')?.addEventListener('change', () => renderAll());
  s.querySelectorAll('[name=wh]').forEach(r => r.onchange = () => { m.when = r.value; save(); });
  $('#ph')?.addEventListener('change', e => { m.phone = e.target.checked; save(); });
}

function renderAll() {
  $('#title').value = quiz.title;
  renderList();
  renderCover();
  const ed = $('#ed');
  const q = quiz.questions[sel];
  if (!q) { ed.innerHTML = '<div class="empty"><div style="font-size:60px">⚡</div><h2>Noch keine Fragen</h2><p>Klick links auf «＋ Frage».</p></div>'; $('#set').innerHTML = ''; return; }
  ed.innerHTML = `<textarea class="qtext" rows="2" maxlength="200" placeholder="Frage eingeben …">${esc(q.text)}</textarea><div id="mb"></div><div id="ab"></div>`;
  const ta = $('.qtext', ed);
  ta.oninput = () => { q.text = ta.value; save(); const t = document.querySelector('.qitem.sel .t'); if (t) t.textContent = q.text; };
  mediaBlock(q, $('#mb'), () => { save(); renderAll(); });
  answerBlock(q, $('#ab'));
  settings(q);
}

function renderSeries() {
  const n = c => quiz.questions.filter(q => (q.cat || 'random') === c).length;
  $('#series').innerHTML = `<label style="display:flex;gap:8px;align-items:center;font-weight:800;cursor:pointer"><input type="checkbox" id="sr" ${quiz.series ? 'checked' : ''}> Serien-Modus</label>
    <p class="hint" style="margin:6px 0 0">${quiz.series ? `Sammlung wird gemischt und immer als 3er-Serie gespielt: ${Object.entries(CATS).map(([k, t]) => `${t.split(' ')[0]} ${n(k)}`).join(' · ')}` : 'Aus: Fragen kommen in dieser Reihenfolge.'}</p>`;
  $('#sr').onchange = e => { quiz.series = e.target.checked; save(); renderAll(); };
}

function renderCover() {
  renderSeries();
  const c = $('#cover');
  c.innerHTML = quiz.cover ? `<img src="${esc(quiz.cover)}" style="width:100%;border-radius:8px"><button class="btn ghost small" id="cvx" style="width:100%;margin-top:6px">Entfernen</button>` : `<label class="btn ghost small" style="display:block;text-align:center">Bild wählen<input type="file" accept="image/*" hidden id="cvf"></label>`;
  $('#cvx')?.addEventListener('click', () => { quiz.cover = ''; save(); renderCover(); });
  $('#cvf')?.addEventListener('change', async e => { const f = e.target.files[0]; if (!f) return; try { quiz.cover = (await upload(f)).url; save(); renderCover(); } catch (er) { toast(er.message); } });
}

$('#title').oninput = e => { quiz.title = e.target.value; save(); };
$('#exp').onclick = () => {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(quiz, null, 1)], { type: 'application/json' }));
  a.download = (quiz.title || 'quiz').replace(/[^\w-]+/g, '_') + '.json'; a.click();
};
$('#host').onclick = e => {
  const bad = quiz.questions.findIndex(q => !q.text.trim() || (q.type === 'pin' && q.media?.kind !== 'image') || (q.type === 'type' && !q.accept.length) || ((q.type === 'quiz' || q.type === 'poll') && q.options.filter(o => o.text.trim()).length < 2) || (q.type === 'order' && q.items.some(t => !t.trim())));
  if (!quiz.questions.length) { e.preventDefault(); return toast('Erst Fragen hinzufügen.'); }
  if (bad >= 0) { e.preventDefault(); sel = bad; renderAll(); return toast(`Frage ${bad + 1} ist noch unvollständig.`); }
  e.preventDefault(); clearTimeout(saveT);
  fetch('/api/quizzes/' + id, { method: 'PUT', body: JSON.stringify(quiz) }).then(() => location.href = '/host?quiz=' + id);
};
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); save(true); } });
addEventListener('beforeunload', () => { if ($('#saved').textContent.startsWith('Unge')) navigator.sendBeacon('/api/quizzes/' + id + '?k=' + encodeURIComponent(adminKey()),new Blob([JSON.stringify(quiz)], { type: 'text/plain' })); });

(async () => {
  const r = await fetch('/api/quizzes/' + id);
  if (!r.ok) { $('#ed').innerHTML = '<div class="empty"><h2>Quiz nicht gefunden</h2><a class="btn" href="/studio">Zum Studio</a></div>'; return; }
  quiz = await r.json(); quiz.questions ||= [];
  $('#saved').textContent = '✓ Gespeichert';
  renderAll();
})();
