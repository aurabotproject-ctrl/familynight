window.Player = (function () {
  const { app, esc, store, rand, peerId, confetti, flash, ambience, burst } = UI;
  let code, me, peer, conn, view = null, problem = '', screenKey = '', sceneId = '', retry = null, joined = false, holding = false;

  function start(roomCode) {
    code = roomCode.toUpperCase().replace(/[^A-Z0-9]/g, '');
    me = store.get('mafia-player') || { pid: rand(20, 'abcdefghijklmnopqrstuvwxyz0123456789'), name: '' };
    document.body.className = 'phone';
    if (me.code === code && me.name) connect(); else form();
    document.addEventListener('visibilitychange', () => { if (!document.hidden && joined && !(conn && conn.open)) connect(); });
    window.addEventListener('pagehide', () => conn && conn.close());
  }

  function form() {
    joined = false; screenKey = '';
    app().innerHTML = `<main class="join">${Art.html('logo', 'hero')}<h2>Join room <span class="code">${esc(code)}</span></h2>
      ${problem ? `<div class="warn">${esc(problem)}</div>` : ''}
      <form id="f"><input id="name" maxlength="14" placeholder="Your name" autocomplete="off" required value="${esc(me.name)}"><button class="btn big">Join game</button></form></main>`;
    document.getElementById('f').onsubmit = e => {
      e.preventDefault();
      const n = document.getElementById('name').value.trim();
      if (!n) return;
      me.name = n; me.code = code; problem = ''; store.set('mafia-player', me);
      UI.stayAwake(); connect();
    };
  }

  function connect() {
    joined = true;
    clearTimeout(retry);
    if (!view) waiting('Connecting\u2026'); else banner('Reconnecting\u2026');
    if (peer) { const old = peer; peer = null; old.destroy(); }
    const p = peer = new Peer(window.PEER_OPTIONS);
    const again = () => { if (p !== peer || !joined) return; banner('Reconnecting\u2026'); clearTimeout(retry); retry = setTimeout(connect, 3000); };
    retry = setTimeout(connect, 12000);
    p.on('open', () => {
      if (p !== peer) return;
      const c = conn = p.connect(peerId(code), { reliable: true });
      c.on('open', () => { clearTimeout(retry); banner(''); c.send({ type: 'hello', pid: me.pid, name: me.name }); });
      c.on('data', msg => { if (p !== peer) return; receive(msg); });
      c.on('close', again);
      c.on('error', again);
    });
    p.on('error', err => {
      if (p !== peer) return;
      if (err.type === 'peer-unavailable' && !view) waiting('Looking for the host\u2026 check the narrator\u2019s screen is open.');
      again();
    });
  }

  function receive(msg) {
    if (msg.type === 'refused') { joined = false; problem = msg.why; view = null; clearTimeout(retry); peer.destroy(); peer = null; return form(); }
    if (msg.type === 'view') { view = msg.view; render(); }
  }
  function send(m) { if (conn && conn.open) conn.send(m); }
  function banner(t) {
    let b = document.getElementById('banner');
    if (!t) return b && b.remove();
    if (!b) { b = document.createElement('div'); b.id = 'banner'; document.body.appendChild(b); }
    b.textContent = t;
  }
  function waiting(t) {
    screenKey = '';
    app().innerHTML = `<main>${Art.html('logo', 'hero pulse')}<p class="note">${t}</p></main>`;
  }

  /* The hold-to-reveal card. It shows the logo unless a finger is on the button. */
  function secret(v) {
    const r = Game.ROLES[v.me.role];
    const mates = v.mates.length ? `<p>Your partner: <b>${v.mates.map(m => esc(m.name)).join(', ')}</b></p>` : '';
    const checks = v.checks.length ? `<ul>${v.checks.map(c => `<li>${esc(c.name)}: <b>${c.mafia ? 'MAFIA' : 'not Mafia'}</b></li>`).join('')}</ul>` : '';
    return `<div class="secret"><div class="face front">${Art.html('logo', 'hero')}</div>
      <div class="face back ${v.me.role}">${Art.html(r.art, 'hero')}<h1>${r.name}</h1><p>${r.blurb}</p>${mates}${checks}</div></div>
      <button class="btn big hold" id="hold">\ud83d\udc41 Hold to see your role</button>`;
  }

  const scene = (art, title, text = '', cls = '') => `<div class="scene ${cls}">${Art.html(art, 'hero')}<h1>${title}</h1>${text ? `<p>${text}</p>` : ''}</div>`;

  function screen(v) {
    const r = v.report;
    if (v.phase === 'lobby') return scene('logo', `You\u2019re in, ${esc(v.me.name)}!`, `${v.count} players in the room. Waiting for the narrator to start.`);
    if (v.phase === 'over') {
      const won = (v.me.role === 'mafia') === (v.winner === 'mafia');
      return scene('win-' + v.winner, v.winner === 'mafia' ? 'The Mafia wins!' : 'The Town wins!', won ? '\ud83c\udfc6 You won!' : 'You lost this one.', 'win ' + v.winner) +
        `<ul class="roster">${v.reveal.map(p => `<li class="${p.alive ? '' : 'dead'}"><b>${esc(p.name)}</b><small class="tag ${p.role}">${Game.ROLES[p.role].name}</small></li>`).join('')}</ul>`;
    }
    const died = r && r.kind === 'morning' ? r.died : r && r.kind === 'vote' ? r.out : null;
    const was = died && died.role ? ` They were the ${Game.ROLES[died.role].name}.` : '';
    if (v.phase === 'story') return v.me.alive
      ? scene('morning', 'Good morning!', 'Look at the TV. The narrator has a story to tell\u2026')
      : scene('death', 'You\u2019re a ghost now', 'Shhh. No spoilers!', 'dead-screen');
    if (!v.me.alive) {
      const just = died && died.seat === v.me.seat;
      return scene('death', just ? (v.phase === 'morning' ? 'You died in the night!' : 'You were voted out!') : 'You\u2019re a ghost now',
        'Stay silent. No talking, no voting. Enjoy the show.', 'dead-screen' + (just ? ' shake' : ''));
    }
    if (v.phase === 'roles') return `<h2>Your secret role</h2>` + secret(v) + `<p class="note">Don\u2019t let anyone peek.</p>`;
    if (v.phase === 'morning') {
      if (died) return scene('death', `${esc(died.name)} died`, 'They didn\u2019t survive the night.' + was, 'shake');
      return r.saved ? scene('saved', 'Saved!', 'Someone was attacked, but the Medic got there in time.') : scene('morning', 'Good morning!', 'Everybody survived the night.');
    }
    if (v.phase === 'day') return `<h2>Discussion time</h2><p class="note">Argue, accuse, then vote out loud.</p>` + secret(v);
    if (v.phase === 'verdict') return died ? scene('death', `${esc(died.name)} is out`, 'The town has spoken.' + was) : scene('hung', 'Hung vote!', 'Nobody leaves today.');
    if (v.phase === 'night') {
      const t = v.turn;
      if (!t) return `<h2>\ud83c\udf19 Night ${v.round}</h2><p class="note">Eyes closed. Listen to the narrator.</p>` + secret(v);
      const title = { mafia: 'Who do you eliminate?', medic: 'Who do you save?', investigator: 'Who do you check?' }[t.step];
      const done = t.step === 'investigator' && t.chosen !== null;
      const locked = done || (t.step === 'mafia' && t.agreed && t.team > 1);
      let note = '';
      if (done) {
        const c = v.checks[v.checks.length - 1];
        note = `<div class="result ${c.mafia ? 'bad' : 'good'}">${esc(c.name)} is ${c.mafia ? 'MAFIA! \ud83d\udd2a' : 'not Mafia \u2714'}</div><p class="note">Now close your eyes.</p>`;
      } else if (t.step === 'mafia' && t.team > 1) {
        const mate = t.mateVotes[0];
        const who = mate && mate.seat !== null ? t.targets.find(p => p.seat === mate.seat) : null;
        note = t.agreed ? '<div class="result good">Agreed! Close your eyes.</div>'
          : who ? `<div class="result bad">${esc(mate.by)} wants ${esc(who.name)}. You must agree!</div>`
            : `<div class="status">Waiting for ${esc(mate ? mate.by : 'your partner')}<span class="dots"><i></i><i></i><i></i></span></div>`;
      } else if (t.chosen !== null) note = '<p class="note">Locked in. You can change it until the narrator moves on.</p>';
      else if (t.selfUsed) note = '<p class="note">You\u2019ve already saved yourself once this game.</p>';
      return `<div class="turn ${t.step}">${Art.html(Game.ROLES[t.step].art, 'small')}<h2>${title}</h2>${note}
        <div class="targets">${t.targets.map(p => {
          const picked = t.mateVotes.filter(m => m.seat === p.seat).map(m => `<small class="mate">\ud83d\udc49 ${esc(m.by)}</small>`).join('');
          return `<button class="card ${t.chosen === p.seat ? 'chosen' : ''} ${picked ? 'mate-pick' : ''}" data-pick="${p.seat}" ${locked ? 'disabled' : ''}><b>${esc(p.name)}</b>${p.seat === v.me.seat ? '<small>(you)</small>' : ''}${picked}</button>`;
        }).join('')}</div></div>`;
    }
  }

  /* Title cards on phones never depend on a player's role. */
  function celebrate(v) {
    const r = v.report;
    if (v.phase === 'roles') flash('Shhh!', 'Your secret role is ready', 'night');
    else if (v.phase === 'night') flash('Night falls', 'Close your eyes', 'night');
    else if (v.phase === 'morning' && r.died) { flash(r.died.seat === v.me.seat ? 'You died!' : 'Eliminated', r.died.seat === v.me.seat ? '' : r.died.name, 'blood'); burst(['\ud83d\udc7b', '\u2728']); }
    else if (v.phase === 'morning' && r.saved) { flash('Saved!', '', 'save'); burst(['\ud83d\udc96', '\ud83e\ude79']); }
    else if (v.phase === 'verdict' && r.out) { flash('Voted out', r.out.name, 'blood'); burst(['\ud83d\udc49', '\ud83d\udca5']); }
    else if (v.phase === 'over') { confetti(); burst(['\ud83c\udfc6', '\u2b50', '\ud83c\udf89']); }
  }

  function render() {
    const html = screen(view);
    // Redraw only on real changes so a held button isn't pulled out from under a finger.
    if (html === screenKey) return;
    screenKey = html;
    holding = false;
    app().innerHTML = `<header><span class="brand">MAFIA NIGHT</span><span>${esc(view.me.name)}</span></header><main>${html}</main>`;
    document.body.className = view.phase === 'night' ? 'phone night' : 'phone';
    ambience(view.phase === 'night' ? 'night' : ['story', 'morning', 'day'].includes(view.phase) ? 'day' : 'dusk');
    // Entrance animation and title card only when the scene changes, not on every tap.
    const id = view.phase + view.round;
    if (id !== sceneId) { document.querySelector('main').classList.add('enter'); sceneId = id; celebrate(view); }
    bindHold();
  }

  function bindHold() {
    const b = document.getElementById('hold');
    if (!b) return;
    const box = document.querySelector('.secret');
    const set = on => {
      holding = on;
      box.classList.toggle('show', on);
      if (on && view.phase === 'roles' && !view.me.seen) pendingSeen = true;
      if (!on && pendingSeen) { pendingSeen = false; send({ type: 'seen' }); }
    };
    b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { } set(true); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) b.addEventListener(ev, () => holding && set(false));
    b.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); set(true); } });
    b.addEventListener('keyup', () => holding && set(false));
    b.addEventListener('contextmenu', e => e.preventDefault());
  }
  let pendingSeen = false;
  const hide = () => { const s = document.querySelector('.secret'); if (s) s.classList.remove('show'); holding = false; };
  document.addEventListener('visibilitychange', hide);
  window.addEventListener('blur', hide);
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-pick]');
    if (el && !el.disabled && view && view.turn) send({ type: 'pick', step: view.turn.step, seat: +el.dataset.pick, round: view.round });
  });

  return { start };
})();
