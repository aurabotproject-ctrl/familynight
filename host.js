window.Host = (function () {
  const { app, esc, store, rand, peerId, confetti, flash, ambience, burst } = UI;
  const KEY = 'mafia-host';
  let g, peer, status = 'Connecting\u2026', lastKey = null, lastHtml = '', spark = null;
  const conns = new Map();   // player id -> open connection
  const sent = new Map();    // player id -> last view sent

  function start(resume) {
    const saved = store.get(KEY);
    g = resume && saved ? saved : Game.newGame(rand(5, 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'));
    lastKey = sceneKey();
    open();
    update();
    window.addEventListener('beforeunload', () => peer && peer.destroy());
  }

  function open() {
    peer = new Peer(peerId(g.code), window.PEER_OPTIONS);
    peer.on('open', () => { status = ''; render(); });
    peer.on('connection', conn => {
      conn.on('data', msg => receive(conn, msg));
      conn.on('close', () => drop(conn));
      conn.on('error', () => drop(conn));
    });
    peer.on('disconnected', () => setTimeout(() => !peer.destroyed && peer.reconnect(), 1500));
    peer.on('error', err => {
      if (err.type === 'unavailable-id') { status = 'Reclaiming your room\u2026'; peer.destroy(); setTimeout(open, 3000); }
      else if (err.type !== 'peer-unavailable') { status = 'Connection problem: ' + err.type + '. Retrying\u2026'; if (peer.destroyed) setTimeout(open, 3000); }
      render();
    });
  }

  function drop(conn) {
    if (conn.pid && conns.get(conn.pid) === conn) { conns.delete(conn.pid); sent.delete(conn.pid); render(); }
  }
  const refuse = (conn, why) => { conn.send({ type: 'refused', why }); };

  function receive(conn, msg) {
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'hello') {
      const pid = String(msg.pid || '').slice(0, 40);
      const name = String(msg.name || '').trim().slice(0, 14);
      if (!pid) return;
      let p = g.players.find(x => x.pid === pid);
      if (!p) {
        if (!name) return refuse(conn, 'Type a name to join.');
        const same = g.players.find(x => x.name.toLowerCase() === name.toLowerCase());
        if (same && same.open) { p = same; p.pid = pid; p.open = false; }
        else if (same) return refuse(conn, 'That name is taken. If it\u2019s you, ask the narrator to tap \u201cLet back in\u201d.');
        else if (g.phase !== 'lobby') return refuse(conn, 'This game has already started. Join the next one!');
        else if (g.players.length >= 20) return refuse(conn, 'The room is full.');
        else g.players.push(p = { pid, name, seat: g.nextSeat++, alive: true, role: null, seen: false, checks: [] });
      }
      conn.pid = pid;
      const old = conns.get(pid);
      conns.set(pid, conn);
      sent.delete(pid);
      if (old && old !== conn) old.close();
      return update();
    }
    const p = g.players.find(x => x.pid === conn.pid);
    if (!p || conns.get(p.pid) !== conn) return;
    if (msg.type === 'seen' && !p.seen) { p.seen = true; update(); }
    if (msg.type === 'pick' && msg.round === g.round && Game.pick(g, msg.step, msg.seat, p)) update();
  }

  function update() {
    store.set(KEY, g);
    for (const p of g.players) {
      const conn = conns.get(p.pid);
      if (!conn || !conn.open) continue;
      const view = Game.viewFor(g, p), json = JSON.stringify(view);
      if (sent.get(p.pid) !== json) { conn.send({ type: 'view', view }); sent.set(p.pid, json); }
    }
    render();
  }

  function joinUrl() { return `${location.origin}${location.pathname}?join=${g.code}`; }
  function qrSvg() {
    const q = qrcode(0, 'M'); q.addData(joinUrl()); q.make();
    return q.createSvgTag({ cellSize: 6, margin: 12, scalable: true });
  }
  const name = seat => esc(Game.bySeat(g, seat).name);
  const dot = p => conns.has(p.pid) ? '<i class="dot on" title="connected"></i>' : '<i class="dot" title="disconnected"></i>';
  const script = t => `<div class="script"><span>Read aloud</span><p>${t}</p></div>`;
  const big = (label, act, on = true) => `<button class="btn big" data-act="${act}" ${on ? '' : 'disabled'}>${label}</button>`;
  /* TV layout: picture on one side, words and buttons on the other. */
  const stage = (art, inner) => `<div class="stage"><div class="picture">${Art.html(art, 'poster')}</div><div class="side">${inner}</div></div>`;

  /* The TV is seen by everyone, so player cards never show roles. */
  function cards(seats, act) {
    return `<div class="grid">` + g.players.map(p => {
      const can = seats.includes(p.seat);
      return `<button class="card ${p.alive ? '' : 'dead'}" ${can ? `data-act="${act}" data-seat="${p.seat}"` : 'disabled'}>
        ${dot(p)}<b>${esc(p.name)}</b>${p.alive ? '' : '<small>\u2620 out</small>'}</button>`;
    }).join('') + `</div>`;
  }
  const offline = () => g.players.filter(p => !conns.has(p.pid)).map(p =>
    `<div class="warn">${esc(p.name)} is disconnected. <button class="link" data-act="free" data-seat="${p.seat}">${p.open ? 'Waiting for them to rejoin\u2026' : 'Let back in'}</button></div>`).join('');

  const SPARKS = {
    place: ['the bakery', 'the town fountain', 'the karaoke bar', 'grandma\u2019s garden', 'the cheese museum', 'the bowling alley', 'a hot air balloon', 'the library', 'the dumpling stall', 'the circus tent'],
    prop: ['a runaway wheel of cheese', 'a suspiciously slippery banana peel', 'an army of angry geese', 'a giant custard pie', 'a haunted accordion', 'an exploding pi\u00f1ata', 'a very enthusiastic vacuum cleaner', 'a falling disco ball', 'a mountain of dumplings', 'a rogue shopping trolley'],
    clue: ['a single pink feather', 'half a moustache', 'one soggy sock', 'glitter. Everywhere.', 'a kazoo still warm', 'a trail of popcorn', 'a tiny hat', 'a lipstick kiss on the window']
  };
  const roll = () => { const pick = a => a[Math.floor(Math.random() * a.length)]; spark = { place: pick(SPARKS.place), prop: pick(SPARKS.prop), clue: pick(SPARKS.clue) }; };

  /* Hold-to-peek, for the narrator while everyone\u2019s eyes are shut. */
  function peek() {
    const n = g.night, r = g.report;
    let text;
    if (g.phase === 'story') text = r.died !== null ? `${name(r.died)} dies` : r.saved ? `${name(r.attacked)} was attacked, but SAVED` : 'Nobody was attacked';
    else text = n.kill === null ? 'Nobody was attacked' : n.kill === n.save ? `${name(n.kill)} was attacked, but SAVED` : `${name(n.kill)} dies`;
    return `<button class="peek" data-peek><span class="closed">\ud83e\udd2b Narrator: hold to peek at what happened</span><span class="open">${text}</span></button>`;
  }

  /* Phone trouble: the narrator can enter a choice. Nothing is highlighted on the TV. */
  function fallback(step) {
    const t = Game.targets(g, step);
    if (step === 'investigator' || !t.length) return '';
    return `<details class="fallback"><summary>Phone not working? Enter the choice here</summary><div class="grid">${t.map(x => `<button class="card" data-act="pick" data-seat="${x}">${name(x)}</button>`).join('')}</div></details>`;
  }

  function lobby() {
    const s = g.settings, need = Game.minPlayers(s.mafiaCount, s.firstVote), n = g.players.length;
    const check = (k, label) => `<label class="check"><input type="checkbox" data-set="${k}" ${s[k] ? 'checked' : ''}> ${label}</label>`;
    return `<div class="lobby">
      <section class="panel center"><h2>Scan to join</h2><div class="qr">${qrSvg()}</div>
        <div class="code">${g.code}</div><a class="url" href="${joinUrl()}" target="_blank">${joinUrl()}</a></section>
      <section class="panel"><h2>Players (${n})</h2>
        <ul class="chips">${g.players.map(p => `<li>${dot(p)}<b>${esc(p.name)}</b><button data-act="kick" data-seat="${p.seat}" aria-label="Remove ${esc(p.name)}">\u00d7</button></li>`).join('') || '<li class="muted">Waiting for players\u2026</li>'}</ul>
        <h3>How many Mafia?</h3><div class="seg">${[1, 2].map(m => `<button data-act="mafia" data-n="${m}" class="${s.mafiaCount === m ? 'on' : ''}">${m}</button>`).join('')}</div>
        <h3>First vote</h3><div class="seg">${[[1, 'After night 1'], [2, 'After night 2']].map(([v, label]) => `<button data-act="firstvote" data-n="${v}" class="${(s.firstVote || 1) === v ? 'on' : ''}">${label}</button>`).join('')}</div>
        <p class="muted small">${s.firstVote === 2 ? 'Easier for the Mafia: two nights before anyone is voted out.' : 'Harder for the Mafia: voting starts on the first morning.'}</p>
        ${check('medicRepeat', 'Medic can save the same person two nights in a row')}${check('revealOnDeath', 'Reveal a role when that player is out')}
        <p class="muted small">The Medic can save themselves once per game.</p>
        ${big(n < need ? `Need ${need - n} more` : 'Start game', 'start', n >= need)}</section></div>`;
  }

  function night() {
    const step = g.step;
    if (step === 'close') return stage('night', `<h2>Night ${g.round}</h2>` + script('Night falls on the town. <b>Everybody, close your eyes.</b>') + big('Wake the Mafia', 'next'));
    if (step === 'dawn') return stage('night', script('Investigator, close your eyes. <b>Everybody keep your eyes closed\u2026</b>') + peek() +
      `<p class="note">Peek, dream up your story, then wake the town.</p>` + big('\u2600 Wake everyone up', 'next'));
    const done = { mafia: g.night.kill, medic: g.night.save, investigator: g.night.check }[step] !== null;
    const [art, title, line, label] = {
      mafia: ['role-mafia', 'Mafia', '<b>Mafia, open your eyes.</b> Silently choose who to eliminate on your phones.' + (g.settings.mafiaCount > 1 ? ' You must agree.' : ''), 'Next: Medic'],
      medic: ['role-medic', 'Medic', 'Mafia, close your eyes. <b>Medic, open your eyes.</b> Who will you save?', 'Next: Investigator'],
      investigator: ['role-investigator', 'Investigator', 'Medic, close your eyes. <b>Investigator, open your eyes.</b> Who do you want to check?', 'End the night']
    }[step];
    return stage(art, `<h2>${title}</h2>` + script(line) +
      `<div class="status ${done ? 'done' : ''}">${done ? '\u2714 Choice locked in' : 'Choosing<span class="dots"><i></i><i></i><i></i></span>'}</div>` +
      big(label, 'next', Game.canAdvance(g)) + `<p class="note small">Nobody opened their eyes? Pause a few seconds, then carry on.</p>` + fallback(step));
  }

  function body() {
    const r = g.report;
    switch (g.phase) {
      case 'lobby': return lobby();
      case 'roles': {
        const seen = g.players.filter(p => p.seen).length;
        return stage('logo', `<h2>Secret roles</h2>` + script('Check your role in secret. Hold the button on your phone, and let go to hide it.') +
          `<div class="meter"><i style="width:${100 * seen / g.players.length}%"></i></div><p class="note">${seen} of ${g.players.length} have looked</p>` + cards([], '') + big('Begin the first night', 'night'));
      }
      case 'night': return night();
      case 'story': return stage('morning', `<h2>Good morning!</h2>` +
        script('The sun rises over the town\u2026 Narrator, <b>tell us what happened in the night!</b> Make it wild, silly and dramatic.') +
        `<div class="sparks"><span>Story sparks</span><p>\ud83d\udccd ${spark.place}</p><p>\ud83c\udfad ${spark.prop}</p><p>\ud83d\udd0d ${spark.clue}</p><button class="link" data-act="spark">\ud83c\udfb2 New sparks</button></div>` +
        peek() + big('\ud83e\udd41 Reveal what happened', 'reveal'));
      case 'morning': {
        const art = r.died !== null ? 'death' : r.saved ? 'saved' : 'morning';
        const title = r.died !== null ? `${name(r.died)} is gone!` : r.saved ? 'Saved!' : 'All safe!';
        const role = r.died !== null && g.settings.revealOnDeath ? ` They were the <b>${Game.ROLES[Game.bySeat(g, r.died).role].name}</b>.` : '';
        const line = r.died !== null ? `<b>${name(r.died)}</b> didn\u2019t make it through the night.${role}`
          : r.saved ? 'Someone was attacked, but <b>the Medic saved them!</b>' : '<b>Nobody died.</b>';
        return stage(art, `<h1 class="headline">${title}</h1>` + script(line) + (!Game.winnerOf(g) && !Game.votingOpen(g) ? '<p class="note">No vote yet. The town has to survive one more night.</p>' : '') +
          big(Game.winnerOf(g) ? 'Reveal the winner' : Game.votingOpen(g) ? 'Start the discussion' : 'Night falls \u2192', 'day'));
      }
      case 'day': return stage('vote', `<h2>Discussion time</h2>` + script('<b>Discuss!</b> Who is Mafia? When you\u2019re ready, vote.') +
        `<p class="note">Narrator: tap the player who was voted out.</p>` + cards(Game.alive(g).map(p => p.seat), 'vote') +
        `<button class="btn ghost" data-act="hung">\u2696 Hung vote: nobody goes</button>`);
      case 'verdict': {
        const out = r.out !== null;
        const line = out ? `The town has spoken. <b>${name(r.out)}</b> is out.` + (g.settings.revealOnDeath ? ` They were the <b>${Game.ROLES[Game.bySeat(g, r.out).role].name}</b>.` : '') : '<b>Hung vote.</b> Nobody leaves today.';
        return stage(out ? 'death' : 'hung', `<h1 class="headline">${out ? `${name(r.out)} is out!` : 'Hung vote!'}</h1>` + script(line) + big(Game.winnerOf(g) ? 'Reveal the winner' : 'Night falls \u2192', 'after'));
      }
      case 'over': return `<div class="win ${g.winner}">` + stage('win-' + g.winner, `<h1 class="headline">${g.winner === 'mafia' ? 'The Mafia wins!' : 'The Town wins!'}</h1>
        <div class="grid cast-reveal">${g.players.map((p, i) => `<div class="card ${p.alive ? '' : 'dead'}" style="animation-delay:${.3 + i * .18}s">${Art.html(Game.ROLES[p.role].art, 'mini')}<b>${esc(p.name)}</b><small class="tag ${p.role}">${Game.ROLES[p.role].name}</small></div>`).join('')}</div>
        <ul class="log">${g.log.map(l => `<li>${esc(l)}</li>`).join('')}</ul>${big('Play again with same players', 'again')}`) + `</div>`;
    }
  }

  const sceneKey = () => [g.phase, g.step, g.round].join();
  /* Title card and effects, played once when the scene changes. */
  function celebrate() {
    const r = g.report;
    if (g.phase === 'night' && g.step === 'close') flash('Night falls', 'Round ' + g.round, 'night');
    else if (g.phase === 'story') flash('Morning!', 'The narrator has a tale to tell', 'day');
    else if (g.phase === 'morning' && r.died !== null) { flash('Eliminated', Game.bySeat(g, r.died).name, 'blood'); burst(['\ud83d\udc7b', '\ud83d\udca8', '\u2728']); }
    else if (g.phase === 'morning' && r.saved) { flash('Saved!', 'The Medic strikes', 'save'); burst(['\ud83d\udc96', '\ud83e\ude79', '\u2728']); }
    else if (g.phase === 'day') flash('Who did it?', 'Discuss and vote', 'day');
    else if (g.phase === 'verdict' && r.out !== null) { flash('Voted out', Game.bySeat(g, r.out).name, 'blood'); burst(['\ud83d\udc49', '\ud83d\udca5']); }
    else if (g.phase === 'verdict') { flash('Hung vote', 'Nobody leaves', 'night'); burst(['\u2753', '\ud83e\udd37']); }
    else if (g.phase === 'over') { flash(g.winner === 'mafia' ? 'Mafia wins' : 'Town wins', '', g.winner === 'mafia' ? 'blood' : 'save'); confetti(); burst(['\ud83c\udfc6', '\u2b50', '\ud83c\udf89'], 40); }
  }

  function render() {
    if (!g) return;
    const fresh = sceneKey() !== lastKey;
    if (g.phase === 'story' && (fresh || !spark)) roll();
    document.body.className = g.phase === 'night' ? 'host night' : 'host';
    ambience(g.phase === 'night' ? 'night' : ['story', 'morning', 'day'].includes(g.phase) ? 'day' : 'dusk');
    const inGame = !['lobby', 'over'].includes(g.phase);
    const html = `<header><span class="brand">MAFIA NIGHT</span><span>${inGame && g.round ? 'Round ' + g.round : 'Room ' + g.code}</span>
      <span><button class="link" data-act="full">\u26f6 Full screen</button><button class="link" data-act="quit">${g.phase === 'lobby' ? 'Close room' : 'End game'}</button></span></header>
      ${status ? `<div class="warn">${esc(status)}</div>` : ''}<main class="${fresh ? 'enter' : ''}">${body()}${offline()}</main>`;
    const same = html.replace('<main class="enter">', '<main class="">');
    if (same !== lastHtml) { app().innerHTML = html; lastHtml = same; }
    if (fresh) { lastKey = sceneKey(); celebrate(); }
  }

  /* Holding the peek button shows the secret; letting go hides it at once. */
  const unpeek = () => document.querySelectorAll('.peek.show').forEach(e => e.classList.remove('show'));
  document.addEventListener('pointerdown', e => { const b = e.target.closest('[data-peek]'); if (b) { e.preventDefault(); b.classList.add('show'); } });
  for (const ev of ['pointerup', 'pointercancel']) document.addEventListener(ev, unpeek);
  document.addEventListener('pointermove', e => { if (!e.target.closest('[data-peek]')) unpeek(); });
  window.addEventListener('blur', unpeek);

  let lastTap = 0;
  function act(el) {
    const d = el.dataset, seat = d.seat ? +d.seat : null;
    // Stops a double tap from skipping a whole step.
    if (['next', 'day', 'after', 'night', 'reveal'].includes(d.act)) { if (Date.now() - lastTap < 450) return; lastTap = Date.now(); }
    switch (d.act) {
      case 'mafia': g.settings.mafiaCount = +d.n; break;
      case 'firstvote': g.settings.firstVote = +d.n; break;
      case 'start': Game.start(g); break;
      case 'night': Game.beginNight(g); break;
      case 'pick': Game.pick(g, g.step, seat); break;
      case 'next': Game.advance(g); break;
      case 'day': Game.beginDay(g); break;
      case 'reveal': Game.reveal(g); break;
      case 'spark': roll(); break;
      case 'full': document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); return;
      case 'vote': if (!confirm(`Vote out ${Game.bySeat(g, seat).name}?`)) return; Game.vote(g, seat); break;
      case 'hung': if (!confirm('Record a hung vote?')) return; Game.vote(g, null); break;
      case 'after': Game.afterVerdict(g); break;
      case 'again': Game.backToLobby(g); break;
      case 'free': Game.bySeat(g, seat).open = true; break;
      case 'kick': {
        const p = Game.bySeat(g, seat), c = conns.get(p.pid);
        g.players = g.players.filter(x => x !== p); conns.delete(p.pid); sent.delete(p.pid);
        if (c) { refuse(c, 'The narrator removed you from the room.'); setTimeout(() => c.close(), 500); }
        break;
      }
      case 'quit':
        if (!confirm(g.phase === 'lobby' ? 'Close this room?' : 'End this game and return to the lobby?')) return;
        if (g.phase !== 'lobby') { Game.backToLobby(g); break; }
        conns.forEach(c => refuse(c, 'The narrator closed the room.'));
        store.del(KEY); setTimeout(() => location.href = location.pathname, 300); return;
    }
    update();
  }
  document.addEventListener('click', e => { const el = e.target.closest('[data-act]'); if (g && el && !el.disabled) act(el); });
  document.addEventListener('change', e => { const k = e.target.dataset.set; if (g && k) { g.settings[k] = e.target.checked; update(); } });

  return { start, hasSaved: () => !!store.get(KEY) };
})();
