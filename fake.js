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

  /* ---------- The shared drawing ---------- */
  // A line is a flat list [x1, y1, x2, y2, …] on a 1000 × 750 sheet, so it looks the same on every screen.
  const path = pts => pts && pts.length > 1 ? `M${pts[0]} ${pts[1]}L${pts.length > 2 ? pts.slice(2).join(' ') : `${pts[0]} ${pts[1]}`}` : '';
  const sheet = (strokes, live, ink) => `<svg class="fa-paper" viewBox="0 0 1000 750" role="img" aria-label="The drawing">${strokes.map(s => `<path d="${path(s.pts)}" stroke="${INK[s.ink][1]}"/>`).join('')}<path class="live" d="${path(live)}" stroke="${INK[ink || 0][1]}"/></svg>`;
  const clean = pts => Array.isArray(pts) && pts.length > 1 && pts.length <= 1200 && pts.length % 2 === 0 && pts.every(n => Number.isInteger(n) && n >= 0 && n <= 1000) ? pts : null;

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
    g.strokes ||= []; g.round ||= 0;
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
    if ((m.type === 'stroke' || m.type === 'done') && g.phase === 'draw' && c.pid === current().pid && m.round === g.round && m.turn === g.turn) {
      if (m.type === 'done') { g.live = clean(m.pts) || g.live; return next(); }
      g.live = clean(m.pts); store.set(KEY, g);
      // Only redraw the new line, so the TV does not rebuild while someone is drawing.
      return document.querySelector('.fa-paper .live')?.setAttribute('d', path(g.live));
    }
    if (m.type === 'vote' && g.phase === 'vote' && g.order.includes(c.pid) && g.order.includes(m.id) && m.id !== c.pid) {
      g.votes[c.pid] = m.id;
      return voters().every(id => g.votes[id]) ? count() : update();
    }
    if (m.type === 'guess' && g.phase === 'guess' && c.pid === g.fake) { g.guess = String(m.text || '').slice(0, 30); update(); }
  }
  function start() {
    const order = shuffle(g.players.filter(p => conns.has(p.pid)).map(p => p.pid));
    if (order.length < 3) return;
    const name = s => s.slice(s.indexOf(':') + 1).trim().toLowerCase();
    const all = [...new Map([...WORDS, ...(window.FAKE_WORDS || []), ...g.extra.split('\n')].map(s => s.trim()).filter(s => /^[^:]+:.*\S/.test(s)).map(s => [name(s), s])).values()];
    let used = [...new Set([...(store.get('fake-used') || []), ...g.used.map(name)])];
    let pool = all.filter(s => !used.includes(name(s)));
    if (!pool.length) { used = []; g.used = []; pool = all; }
    const pick = shuffle(pool)[0], i = pick.indexOf(':');
    g.used.push(pick); store.set('fake-used', [...used, name(pick)]);
    Object.assign(g, { cat: pick.slice(0, i).replace(/^category\s*/i, '') || pick.slice(0, i), word: pick.slice(i + 1).trim(), order, fake: shuffle(order)[0], turn: 0, votes: {}, guess: '', phase: 'draw', strokes: [], live: null, round: g.round + 1, end: Date.now() + g.secs * 1000 });
    flash('Get ready to draw', 'Check your phone', 'night'); update();
  }
  function next() {
    if (g.live) g.strokes.push({ ink: current().ink, pts: g.live });
    g.live = null; g.turn++; g.end = Date.now() + g.secs * 1000;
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
    const base = { phase: g.phase, me: p, round: g.round };
    if (g.phase === 'lobby' || !g.order.includes(p.pid)) return { ...base, waiting: true };
    const fake = p.pid === g.fake;
    return { ...base, fake, cat: g.cat, strokes: g.strokes, live: g.phase === 'draw' && current().pid === p.pid ? g.live : null, word: fake && g.phase !== 'over' ? null : g.word, turn: g.turn, mine: g.phase === 'draw' && current().pid === p.pid, voted: g.votes[p.pid], others: g.phase === 'vote' ? g.order.filter(id => id !== p.pid).map(by) : [], fakeWins: g.fakeWins, why: g.why, guess: g.guess };
  }
  function update() {
    store.set(KEY, g);
    for (const p of g.players) { const c = conns.get(p.pid); if (c && c.open) c.send({ type: 'view', view: view(p) }); }
    render();
  }
  const left = () => { const s = Math.ceil((g.end - Date.now()) / 1000); return s > 0 ? String(s) : 'Time’s up!'; };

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
      return `<div class="fa-stage">${sheet(g.strokes, g.live, p.ink)}<aside><h2>Category: ${esc(g.cat)}</h2><h1 id="clock">${left()}</h1>${person(p)}<p class="note"><b style="color:${INK[p.ink][1]};background:#fff;padding:0 8px">${esc(p.name)}</b> draws one line. Lap ${Math.floor(g.turn / g.order.length) + 1} of 2.</p><button class="btn big" data-fa="next">Next artist</button></aside></div>${players}`;
    }
    if (g.phase === 'vote') return `<h1>Who is the Fake?</h1><p class="note">Talk it out, then vote on your phone. ${Object.keys(g.votes).length} of ${voters().length} voted.</p>${sheet(g.strokes)}${players}<button class="btn ghost" data-fa="count">Count votes now</button>`;
    const f = by(g.fake);
    if (g.phase === 'guess') return `<h1>Caught!</h1>${sheet(g.strokes)}${f ? person(f) : ''}${g.guess ? `<p class="note">Guess: <b>${esc(g.guess)}</b> · Word: <b>${esc(g.word)}</b></p><button class="btn big" data-fa="right">Close enough: Fake wins</button><button class="btn ghost" data-fa="wrong">Wrong: artists win</button>` : '<p class="note">Fake Artist, type your guess on your phone.</p><button class="btn ghost" data-fa="wrong">No guess: artists win</button>'}`;
    return `<h1>${g.fakeWins ? 'The Fake Artist wins!' : 'The artists win!'}</h1><p class="note">${esc(g.why)}</p>${sheet(g.strokes)}${f ? person(f) : ''}<p class="note">was the Fake. The word was <b>${esc(g.word)}</b>.</p>${players}<button class="btn big" data-fa="lobby">Next round</button>`;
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
  let draft = { key: '', pts: [] }, drawing = null;   // my line this turn, and the finger drawing it
  function join(room) {
    code = room.toUpperCase().replace(/[^A-Z0-9]/g, '');
    me = store.get('fake-player') || { pid: rand(20, 'abcdefghijklmnopqrstuvwxyz0123456789'), name: '', face: '' };
    document.body.className = 'phone fake';
    form();
    document.addEventListener('visibilitychange', () => { if (!document.hidden && v && !(conn && conn.open)) connect(); });
  }
  function form(problem = '') {
    app().innerHTML = `<main class="join"><h2>Fake Artist · room ${esc(code)}</h2>${problem ? `<div class="warn">${esc(problem)}</div>` : ''}
      <p class="note">Put your face in the circle. Drag to move, pinch to resize.</p><canvas id="cam" width="240" height="240"></canvas>
      <input id="zoom" type="range" min="1" max="4" step="0.05" value="1" aria-label="Zoom">
      <label class="btn ghost">📸 Take photo<input id="file" type="file" accept="image/*" capture="user" hidden></label>
      <form id="f"><input id="name" maxlength="14" placeholder="Your name" required value="${esc(me.name)}"><button class="btn big">Join game</button></form></main>`;
    const $ = id => document.getElementById(id), pic = Face.picker($('cam'), $('zoom'), $('file'), me.face);
    $('f').onsubmit = e => {
      e.preventDefault();
      if (!pic.ready()) return alert('Take a photo first!');
      me.name = $('name').value.trim(); me.face = pic.save(); store.set('fake-player', me);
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
    const key = `${v.round}:${v.turn}`;
    if (drawing !== null && v.mine && key === draft.key) return;   // don't rebuild under a moving finger
    drawing = null;
    if (v.mine && draft.key !== key) draft = { key, pts: v.live ? [...v.live] : [] };
    let inner;
    if (v.waiting) inner = `${person(v.me)}${Face.button}<h2>You’re in!</h2><p class="note">Watch the TV and wait for the next round.</p>`;
    else if (v.phase === 'over') inner = `<h2>${v.fakeWins === v.fake ? '🏆 You won!' : 'You lost this one.'}</h2><p class="note">${esc(v.why)} The word was <b>${esc(v.word)}</b>.</p>${sheet(v.strokes)}`;
    else {
      inner = `${person(v.me)}<p class="note">Category: <b>${esc(v.cat)}</b></p><div id="secret" hidden><h1>${v.fake ? '🤫 You are the Fake Artist' : esc(v.word)}</h1></div><button class="btn ghost" id="hold">👁 Hold to see your word</button>`;
      if (v.mine) inner = `<h2>Your turn: draw one line</h2>${sheet(v.strokes, draft.pts, v.me.ink)}<div class="fa-tools"><button class="btn ghost" id="redo" ${draft.pts.length ? '' : 'disabled'}>Redo line</button><button class="btn" id="done" ${draft.pts.length ? '' : 'disabled'}>Done</button></div>` + inner.slice(person(v.me).length);
      if (v.phase === 'vote' || v.phase === 'guess') inner += sheet(v.strokes);
      if (v.phase === 'vote') inner += `<h2>${v.voted ? 'Vote in. Tap to change.' : 'Who is the Fake?'}</h2><div class="sp-people">${v.others.map(p => person(p, `data-vote="${esc(p.pid)}" ${v.voted === p.pid ? 'aria-pressed="true"' : ''}`)).join('')}</div>`;
      if (v.phase === 'guess') inner += v.fake && !v.guess ? '<form id="g"><input id="word" maxlength="30" placeholder="What was the word?" required><button class="btn big">Guess</button></form>' : '<h2>Watch the TV</h2>';
    }
    app().innerHTML = `<header><span class="brand">FAKE ARTIST</span><span>${esc(v.me.name)}</span></header><main class="join">${inner}</main>`;
    const fix = app().querySelector('[data-face]');
    if (!fix) Face.close();   // the round has started
    else fix.onclick = () => Face.editor(app().querySelector('.sp-person > span'), me.face, face => {
      me.face = face; store.set('fake-player', me);
      if (conn && conn.open) conn.send({ type: 'hello', pid: me.pid, name: me.name, face });
    });
    const $ = id => document.getElementById(id), b = $('hold');
    if (b) {
      b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); $('secret').hidden = false; };
      b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => $('secret').hidden = true;
      b.oncontextmenu = e => e.preventDefault();
    }
    if ($('done')) pad($('done'), $('redo'));
    if ($('g')) $('g').onsubmit = e => { e.preventDefault(); conn.send({ type: 'guess', text: $('word').value }); };
    document.querySelectorAll('[data-vote]').forEach(el => el.onclick = () => conn.send({ type: 'vote', id: el.dataset.vote }));
  }
  function pad(done, redo) {
    const svg = app().querySelector('.fa-paper'), line = svg.querySelector('.live');
    let sent = 0;
    const send = type => { if (conn && conn.open) conn.send({ type, round: v.round, turn: v.turn, pts: draft.pts }); };
    const paint = () => { line.setAttribute('d', path(draft.pts)); done.disabled = redo.disabled = !draft.pts.length; };
    const add = e => {
      const r = svg.getBoundingClientRect(), p = draft.pts;
      const at = (n, max) => Math.round(Math.max(0, Math.min(max, n)));
      const x = at((e.clientX - r.left) / r.width * 1000, 1000), y = at((e.clientY - r.top) / r.height * 750, 750);
      if (p.length && Math.hypot(x - p[p.length - 2], y - p[p.length - 1]) < 5) return;
      p.push(x, y);
      if (p.length > 1100) draft.pts = p.filter((_, i) => (i >> 1) % 2 === 0 || i >= p.length - 2);   // very long line: thin it out
    };
    svg.classList.add('mine');
    svg.onpointerdown = e => {
      if (drawing !== null || draft.pts.length) return;   // one line only
      e.preventDefault(); drawing = e.pointerId; svg.setPointerCapture(e.pointerId); add(e); paint();
    };
    svg.onpointermove = e => {
      if (e.pointerId !== drawing) return;
      add(e); paint();
      if (Date.now() - sent > 80) { sent = Date.now(); send('stroke'); }
    };
    svg.onpointerup = svg.onpointercancel = e => {
      if (e.pointerId !== drawing) return;
      drawing = null; send('stroke'); show();
    };
    svg.oncontextmenu = e => e.preventDefault();
    redo.onclick = () => { draft.pts = []; paint(); send('stroke'); };
    done.onclick = () => send('done');
  }
  return { host, join, hasSaved: () => !!store.get(KEY) };
})();
