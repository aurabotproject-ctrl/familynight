window.Fake = (function () {
  const { app, esc, store, rand, confetti, flash, ambience } = UI;
  const pid_ = c => 'family-fake-v1-' + c, KEY = 'fake-host';
  const INK = [['Red','#e5243b'],['Blue','#1d6fe0'],['Green','#1a9e55'],['Black','#111'],['Orange','#f57c00'],['Purple','#7b2cbf'],['Pink','#f0509a'],['Brown','#8d5524'],['Sky blue','#22b8e6'],['Yellow','#e0b000'],['Grey','#777'],['Lime','#7cb518']];
  const ICONS = ['🎨','🚕','🗽','🌭','🎷','🐦','🛹','🎩'];
  // AI-written starter prompts. Add more in the lobby.
  const WORDS = 'Food:Sushi,Food:Pancakes,Food:Hot dog,Food:Spaghetti,Animals:Octopus,Animals:Giraffe,Animals:Penguin,Animals:Snail,New York:Statue of Liberty,New York:Yellow taxi,New York:Subway,New York:Skyscraper,Transport:Hot air balloon,Transport:Tractor,Transport:Submarine,At home:Toaster,At home:Bathtub,At home:Vacuum cleaner,At home:Alarm clock,Nature:Volcano,Nature:Rainbow,Nature:Waterfall,Sport:Surfing,Sport:Bowling,Sport:Skiing,Jobs:Firefighter,Jobs:Dentist,Jobs:Astronaut,Fairy tales:Dragon,Fairy tales:Mermaid,Fairy tales:Castle,Holidays:Snowman,Holidays:Birthday cake,Holidays:Campfire,Music:Drum kit,Music:Guitar'.split(',');
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // Face hole for each body on the sheet: [across %, down %, width %] of that cell. Nudge these if your art differs.
  const HOLES = [[53.5, 39.2, 48.6], [51.3, 39.1, 48.4], [52.0, 39.2, 47.6], [49.6, 39.6, 49.1], [50.7, 38.4, 48.1], [52.5, 39.2, 48.6], [52.0, 38.4, 48.1], [51.3, 39.3, 48.4]];
  const avatar = p => { const [x, y, w] = HOLES[p.body]; return `<span class="fa-av" style="border-color:${INK[p.ink][1]};--x:${x}%;--y:${y}%;--w:${w}"><em>${ICONS[p.body]}</em>${/^data:image\/jpeg;base64,[\w+/=]+$/.test(p.face) ? `<img class="face" src="${p.face}" alt="">` : ''}<i class="body" style="background-position:${(p.body % 4) * 100 / 3}% ${p.body < 4 ? 0 : 100}%"></i></span>`; };
  const person = (p, attrs = 'disabled') => `<button class="sp-person" ${attrs}>${avatar(p)}<b>${esc(p.name)}</b><small>${INK[p.ink][0]} pen${p.score ? ` · ★ ${p.score}` : ''}</small></button>`;

  /* ---------- Host (TV) ---------- */
  let g, peer, status = 'Connecting…';
  const conns = new Map();
  const by = id => g.players.find(p => p.pid === id);
  const current = () => by(g.order[g.turn % g.order.length]);
  const voters = () => g.order.filter(id => conns.has(id));

  function host(resume) {
    g = (resume && store.get(KEY)) || { code: rand(5, 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'), players: [], phase: 'lobby', secs: 20, extra: '', used: [], order: [], votes: {} };
    document.addEventListener('click', hostClick);
    setInterval(() => { const t = document.getElementById('clock'); if (t) t.textContent = left(); }, 500);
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
      let p = by(id);
      if (!p) {
        const same = g.players.find(x => x.name.toLowerCase() === name.toLowerCase());
        if (same && conns.has(same.pid)) return c.send({ type: 'refused', why: 'That name is taken.' });
        if (same) {
          g.order = g.order.map(x => x === same.pid ? id : x); if (g.fake === same.pid) g.fake = id;
          (p = same).pid = id;
        } else {
          if (g.players.length >= 12) return c.send({ type: 'refused', why: 'The room is full.' });
          const ink = INK.findIndex((_, i) => !g.players.some(x => x.ink === i));
          g.players.push(p = { pid: id, name, score: 0, ink, body: ink % ICONS.length });
        }
      }
      p.face = String(m.face || '').slice(0, 80000);
      c.pid = id; conns.set(id, c); return update();
    }
    if (m.type === 'done' && g.phase === 'draw' && c.pid === current().pid && m.turn === g.turn) return next();
    if (m.type === 'vote' && g.phase === 'vote' && g.order.includes(c.pid) && g.order.includes(m.id) && m.id !== c.pid) {
      g.votes[c.pid] = m.id;
      return voters().every(id => g.votes[id]) ? count() : update();
    }
    if (m.type === 'guess' && g.phase === 'guess' && c.pid === g.fake) { g.guess = String(m.text || '').slice(0, 30); update(); }
  }
  function start() {
    const order = shuffle(g.players.filter(p => conns.has(p.pid)).map(p => p.pid));
    if (order.length < 3) return;
    const all = [...WORDS, ...g.extra.split('\n')].map(s => s.trim()).filter(s => /^[^:]+:.*\S/.test(s));
    let pool = all.filter(s => !g.used.includes(s));
    if (!pool.length) { g.used = []; pool = all; }
    const pick = shuffle(pool)[0], i = pick.indexOf(':');
    g.used.push(pick);
    Object.assign(g, { cat: pick.slice(0, i).replace(/^category\s*/i, '') || pick.slice(0, i), word: pick.slice(i + 1).trim(), order, fake: shuffle(order)[0], turn: 0, votes: {}, guess: '', phase: 'draw', end: Date.now() + g.secs * 1000 });
    flash('Grab your pens', 'Check your phone', 'night'); update();
  }
  function next() {
    g.turn++; g.end = Date.now() + g.secs * 1000;
    if (g.turn >= g.order.length * 2) { g.phase = 'vote'; flash('Who is faking?', 'Vote on your phone', 'night'); }
    update();
  }
  function count() {
    const n = {};
    Object.values(g.votes).forEach(id => n[id] = (n[id] || 0) + 1);
    const top = Math.max(0, ...Object.values(n)), leaders = Object.keys(n).filter(id => n[id] === top);
    if (leaders.length === 1 && leaders[0] === g.fake) { g.phase = 'guess'; flash('Caught!', 'But can they guess the word?', 'save'); return update(); }
    finish(true, 'The Fake Artist slipped past the vote.');
  }
  function finish(fakeWins, why) {
    Object.assign(g, { phase: 'over', fakeWins, why });
    g.order.map(by).filter(Boolean).forEach(p => { if (fakeWins === (p.pid === g.fake)) p.score += fakeWins ? 2 : 1; });
    flash(fakeWins ? 'The Fake wins!' : 'Artists win!', g.word, fakeWins ? 'blood' : 'save'); confetti(); update();
  }
  function view(p) {
    const base = { phase: g.phase, me: p };
    if (g.phase === 'lobby' || !g.order.includes(p.pid)) return { ...base, waiting: true };
    const fake = p.pid === g.fake;
    return { ...base, fake, cat: g.cat, word: fake && g.phase !== 'over' ? null : g.word, turn: g.turn, mine: g.phase === 'draw' && current().pid === p.pid, voted: g.votes[p.pid], others: g.phase === 'vote' ? g.order.filter(id => id !== p.pid).map(by) : [], fakeWins: g.fakeWins, why: g.why, guess: g.guess };
  }
  function update() {
    store.set(KEY, g);
    for (const p of g.players) { const c = conns.get(p.pid); if (c && c.open) c.send({ type: 'view', view: view(p) }); }
    render();
  }
  const left = () => { const s = Math.ceil((g.end - Date.now()) / 1000); return s > 0 ? String(s) : 'Pens up!'; };

  function screen() {
    if (g.phase === 'lobby') {
      const url = `${location.origin}${location.pathname}?game=fake&join=${g.code}`, q = qrcode(0, 'M'), n = g.players.filter(p => conns.has(p.pid)).length;
      q.addData(url); q.make();
      return `<div class="lobby"><section class="panel center"><h2>Scan to join</h2><div class="qr">${q.createSvgTag({ cellSize: 6, margin: 12, scalable: true })}</div><div class="code">${g.code}</div><a class="url" href="${url}" target="_blank">${url}</a></section>
        <section class="panel"><h2>Artists (${g.players.length})</h2><div class="sp-people">${g.players.map(p => person(p, `data-fa="kick" data-v="${esc(p.pid)}" title="Tap to remove"`)).join('')}</div>
        <h3>Seconds per line</h3><div class="seg">${[10, 20, 30].map(s => `<button data-fa="secs" data-v="${s}" class="${g.secs === s ? 'on' : ''}">${s}</button>`).join('')}</div>
        <h3>Extra words (one “Category: Word” per line)</h3><textarea id="extra" rows="3" placeholder="Family: Grandpa’s shed">${esc(g.extra)}</textarea>
        <button class="btn big" data-fa="start" ${n < 3 ? 'disabled' : ''}>${n < 3 ? `Need ${3 - n} more` : 'Start round'}</button></section></div>`;
    }
    const players = `<div class="sp-people">${g.order.map(by).filter(Boolean).map(p => person(p)).join('')}</div>`;
    if (g.phase === 'draw') {
      const p = current();
      return `<h2>Category: ${esc(g.cat)}</h2><h1 id="clock">${left()}</h1>${person(p)}<p class="note"><b style="color:${INK[p.ink][1]};background:#fff;padding:0 8px">${esc(p.name)}</b> draws one line. Lap ${Math.floor(g.turn / g.order.length) + 1} of 2.</p><button class="btn big" data-fa="next">Next artist</button>${players}`;
    }
    if (g.phase === 'vote') return `<h1>Who is the Fake?</h1><p class="note">Talk it out, then vote on your phone. ${Object.keys(g.votes).length} of ${voters().length} voted.</p>${players}<button class="btn ghost" data-fa="count">Count votes now</button>`;
    const f = by(g.fake);
    if (g.phase === 'guess') return `<h1>Caught!</h1>${f ? person(f) : ''}${g.guess ? `<p class="note">Guess: <b>${esc(g.guess)}</b> · Word: <b>${esc(g.word)}</b></p><button class="btn big" data-fa="right">Close enough: Fake wins</button><button class="btn ghost" data-fa="wrong">Wrong: artists win</button>` : '<p class="note">Fake Artist, type your guess on your phone.</p><button class="btn ghost" data-fa="wrong">No guess: artists win</button>'}`;
    return `<h1>${g.fakeWins ? 'The Fake Artist wins!' : 'The artists win!'}</h1><p class="note">${esc(g.why)}</p>${f ? person(f) : ''}<p class="note">was the Fake. The word was <b>${esc(g.word)}</b>.</p>${players}<button class="btn big" data-fa="lobby">Next round</button>`;
  }
  function render() {
    if (!g) return;
    document.body.className = 'host fake';
    ambience('dusk');
    app().innerHTML = `<header><span class="brand">FAKE ARTIST</span><span>Room ${g.code}</span><span><button class="link" data-fa="full">⛶ Full screen</button><button class="link" data-fa="quit">${g.phase === 'lobby' ? 'All games' : 'End round'}</button></span></header>${status ? `<div class="warn">${esc(status)}</div>` : ''}<main><div class="${g.phase === 'lobby' ? '' : 'sp-play'}" style="width:100%">${screen()}</div></main>`;
    const t = document.getElementById('extra');
    if (t) t.oninput = () => { g.extra = t.value; store.set(KEY, g); };
  }
  function hostClick(e) {
    const el = e.target.closest('[data-fa]');
    if (!el || el.disabled) return;
    const v = el.dataset.v;
    switch (el.dataset.fa) {
      case 'full': document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); return;
      case 'secs': g.secs = +v; break;
      case 'kick': if (!confirm(`Remove ${by(v).name}?`)) return; conns.get(v)?.send({ type: 'refused', why: 'The host removed you.' }); conns.delete(v); g.players = g.players.filter(p => p.pid !== v); break;
      case 'start': return start();
      case 'next': return next();
      case 'count': return count();
      case 'right': return finish(true, 'Caught, but guessed the word.');
      case 'wrong': return finish(false, 'Caught, and missed the word.');
      case 'lobby': g.phase = 'lobby'; break;
      case 'quit': if (g.phase === 'lobby') { location.href = location.pathname; return; } if (!confirm('End this round?')) return; g.phase = 'lobby'; break;
    }
    update();
  }

  /* ---------- Player (phone) ---------- */
  let code, me, link, conn, v, retry, refused = false;
  function join(room) {
    code = room.toUpperCase().replace(/[^A-Z0-9]/g, '');
    me = store.get('fake-player') || { pid: rand(20, 'abcdefghijklmnopqrstuvwxyz0123456789'), name: '', face: '' };
    document.body.className = 'phone fake';
    form();
    document.addEventListener('visibilitychange', () => { if (!document.hidden && v && !(conn && conn.open)) connect(); });
  }
  function form(problem = '') {
    app().innerHTML = `<main class="join"><h2>Fake Artist · room ${esc(code)}</h2>${problem ? `<div class="warn">${esc(problem)}</div>` : ''}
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
      me.name = $('name').value.trim(); me.face = c.toDataURL('image/jpeg', 0.8); store.set('fake-player', me);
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
    else if (v.phase === 'over') inner = `<h2>${v.fakeWins === v.fake ? '🏆 You won!' : 'You lost this one.'}</h2><p class="note">${esc(v.why)} The word was <b>${esc(v.word)}</b>.</p>`;
    else {
      inner = `${person(v.me)}<p class="note">Category: <b>${esc(v.cat)}</b></p><div id="secret" hidden><h1>${v.fake ? '🤫 You are the Fake Artist' : esc(v.word)}</h1></div><button class="btn ghost" id="hold">👁 Hold to see your word</button>`;
      if (v.mine) inner += '<h2>Your turn: draw one line</h2><button class="btn big" id="done">Done</button>';
      if (v.phase === 'vote') inner += `<h2>${v.voted ? 'Vote in. Tap to change.' : 'Who is the Fake?'}</h2><div class="sp-people">${v.others.map(p => person(p, `data-vote="${esc(p.pid)}" ${v.voted === p.pid ? 'aria-pressed="true"' : ''}`)).join('')}</div>`;
      if (v.phase === 'guess') inner += v.fake && !v.guess ? '<form id="g"><input id="word" maxlength="30" placeholder="What was the word?" required><button class="btn big">Guess</button></form>' : '<h2>Watch the TV</h2>';
    }
    app().innerHTML = `<header><span class="brand">FAKE ARTIST</span><span>${esc(v.me.name)}</span></header><main class="join">${inner}</main>`;
    const $ = id => document.getElementById(id), b = $('hold');
    if (b) {
      b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); $('secret').hidden = false; };
      b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => $('secret').hidden = true;
      b.oncontextmenu = e => e.preventDefault();
    }
    if ($('done')) $('done').onclick = () => conn.send({ type: 'done', turn: v.turn });
    if ($('g')) $('g').onsubmit = e => { e.preventDefault(); conn.send({ type: 'guess', text: $('word').value }); };
    document.querySelectorAll('[data-vote]').forEach(el => el.onclick = () => conn.send({ type: 'vote', id: el.dataset.vote }));
  }
  return { host, join, hasSaved: () => !!store.get(KEY) };
})();
