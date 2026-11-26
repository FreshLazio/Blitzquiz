import { shape, LOGO, esc, $, connect, toast, Sound, ANIMALS, TEAMS, avatarHTML, CATS, CAT_COLORS, tint, deco, optPic } from '/common.js';

const main = $('#main');
let pickTab = 'tiere';
const AV = ANIMALS.map(a => a[0]);
let sess = JSON.parse(sessionStorage.bq || 'null');
let state = null, lastKey = '', pinChecked = null, avatar = AV[Math.random() * AV.length | 0];
const params = new URLSearchParams(location.search);

const net = connect(onMsg, api => {
  if (sess) api.send({ t: 'join', pin: sess.pin, id: sess.id, key: sess.key });
  else if (!state && !$('#pin') && !$('#nm') && !$('.animals')) renderJoin();
});

function onMsg(m) {
  if (m.t === 'error') {
    if (sess && !state) { sess = null; sessionStorage.removeItem('bq'); renderJoin(); }
    if (pinChecked && !sess && /Name/.test(m.msg)) renderName();
    toast(m.msg); $('.card')?.classList.add('shake'); setTimeout(() => $('.card')?.classList.remove('shake'), 400);
    return;
  }
  if (m.t === 'pinok') { pinChecked = m.pin; return renderName(); }
  if (m.t === 'joined') { sess = { pin: m.pin, id: m.id, key: m.key }; sessionStorage.bq = JSON.stringify(sess); Sound.fx('join'); return; }
  if (m.t === 'kicked' || m.t === 'ended') {
    sessionStorage.removeItem('bq'); sess = null; state = null; net.close();
    $('#top').classList.add('hide');
    main.innerHTML = `<div class="mid"><p class="h1">${m.t === 'kicked' ? 'Du wurdest entfernt.' : 'Das Spiel ist vorbei.'}</p><a class="btn" href="/">Neues Spiel</a></div>`;
    return;
  }
  if (m.t === 'state') { state = m; render(); }
}

const dots = n => `<div class="stepdots">${[1, 2, 3].map(i => `<i class="${i === n ? 'on' : ''}"></i>`).join('')}</div>`;
let myName = '';

function renderJoin() {
  $('#top').classList.add('hide');
  main.innerHTML = `<div class="mid">
    <div class="hero-logo pop">${LOGO}</div>
    <div class="card step slide-up">${dots(1)}
      <input class="big-input" id="pin" inputmode="numeric" maxlength="7" placeholder="Spiel-Code" value="${esc(params.get('pin') || '')}">
      <button class="btn dark big" id="go">Beitreten</button>
    </div>
    <div class="start-host"><span style="color:#ccd;font-weight:700">Du leitest das Spiel?</span><button class="btn" id="host">⚡ Spiel starten</button></div>
  </div>`;
  const go = () => { Sound.init(); net.send({ t: 'join', pin: $('#pin').value.replace(/\D/g, ''), check: true }); };
  $('#go').onclick = go; $('#pin').onkeydown = e => { if (e.key === 'Enter') go(); };
  $('#host').onclick = pickQuiz;
  // Offenes Spiel automatisch finden: dann braucht es keinen Code im Link
  if (!params.get('pin')) fetch('/api/open').then(r => r.json()).then(list => {
    if (!list.length || !$('#pin') || $('#pin').value) return;
    const box = document.createElement('div'); box.style.cssText = 'display:grid;gap:8px';
    box.innerHTML = list.map(g => `<button class="btn" data-pin="${g.pin}" style="background:var(--ok);color:#fff">▶ «${esc(g.title)}» beitreten <small style="opacity:.8">(${g.players} drin)</small></button>`).join('');
    $('.step').append(box);
    box.querySelectorAll('[data-pin]').forEach(b => b.onclick = () => { $('#pin').value = b.dataset.pin; go(); });
  }).catch(() => { });
  if (matchMedia('(pointer:fine)').matches) $('#pin').focus();
}

async function pickQuiz() {
  const L = await (await fetch('/api/quizzes')).json();
  const d = document.createElement('div'); d.className = 'quizpick';
  d.innerHTML = `<div style="align-self:stretch;display:flex;justify-content:space-between"><button class="btn ghost small" id="back">← Zurück</button><a class="btn ghost small" href="/studio">✏️ Quizze bearbeiten</a></div>
    <h2>Welches Quiz spielen?</h2>
    <div class="qgrid">${L.map(q => `<button class="qcard pop" data-id="${q.id}"><div class="cov" style="${q.cover ? `background-image:url('${esc(q.cover)}')` : ''}">${q.cover ? '' : '⚡'}</div><div class="bd"><span class="play">▶</span><b>${esc(q.title)}</b><span class="muted">${q.count} Fragen</span></div></button>`).join('')}
    <a class="qcard newq" href="/studio">＋ Neues Quiz erstellen</a></div>`;
  d.querySelectorAll('[data-id]').forEach(b => b.onclick = () => location.href = '/host?quiz=' + b.dataset.id + (params.has('manual') ? '&manual' : ''));
  d.querySelector('#back').onclick = () => d.remove();
  document.body.append(d);
}

function renderName() {
  main.innerHTML = `<div class="mid">
    <div class="hero-logo">${LOGO}</div>
    <div class="card step slide-up">${dots(2)}
      <p class="h1" style="font-size:22px">Wie heisst du?</p>
      <input class="big-input" id="nm" maxlength="16" placeholder="Dein Name" autocomplete="off" value="${esc(myName)}">
      <button class="btn dark" id="go">Weiter</button>
    </div></div>`;
  const go = () => { myName = $('#nm').value.trim(); if (!myName) { toast('Bitte einen Namen eingeben.'); return; } renderAnimal(); };
  $('#go').onclick = go; $('#nm').onkeydown = e => { if (e.key === 'Enter') go(); }; $('#nm').focus();
}

function renderAnimal() {
  main.innerHTML = `<div class="mid">
    <div class="card step slide-up">${dots(3)}
      <p class="h1" style="font-size:22px">Wähl deinen Charakter, ${esc(myName)}!</p>
      <div class="tabs">${[['tiere', '🦊 Tiere'], ['khl', '🏒 KHL'], ['nhl', '🏒 NHL'], ['ch', '⚽ Super League'], ['chl', '⚽ Challenge L.']].map(([k, t]) => `<button data-tab="${k}" class="${k === pickTab ? 'on' : ''}">${t}</button>`).join('')}</div>
      <div class="animals">${(pickTab === 'tiere' ? ANIMALS.map(([a, n]) => [a, n]) : TEAMS[pickTab].map(t => ['t:' + t[0], t[2]])).map(([a, n]) => `<button data-a="${a}" class="${a === avatar ? 'sel' : ''}"><span>${avatarHTML(a)}</span><small>${esc(n)}</small></button>`).join('')}</div>
      <button class="btn dark" id="go">Los geht's! ⚡</button>
      <button class="btn ghost small" id="bk" style="color:var(--muted)">← Name ändern</button>
    </div></div>`;
  main.querySelectorAll('.animals button').forEach(b => b.onclick = () => { avatar = b.dataset.a; Sound.fx('tick'); main.querySelectorAll('.animals button').forEach(x => x.classList.toggle('sel', x === b)); });
  $('#go').onclick = () => net.send({ t: 'join', pin: pinChecked, name: myName, avatar });
  $('#bk').onclick = renderName;
  main.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { pickTab = b.dataset.tab; renderAnimal(); });
}

const reacts = () => `<div class="reacts">${['👏', '😂', '😱', '🔥', '❤️'].map(e => `<button data-e="${e}">${e}</button>`).join('')}</div>`;
function bindReacts() { main.querySelectorAll('.reacts button').forEach(b => b.onclick = () => { net.send({ t: 'react', e: b.dataset.e }); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }); }

function render() {
  const s = state;
  $('#top').classList.remove('hide');
  $('#me').innerHTML = `${avatarHTML(s.avatar)} ${esc(s.name)}`;
  $('#sc').textContent = s.score;
  const key = `${s.phase}|${s.question?.num}|${s.answered}|${!!s.result}`;
  if (key === lastKey) return; lastKey = key;
  const q = s.question;
  tint(['intro', 'ready', 'media', 'answer'].includes(s.phase) ? q?.cat : null);
  deco(['intro', 'ready'].includes(s.phase) ? q?.deco : null, true);
  if (s.phase === 'intro') {
    main.innerHTML = `<div class="mid"><p class="muted" style="color:#dde">Frage ${q.num} von ${q.total}</p>
      ${q.cat ? `<span class="catpill" style="background:${CAT_COLORS[q.cat]}">${CATS[q.cat]}</span>` : ''}
      <p class="h1 pop">${q.who ? `Jetzt geht's um ${esc(q.who)}` : 'Gleich kommt was Random'}</p><p>Schau auf den grossen Bildschirm 👀</p></div>`;
    return;
  }
  if (s.phase === 'lobby') {
    main.innerHTML = `<div class="mid"><p class="h1 pop">Du bist drin!</p><p>Siehst du deinen Namen auf dem Bildschirm?</p><div class="bigav">${avatarHTML(s.avatar)}</div><p class="h1" style="font-size:24px">${esc(s.name)}</p>${reacts()}</div>`;
    return bindReacts();
  }
  if (s.phase === 'ready' || s.phase === 'media' || s.phase === 'unveil') {
    main.innerHTML = `<div class="mid">${q.cat ? `<p style="font-weight:900;font-size:20px;margin:0">${CATS[q.cat]}</p>` : ''}<p class="muted" style="color:#ccd">Frage ${q.num} von ${q.total}</p><p class="h1 pop">${s.phase === 'unveil' ? 'Das echte Bild … 👀' : s.phase === 'media' ? 'Schau auf den Bildschirm 👀' : 'Lies die Frage …'}</p><p style="font-size:20px">${esc(q.text)}</p></div>`;
    return;
  }
  if (s.phase === 'answer') {
    if (s.answered) {
      main.innerHTML = `<div class="mid"><div style="font-size:70px" class="pop">⏳</div><p class="h1">Antwort eingeloggt!</p><p>Mal sehen, ob du richtig liegst …</p>${reacts()}</div>`;
      return bindReacts();
    }
    return renderAnswer(q, s.remaining);
  }
  if (s.phase === 'reveal' || s.phase === 'board') {
    const r = s.result;
    let cls = 'fb-bad', icon = '✖', title = 'Leider falsch';
    if (!r.answered) { title = 'Zu langsam!'; icon = '⌛'; }
    else if (r.poll) { cls = 'fb-mid'; icon = '📊'; title = 'Danke für deine Stimme!'; }
    else if (r.correct) { cls = 'fb-ok'; icon = '✔'; title = 'Richtig!'; }
    else if (r.gain > 0) { cls = 'fb-mid'; icon = '≈'; title = 'Knapp daneben'; }
    document.body.className = cls;
    if (s.phase === 'reveal') Sound.fx(r.correct ? 'right' : 'wrong');
    main.innerHTML = `<div class="mid ${cls}" style="border-radius:16px;padding:20px">
      <div class="feedback pop">${icon}</div><p class="h1">${title}</p>
      ${r.gain ? `<p style="font-size:28px;font-weight:900">+${r.gain}</p>` : ''}
      ${r.streak >= 2 ? `<span class="streak">🔥 Serie: ${r.streak}</span>` : ''}
      <p style="font-size:20px;font-weight:700">Platz ${s.rank} von ${s.of}</p>
      ${r.behind ? `<p>${r.behind.diff} Punkte hinter <b>${esc(r.behind.name)}</b></p>` : s.rank === 1 ? '<p>Du führst! 👑</p>' : ''}
    </div>`;
    setTimeout(() => { if (state.phase !== 'reveal' && state.phase !== 'board') document.body.className = ''; }, 0);
    return;
  }
  document.body.className = '';
  if (s.phase === 'final') {
    const medal = ['🥇', '🥈', '🥉'][s.rank - 1] || '🎉';
    main.innerHTML = `<div class="mid"><div style="font-size:90px" class="pop">${medal}</div><p class="h1">Platz ${s.rank} von ${s.of}</p><p style="font-size:24px">${s.score} Punkte</p>${reacts()}<a class="btn ghost" href="/" onclick="sessionStorage.removeItem('bq')">Neues Spiel</a></div>`;
    bindReacts();
  }
}

function timerBar(ms, total) {
  const b = document.createElement('div'); b.className = 'bar'; b.innerHTML = '<i></i>';
  const i = b.firstChild; i.style.width = (ms / (total * 1000) * 100) + '%';
  requestAnimationFrame(() => { i.style.transition = `width ${ms}ms linear`; i.style.width = '0%'; });
  return b;
}

function submit(a) { Sound.fx('lock'); net.send({ t: 'answer', a }); }

function renderAnswer(q, remaining) {
  document.body.className = '';
  main.innerHTML = '';
  main.append(timerBar(remaining, q.time));
  const head = document.createElement('div');
  head.style.cssText = 'display:grid;gap:8px;flex:none';
  head.innerHTML = `<p class="qtxt">${esc(q.text)}</p>${q.image && q.type !== 'pin' ? `<img class="phone-img" src="${esc(q.image)}">` : ''}`;
  main.append(head);
  const box = document.createElement('div'); box.className = 'abox';
  main.append(box);

  if (q.type === 'quiz' || q.type === 'poll' || q.type === 'tf') {
    const long = q.options.some(t => String(t).length > 22);
    const g = document.createElement('div'); g.className = 'grid' + (q.options.length === 2 ? ' n2' : '') + (q.options.length > 4 || long ? ' many' : '');
    const pick = new Set();
    q.options.forEach((t, i) => {
      const b = document.createElement('button'); b.className = `tile ans${q.type === 'tf' ? (i ? 0 : 1) : i}`;
      b.innerHTML = `${shape(q.type === 'tf' ? (i ? 3 : 1) : i)}${optPic(q.logos?.[i])}<span>${esc(t)}</span>`;
      b.onclick = () => {
        if (!q.multi) { b.classList.add('picked'); return submit(i); }
        pick.has(i) ? pick.delete(i) : pick.add(i); b.classList.toggle('on', pick.has(i)); send.disabled = !pick.size;
      };
      g.append(b);
    });
    box.append(g);
    let send;
    if (q.multi) {
      send = document.createElement('button'); send.className = 'btn'; send.textContent = 'Abschicken'; send.disabled = true;
      send.onclick = () => submit([...pick]); box.append(send);
      head.insertAdjacentHTML('beforeend', '<p class="muted" style="color:#ccd;margin:4px 0 0">Mehrere Antworten möglich</p>');
    }
  } else if (q.type === 'type') {
    box.innerHTML = `<div style="display:grid;gap:12px;padding-top:8px"><input class="big-input" id="ta" maxlength="60" placeholder="Deine Antwort" autocomplete="off" autocapitalize="off"><button class="btn" id="tb" style="width:100%">Abschicken</button></div>`;
    const go = () => { const v = $('#ta').value.trim(); if (v) submit(v); };
    $('#tb').onclick = go; $('#ta').onkeydown = e => { if (e.key === 'Enter') go(); }; $('#ta').focus();
  } else if (q.type === 'slider') {
    const mid = Math.round(((q.min + q.max) / 2) / q.step) * q.step;
    box.innerHTML = `<div class="mid"><div class="slider-val" id="sv"></div><input type="range" id="sr" min="${q.min}" max="${q.max}" step="${q.step}" value="${mid}">
      <div style="display:flex;justify-content:space-between;width:100%" class="muted"><span>${q.min}</span><span>${q.max}</span></div>
      <div style="display:flex;gap:10px;width:100%"><button class="btn ghost" id="sm">−</button><button class="btn" id="sb" style="flex:1">Abschicken</button><button class="btn ghost" id="sp">+</button></div></div>`;
    const r = $('#sr'), upd = () => $('#sv').textContent = Number(r.value).toLocaleString('de-CH') + (q.unit ? ' ' + q.unit : '');
    r.oninput = upd; upd();
    $('#sm').onclick = () => { r.value = Number(r.value) - q.step; upd(); };
    $('#sp').onclick = () => { r.value = Number(r.value) + q.step; upd(); };
    $('#sb').onclick = () => submit(Number(r.value));
  } else if (q.type === 'order') {
    const chosen = [];
    box.innerHTML = `<p class="muted" style="color:#ccd;margin:0;font-size:14px">Antippen in der richtigen Reihenfolge</p><div class="order-list"></div><div class="order-btns"><button class="btn ghost" id="or" title="Zurücksetzen">↺</button><button class="btn" id="ob" disabled style="flex:1">Abschicken</button></div>`;
    const list = box.querySelector('.order-list');
    const draw = () => {
      list.innerHTML = '';
      q.items.forEach(it => {
        const pos = chosen.indexOf(it.i);
        const b = document.createElement('button'); b.className = 'order-item' + (pos >= 0 ? ' set' : '');
        b.innerHTML = `<span class="num">${pos >= 0 ? pos + 1 : ''}</span>${optPic(it.pic)}<span>${esc(it.t)}</span>`;
        b.onclick = () => { pos >= 0 ? chosen.splice(pos, 1) : chosen.push(it.i); Sound.fx('tick'); draw(); };
        list.append(b);
      });
      $('#ob').disabled = chosen.length !== q.items.length;
    };
    draw();
    $('#ob').onclick = () => submit(chosen.slice());
    $('#or').onclick = () => { chosen.length = 0; draw(); };
  } else if (q.type === 'pin') {
    box.innerHTML = `<p class="muted" style="color:#ccd;margin:0;font-size:14px">Tippe auf die richtige Stelle. Mit 🔍 vergrössern und wischen.</p>
      <div class="pinscroll"><div class="pinwrap"><img src="${esc(q.image)}" draggable="false"><div class="pinmark hide"></div></div></div>
      <div class="order-btns"><button class="btn ghost" id="pz">🔍</button><button class="btn" id="pb" disabled style="flex:1">Pin setzen</button></div>`;
    const sc = box.querySelector('.pinscroll'), w = box.querySelector('.pinwrap'), mk = box.querySelector('.pinmark'); let pt = null;
    w.onclick = e => {
      const r = w.getBoundingClientRect();
      pt = { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) };
      mk.style.left = pt.x * 100 + '%'; mk.style.top = pt.y * 100 + '%'; mk.classList.remove('hide'); mk.classList.remove('pop'); void mk.offsetWidth; mk.classList.add('pop');
      $('#pb').disabled = false; Sound.fx('tick');
    };
    $('#pz').onclick = () => {
      const zoom = !sc.classList.contains('zoom');
      const cx = (sc.scrollLeft + sc.clientWidth / 2) / sc.scrollWidth, cy = (sc.scrollTop + sc.clientHeight / 2) / sc.scrollHeight;
      sc.classList.toggle('zoom', zoom); $('#pz').textContent = zoom ? '↙' : '🔍';
      const fx = pt ? pt.x : cx, fy = pt ? pt.y : cy;
      sc.scrollLeft = fx * sc.scrollWidth - sc.clientWidth / 2; sc.scrollTop = fy * sc.scrollHeight - sc.clientHeight / 2;
    };
    $('#pb').onclick = () => pt && submit(pt);
  }
}

// Ton nur auf dem Hauptbildschirm (Host), Handys bleiben stumm
Sound.muted = true;
