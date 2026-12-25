window.Spy = (function () {
  const { app, esc, store, rand, confetti, flash, ambience } = UI;
  const pid_ = c => 'family-spy-v1-' + c, KEY = 'spy-host';
  // Where the face circle sits on a body picture, in % of the square. Adjust if your art differs.
  const FACE = [[50.4, 36.9, 47.5], [50.3, 31.7, 49.4], [49.7, 35.6, 42.9], [51.7, 33.8, 46.1], [51.0, 32.1, 47.2], [52.9, 34.6, 44.5], [50.9, 32.0, 45.3], [52.7, 31.1, 46.4]];  // [x, y, size] in %, one per character
  const BODIES = 8, BODY_ICONS = ['🕵️','👨‍🚀','🏴‍☠️','👨‍🍳','🤠','🧙','🤿','🦸'];
  const PLACES = 'Submarine|🚢,Pirate Ship|🏴‍☠️,Space Station|🛰️,Circus|🎪,School|🏫,Hospital|🏥,Beach|🏖️,Castle|🏰,Zoo|🦁,Airplane|✈️,Supermarket|🛒,Movie Set|🎬,Ski Resort|🎿,Jungle Expedition|🌴,Restaurant|🍝,Theme Park|🎢,Haunted House|👻,Museum|🏛️,Farm|🚜,Volcano Lair|🌋,Train|🚂,Wedding|💒,Police Station|🚓,Candy Factory|🍬'.split(',').map(s => s.split('|'));
  const slug = n => n.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  // Two locations per sheet (top, bottom): locs-1 to locs-6.
  const PAIRS = ['Pirate Ship','Space Station','Submarine','Circus','Castle','Haunted House','Theme Park','Candy Factory','Volcano Lair','Zoo','Beach','Movie Set'];
  const pairArt = i => i < 0 ? '' : `<i class="pair" style="background-image:url(images/spy/locs-${(i >> 1) + 1}.jpg);background-position:0 ${i % 2 * 100}%"></i>`;
  const places = g => [...PLACES, ...g.custom.map(c => [c, '⭐'])];
  const locArt = (g, n) => `<span class="sp-loc"><em>${(places(g).find(p => p[0] === n) || [0, '📍'])[1]}</em><img src="images/spy/loc-${slug(n)}.jpg" alt="" onerror="this.remove()">${pairArt(PAIRS.indexOf(n))}</span>`;
  const avatar = p => `<span class="sp-av"><em>${BODY_ICONS[p.body]}</em><i class="body" style="background-position:${(p.body % 4) * 100 / 3}% ${p.body < 4 ? 0 : 100}%"></i>${/^data:image\/jpeg;base64,[\w+/=]+$/.test(p.face) ? `<img class="face" src="${p.face}" alt="" style="left:${FACE[p.body][0]}%;top:${FACE[p.body][1]}%;width:${FACE[p.body][2]}%">` : ''}</span>`;
  const person = (p, attrs = '') => `<button class="sp-person" ${attrs || 'disabled'}>${avatar(p)}<b>${esc(p.name)}</b>${p.score ? `<small>★ ${p.score}</small>` : ''}</button>`;
  const grid = (g, act) => `<div class="sp-places">${places(g).map(([n]) => `<button ${act ? `data-spy="guess" data-v="${esc(n)}"` : 'disabled'}>${locArt(g, n)}<b>${esc(n)}</b></button>`).join('')}</div>`;

  /* ---------- Host (TV) ---------- */
  let g, peer, status = 'Connecting…', last = '', tick;
  const conns = new Map();
  const inRound = p => g.inRound.includes(p.pid);
  const save = () => store.set(KEY, g);

  function host(resume) {
    g = (resume && store.get(KEY)) || { code: rand(5, 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'), players: [], phase: 'lobby', mins: 8, custom: [], inRound: [], round: 0 };
    document.addEventListener('click', hostClick);
    tick = setInterval(clock, 500);
    open(); update();
    window.addEventListener('beforeunload', () => peer && peer.destroy());
  }
  function open() {
    peer = new Peer(pid_(g.code), window.PEER_OPTIONS);
    peer.on('open', () => { status = ''; render(); });
    peer.on('connection', c => {
      c.on('data', m => receive(c, m));
      c.on('close', () => { if (conns.get(c.pid) === c) { conns.delete(c.pid); render(); } });
    });
    peer.on('disconnected', () => setTimeout(() => !peer.destroyed && peer.reconnect(), 1500));
    peer.on('error', e => {
      if (e.type === 'peer-unavailable') return;
      status = 'Connection problem: ' + e.type + '. Retrying…';
      if (e.type === 'unavailable-id') peer.destroy();
      if (peer.destroyed) setTimeout(open, 3000);
      render();
    });
  }
  function receive(c, m) {
    if (!m) return;
    if (m.type === 'hello') {
      const id = String(m.pid || '').slice(0, 40), name = String(m.name || '').trim().slice(0, 14);
      if (!id || !name) return;
      let p = g.players.find(x => x.pid === id);
      if (!p) {
        const same = g.players.find(x => x.name.toLowerCase() === name.toLowerCase());
        if (same && conns.has(same.pid)) return c.send({ type: 'refused', why: 'That name is taken.' });
        if (same) { g.inRound = g.inRound.map(x => x === same.pid ? id : x); if (g.spy === same.pid) g.spy = id; (p = same).pid = id; }
        else if (g.players.length >= 12) return c.send({ type: 'refused', why: 'The room is full.' });
        else g.players.push(p = { pid: id, name, score: 0, body: [...Array(12).keys()].map(i => i % BODIES).find(i => !g.players.some(x => x.body === i)) ?? g.players.length % BODIES });
      }
      p.face = String(m.face || '').slice(0, 80000);
      c.pid = id; conns.set(id, c); return update();
    }
    if (m.type === 'guess' && g.phase === 'play' && c.pid === g.spy) finish(m.place === g.place, `The Spy guessed “${String(m.place).slice(0, 30)}”`);
  }
  function start() {
    const list = places(g);
    g.inRound = g.players.filter(p => conns.has(p.pid)).map(p => p.pid);
    if (g.inRound.length < 3) return;
    const pick = a => a[crypto.getRandomValues(new Uint32Array(1))[0] % a.length];
    g.place = pick(list)[0]; g.spy = pick(g.inRound); g.first = pick(g.inRound);
    g.phase = 'play'; g.end = Date.now() + g.mins * 60000; g.round++;
    flash('Trust no one', 'Check your phone', 'night'); update();
  }
  function finish(spyWins, why) {
    g.phase = 'over'; g.spyWins = spyWins; g.why = why;
    g.players.filter(inRound).forEach(p => { if (spyWins === (p.pid === g.spy)) p.score += spyWins ? 2 : 1; });
    flash(spyWins ? 'The Spy wins!' : 'Spy defeated!', g.place, spyWins ? 'blood' : 'save'); confetti(); update();
  }
  function view(p) {
    const base = { phase: g.phase, me: { name: p.name, face: p.face, body: p.body }, custom: g.custom, round: g.round };
    if (g.phase === 'lobby' || !inRound(p)) return { ...base, waiting: true };
    const spy = p.pid === g.spy;
    return { ...base, spy, place: spy && g.phase !== 'over' ? null : g.place, spyWins: g.spyWins, why: g.why };
  }
  function update() {
    save();
    for (const p of g.players) { const c = conns.get(p.pid); if (c && c.open) c.send({ type: 'view', view: view(p) }); }
    render();
  }
  const left = () => { const s = Math.max(0, Math.ceil((g.end - Date.now()) / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  function clock() { const t = document.getElementById('clock'); if (t) t.textContent = g.end > Date.now() ? left() : 'Time! Vote now'; }

  function body() {
    if (g.phase === 'lobby') {
      const url = `${location.origin}${location.pathname}?game=spyfall&join=${g.code}`, q = qrcode(0, 'M'), n = g.players.filter(p => conns.has(p.pid)).length;
      q.addData(url); q.make();
      return `<div class="lobby"><section class="panel center"><h2>Scan to join</h2><div class="qr">${q.createSvgTag({ cellSize: 6, margin: 12, scalable: true })}</div><div class="code">${g.code}</div><a class="url" href="${url}" target="_blank">${url}</a></section>
        <section class="panel"><h2>Agents (${g.players.length})</h2><div class="sp-people">${g.players.map(p => person(p, `data-spy="kick" data-v="${esc(p.pid)}" title="Tap to remove"`)).join('')}</div>
        <h3>Round length</h3><div class="seg">${[6, 8, 10].map(m => `<button data-spy="mins" data-v="${m}" class="${g.mins === m ? 'on' : ''}">${m} min</button>`).join('')}</div>
        <h3>Family locations (inside jokes welcome)</h3><form id="add"><input id="loc" maxlength="24" placeholder="Grandma’s kitchen" autocomplete="off"><button class="btn ghost">Add</button></form>
        <p>${g.custom.map(c => `<button class="link" data-spy="unloc" data-v="${esc(c)}">⭐ ${esc(c)} ×</button>`).join(' ')}</p>
        <button class="btn big" data-spy="start" ${n < 3 ? 'disabled' : ''}>${n < 3 ? `Need ${3 - n} more` : 'Start round'}</button></section></div>`;
    }
    const players = g.players.filter(inRound);
    if (g.phase === 'play') {
      const first = g.players.find(p => p.pid === g.first);
      return `<div class="sp-play"><h1 id="clock">${left()}</h1><p class="note"><b>${esc(first ? first.name : '')}</b> asks first. To accuse someone, everyone else must agree, then tap them.</p>
        <div class="sp-people">${players.map(p => person(p, `data-spy="accuse" data-v="${esc(p.pid)}"`)).join('')}</div>
        <button class="btn ghost" data-spy="escape">No agreement: Spy escapes</button>${grid(g)}</div>`;
    }
    const spy = g.players.find(p => p.pid === g.spy);
    return `<div class="sp-play"><h1>${g.spyWins ? 'The Spy wins!' : 'The family wins!'}</h1><p class="note">${esc(g.why)}</p>
      <div class="sp-reveal">${spy ? person(spy) : ''}${locArt(g, g.place)}</div><p class="note">The Spy was <b>${esc(spy ? spy.name : '?')}</b> · Location: <b>${esc(g.place)}</b></p>
      <div class="sp-people">${players.map(p => person(p)).join('')}</div><button class="btn big" data-spy="lobby">Next round</button></div>`;
  }
  function render() {
    if (!g) return;
    document.body.className = 'host spy';
    ambience('dusk');
    const html = `<header><span class="brand">SPYFALL</span><span>Room ${g.code}</span><span><button class="link" data-spy="full">⛶ Full screen</button><button class="link" data-spy="quit">${g.phase === 'lobby' ? 'All games' : 'End round'}</button></span></header>${status ? `<div class="warn">${esc(status)}</div>` : ''}<main>${body()}</main>`;
    if (html.replace(/id="clock">[^<]*/, '') === last) return;
    last = html.replace(/id="clock">[^<]*/, '');
    const typed = document.getElementById('loc')?.value || '';
    app().innerHTML = html;
    const f = document.getElementById('add');
    if (f) {
      f.loc.value = typed;
      f.onsubmit = e => { e.preventDefault(); const v = f.loc.value.trim(); f.loc.value = ''; if (v && !places(g).some(p => p[0].toLowerCase() === v.toLowerCase())) { g.custom.push(v); update(); } };
    }
  }
  function hostClick(e) {
    const el = e.target.closest('[data-spy]');
    if (!el || el.disabled) return;
    const v = el.dataset.v, p = g.players.find(x => x.pid === v);
    switch (el.dataset.spy) {
      case 'full': document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); return;
      case 'mins': g.mins = +v; break;
      case 'unloc': g.custom = g.custom.filter(c => c !== v); break;
      case 'kick': if (!confirm(`Remove ${p.name}?`)) return; conns.get(v)?.send({ type: 'refused', why: 'The host removed you.' }); conns.delete(v); g.players = g.players.filter(x => x !== p); break;
      case 'start': return start();
      case 'accuse': if (!confirm(`Accuse ${p.name}? This ends the round.`)) return; return finish(v !== g.spy, `The family accused ${p.name}`);
      case 'escape': if (!confirm('End the round with no accusation?')) return; return finish(true, 'Nobody could agree');
      case 'lobby': g.phase = 'lobby'; break;
      case 'quit': if (g.phase === 'lobby') { location.href = location.pathname; return; } if (!confirm('End this round?')) return; g.phase = 'lobby'; break;
    }
    update();
  }

  /* ---------- Player (phone) ---------- */
  let code, me, link, conn, v, retry, refused = false;
  function join(room) {
    code = room.toUpperCase().replace(/[^A-Z0-9]/g, '');
    me = store.get('spy-player') || { pid: rand(20, 'abcdefghijklmnopqrstuvwxyz0123456789'), name: '', face: '' };
    document.body.className = 'phone spy';
    form();
    document.addEventListener('visibilitychange', () => { hide(); if (!document.hidden && v && !(conn && conn.open)) connect(); });
  }
  const hide = () => document.querySelector('.sp-secret')?.classList.remove('show');
  function form(problem = '') {
    app().innerHTML = `<main class="join"><h2>Spyfall · room ${esc(code)}</h2>${problem ? `<div class="warn">${esc(problem)}</div>` : ''}
      <p class="note">Put your face in the circle. Drag to move.</p><canvas id="cam" width="240" height="240"></canvas>
      <input id="zoom" type="range" min="1" max="4" step="0.05" value="1" aria-label="Zoom">
      <label class="btn ghost">📸 Take photo<input id="file" type="file" accept="image/*" capture="user" hidden></label>
      <form id="f"><input id="name" maxlength="14" placeholder="Your name" required value="${esc(me.name)}"><button class="btn big">Join game</button></form></main>`;
    const $ = id => document.getElementById(id), c = $('cam'), x = c.getContext('2d');
    let img = null, dx = 0, dy = 0, at = null;
    const draw = () => {
      x.clearRect(0, 0, 240, 240);
      if (!img) return;
      const s = Math.max(240 / img.width, 240 / img.height) * $('zoom').value, w = img.width * s, h = img.height * s;
      const mx = (w - 240) / 2, my = (h - 240) / 2;
      dx = Math.max(-mx, Math.min(mx, dx)); dy = Math.max(-my, Math.min(my, dy));
      x.drawImage(img, -mx + dx, -my + dy, w, h);
    };
    const load = src => { const i = new Image(); i.onload = () => { img = i; dx = dy = 0; draw(); }; i.src = src; };
    if (me.face) load(me.face);
    $('file').onchange = e => e.target.files[0] && load(URL.createObjectURL(e.target.files[0]));
    $('zoom').oninput = draw;
    c.onpointerdown = e => { at = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); };
    c.onpointermove = e => { if (!at) return; const k = 240 / c.clientWidth; dx += (e.clientX - at[0]) * k; dy += (e.clientY - at[1]) * k; at = [e.clientX, e.clientY]; draw(); };
    c.onpointerup = c.onpointercancel = () => at = null;
    $('f').onsubmit = e => {
      e.preventDefault();
      if (!img) return alert('Take a photo first!');
      me.name = $('name').value.trim(); me.face = c.toDataURL('image/jpeg', 0.8); store.set('spy-player', me);
      refused = false; UI.stayAwake(); app().innerHTML = '<main><p class="note">Connecting… keep the TV screen open.</p></main>'; connect();
    };
  }
  function connect() {
    clearTimeout(retry);
    if (link) { const old = link; link = null; old.destroy(); }
    const p = link = new Peer(window.PEER_OPTIONS);
    const again = () => { if (p === link && !refused) { clearTimeout(retry); retry = setTimeout(connect, 3000); } };
    retry = setTimeout(connect, 12000);
    p.on('open', () => {
      conn = p.connect(pid_(code), { reliable: true });
      conn.on('open', () => { clearTimeout(retry); conn.send({ type: 'hello', pid: me.pid, name: me.name, face: me.face }); });
      conn.on('data', m => {
        if (m.type === 'refused') { refused = true; v = null; p.destroy(); return form(m.why); }
        v = m.view; show();
      });
      conn.on('close', again);
    });
    p.on('error', again);
  }
  function show() {
    let inner;
    if (v.waiting) inner = `${person(v.me)}<h2>You’re in!</h2><p class="note">Watch the TV and wait for the next round.</p>`;
    else if (v.phase === 'over') inner = `<h2>${v.spyWins === v.spy ? '🏆 You won!' : 'You lost this one.'}</h2>${locArt(v, v.place)}<p class="note">${esc(v.why)}. Location: <b>${esc(v.place)}</b></p>`;
    else inner = `<div class="sp-secret"><div class="hid">${person(v.me)}</div><div class="shown">${v.spy ? '<h1>🕵️ You are the SPY</h1><p>Blend in and work out where everyone is.</p>' : `${locArt(v, v.place)}<h1>${esc(v.place)}</h1><p>One person doesn’t know this. Find them!</p>`}</div></div>
      <button class="btn big" id="hold">👁 Hold to see your role</button>
      <details><summary>${v.spy ? 'Location list, and make your guess' : 'Location list'}</summary>${v.spy ? '<p class="note">Guessing reveals you and ends the round.</p>' : ''}${grid(v, true)}</details>`;
    app().innerHTML = `<header><span class="brand">SPYFALL</span><span>${esc(v.me.name)}</span></header><main>${inner}</main>`;
    const b = document.getElementById('hold');
    if (b) {
      b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); document.querySelector('.sp-secret').classList.add('show'); };
      b.onpointerup = b.onpointercancel = b.onlostpointercapture = hide;
      b.oncontextmenu = e => e.preventDefault();
    }
    // Everyone can tap the list, so tapping never gives the Spy away. Only the Spy's tap does anything.
    document.querySelectorAll('.sp-places button').forEach(el => el.onclick = () => {
      if (v.spy && v.phase === 'play' && confirm(`Guess “${el.dataset.v}”?`)) conn.send({ type: 'guess', place: el.dataset.v });
    });
  }
  return { host, join, hasSaved: () => !!store.get(KEY) };
})();
