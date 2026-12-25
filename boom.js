/* Two Rooms and a Boom. Original game by Alan Gerding and Sean McCoy (Tuesday Knight Games). Unofficial family version. */
window.Boom = (function () {
  const { app, esc, store, rand, confetti, flash, ambience, burst } = UI;
  const pid_ = c => 'family-boom-v1-' + c, KEY = 'boom-host', MIN = 6, MAX = 20;
  const ROOMS = { A: 'The Pancake Bunker', B: 'The Disco Submarine' };
  // cell = position on images/boom/roles (4 across, 2 down).
  const ROLES = {
    president: { name: 'President', team: 'blue', cell: 0, icon: '🎩', card: 'K♠', goal: 'Stay out of the Bomber’s room at the end.', flavor: ['You were elected for your excellent hair. Now protect it.', 'You have signed 400 laws today, mostly about snacks. Do not explode.', 'Your bodyguard called in sick. Trust nobody.'] },
    doctor: { name: 'Doctor', team: 'blue', cell: 1, icon: '🩺', card: 'Q♠', goal: 'Card share with the President before the end, or Blue loses.', flavor: ['The President has a bad case of the hiccups. Only you can help.', 'Your stethoscope is a bendy straw, but your heart is in it.', 'Find the President. The medicine tastes like bananas.'] },
    blue: { name: 'Blue Agent', team: 'blue', cell: 2, icon: '🕶️', card: '♠♣ 2–10', goal: 'Keep the Bomber and President apart.', flavor: ['You own sunglasses and a lot of confidence.', 'Your secret handshake has eleven steps. Nobody remembers step six.', 'You were trained to protect, and also to make great sandwiches.'] },
    gambler: { name: 'Gambler', team: 'grey', cell: 3, icon: '🎲', card: 'Joker', goal: 'Before the reveal, guess who wins. Guess right and you win.', flavor: ['You bet your lunch money on everything.', 'You have no team, only hunches.', 'Your lucky sock has never let you down. Twice.'] },
    bomber: { name: 'Bomber', team: 'red', cell: 4, icon: '💣', card: 'K♥', goal: 'Be in the President’s room at the end.', flavor: ['Your bomb is mostly glitter, but SO MUCH glitter.', 'Tick, tock. Try not to look like you are ticking.', 'You packed a surprise. The President hates surprises.'] },
    engineer: { name: 'Engineer', team: 'red', cell: 5, icon: '🔧', card: 'Q♥', goal: 'Card share with the Bomber before the end, or Red loses.', flavor: ['The bomb is missing one wire. You have it in your pocket.', 'You fix everything with tape. Find the Bomber.', 'Without you the big boom is just a tiny fizz.'] },
    red: { name: 'Red Agent', team: 'red', cell: 6, icon: '😈', card: '♥♦ 2–10', goal: 'Get the Bomber into the President’s room.', flavor: ['You practise your evil laugh in the shower.', 'Your poker face needs work. A lot of work.', 'You joined for the matching red jackets.'] },
    spyB: { name: 'Blue Spy', team: 'blue', cell: 7, icon: '🥸', card: 'J♥', goal: 'You are BLUE, but your colour shows RED. Fool the Red Team.', flavor: ['Your fake moustache is very convincing from far away.'] },
    spyR: { name: 'Red Spy', team: 'red', cell: 7, icon: '🥸', card: 'J♠', goal: 'You are RED, but your colour shows BLUE. Fool the Blue Team.', flavor: ['You have three passports and one very large hat.'] }
  };
  const TEAM = { blue: 'Blue Team', red: 'Red Team', grey: 'Grey' };
  const shown = r => r === 'spyB' ? 'red' : r === 'spyR' ? 'blue' : ROLES[r].team;   // what a colour share shows
  const LOOKS = ['🦄', '🐸', '🤖', '🦖', '🐙', '🧁', '👽', '🦩'];                        // lobby characters (images/boom/lobby)
  const rnd = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ---------- rules ---------- */
  function deck(n, o) {
    const d = ['president', 'bomber'];
    if (o.docs) d.push('doctor', 'engineer');
    if (o.spies && n >= 10) d.push('spyB', 'spyR');
    if ((n - d.length) % 2) d.push('gambler');
    while (d.length < n) d.push('blue', 'red');
    return d;
  }
  const minutes = o => o.rounds === 5 ? [5, 4, 3, 2, 1] : [3, 2, 1];
  const hostages = (n, i, rounds) => n <= 10 ? 1 : (rounds === 5 ? [2, 2, 1, 1, 1] : [2, 1, 1])[i];

  const art = {};   // scene sheets: url or nothing
  let assets = false;
  function loadArt(redraw) {
    Sprites.onLoad(redraw);
    if (assets) return;
    assets = true;
    Sprites.add('lobby', 'images/boom/lobby'); Sprites.add('roles', 'images/boom/roles');
    ['rooms', 'moments', 'endings'].forEach(k => Sprites.first('images/boom/' + k).then(f => { if (f) { art[k] = f.url; redraw(); } }));
  }
  // Each scene sheet holds two pictures, top and bottom.
  const scene = (sheet, half, icon, cls = '') => art[sheet] ? `<i class="bm-scene ${cls}" style="background-image:url(${art[sheet]});background-position:0 ${half * 100}%"></i>` : `<i class="bm-scene stand ${cls}">${icon}</i>`;
  const look = p => Sprites.figure('lobby', p.body % 8, p.face, LOOKS[p.body % 8], p.body * 47);
  const roleFig = (p, r) => Sprites.figure('roles', ROLES[r].cell, p.face, ROLES[r].icon, ROLES[r].team === 'red' ? 350 : ROLES[r].team === 'blue' ? 215 : 0);
  const person = (p, attrs = '', tag = '') => `<button class="sp-person" ${attrs || 'disabled'}>${look(p)}<b class="nm">${esc(p.name)}</b>${tag}</button>`;
  const roleCard = (p, r, flavor = 0) => `<div class="bm-card ${ROLES[r].team}">${roleFig(p, r)}<h2>${ROLES[r].name}</h2><small>${TEAM[ROLES[r].team]}</small><p class="goal">${ROLES[r].goal}</p><p class="flavor">${ROLES[r].flavor[flavor % ROLES[r].flavor.length]}</p></div>`;
  const clockText = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

  /* ---------- sound ---------- */
  let audio, muted = false;
  function tone(freq, secs, type = 'square', vol = .15, delay = 0) {
    if (muted || !audio) return;
    const t = audio.currentTime + delay, o = audio.createOscillator(), v = audio.createGain();
    o.type = type; o.frequency.value = freq; v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + secs);
    o.connect(v).connect(audio.destination); o.start(t); o.stop(t + secs);
  }
  const buzzer = () => { tone(140, 1.2, 'sawtooth', .3); tone(147, 1.2, 'square', .2); };
  const kaboom = () => { for (let i = 0; i < 14; i++) tone(40 + Math.random() * 120, .5 + Math.random(), 'sawtooth', .22, i * .05); };
  const fanfare = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .5, 'triangle', .25, i * .15));
  const wake = () => { try { audio = audio || new AudioContext(); audio.resume(); } catch { } };

  /* ---------- Host (TV) ---------- */
  let g, peer, status = 'Connecting…', last = '', lastSec = -1;
  const conns = new Map();
  const by = id => g.players.find(p => p.pid === id);
  const playing = () => g.inGame.map(by).filter(Boolean);
  const inRoom = r => playing().filter(p => p.room === r);
  const size = () => g.manual ? g.count : g.inGame.length;
  const need = () => Math.min(hostages(size(), g.round, g.opts.rounds), Math.floor(size() / 2) - 1);
  const online = () => g.players.filter(p => conns.has(p.pid));
  const msLeft = () => g.paused ?? Math.max(0, g.end - Date.now());

  function host(resume) {
    g = (resume && store.get(KEY)) || { code: rand(5, 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'), players: [], phase: 'lobby', count: 8, opts: { rounds: 3, deal: 'phones', docs: true, spies: false }, inGame: [] };
    document.addEventListener('click', hostClick);
    document.addEventListener('pointerdown', wake);
    wake(); loadArt(() => { last = ''; render(); });
    setInterval(clock, 200);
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
  function rename(from, to) {
    const swap = x => x === from ? to : x;
    g.inGame = g.inGame.map(swap);
    if (g.leaders) for (const r of 'AB') { g.leaders[r] = swap(g.leaders[r]); g.picks[r] = g.picks[r].map(swap); }
    g.votes = {};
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
        if (same) { rename(same.pid, id); (p = same).pid = id; }
        else if (g.players.length >= MAX) return c.send({ type: 'refused', why: 'The room is full.' });
        else {
          const used = k => g.players.filter(x => x.body % 8 === k).length;
          const body = [...Array(8).keys()].sort((a, b) => used(a) - used(b) || a - b)[0];
          g.players.push(p = { pid: id, name, score: 0, body });
        }
      }
      p.face = String(m.face || '').slice(0, 80000);
      c.pid = id; conns.set(id, c); return update();
    }
    const p = by(c.pid);
    if (!p || conns.get(p.pid) !== c || !g.inGame.includes(p.pid)) return;
    if (m.type === 'usurp' && g.phase === 'round') usurp(p, by(m.id));
    if (m.type === 'pick' && g.phase === 'hostage' && g.leaders[p.room] === p.pid) pick(p.room, m.id);
    if (m.type === 'lock' && g.phase === 'hostage' && g.leaders[p.room] === p.pid) lock(p.room);
    if (m.type === 'bet' && g.phase === 'final' && p.role === 'gambler' && ['blue', 'red', 'none'].includes(m.v)) { g.ans.bet = m.v; update(); }
  }
  /* More than half a room pointing at one person makes them leader. */
  function usurp(voter, target) {
    if (!target || target.room !== voter.room || !g.inGame.includes(target.pid)) return;
    g.votes[voter.pid] = target.pid;
    const room = inRoom(voter.room);
    if (room.filter(p => g.votes[p.pid] === target.pid).length > room.length / 2 && g.leaders[voter.room] !== target.pid) {
      g.leaders[voter.room] = target.pid;
      room.forEach(p => delete g.votes[p.pid]);
    }
    update();
  }
  function pick(r, id) {
    const p = by(id);
    if (g.locked[r] || !p || p.room !== r || id === g.leaders[r]) return;
    const list = g.picks[r];
    if (list.includes(id)) g.picks[r] = list.filter(x => x !== id);
    else g.picks[r] = [...list, id].slice(-need());
    update();
  }
  function lock(r) {
    if (g.picks[r].length !== need()) return;
    g.locked[r] = true;
    if (g.locked.A && g.locked.B) return exchange();
    update();
  }
  function exchange() {
    g.swapped = { A: g.picks.A.map(id => by(id)).filter(Boolean), B: g.picks.B.map(id => by(id)).filter(Boolean) };
    g.swapped.A.forEach(p => p.room = 'B'); g.swapped.B.forEach(p => p.room = 'A');
    g.swapped = { A: g.picks.A, B: g.picks.B };
    g.phase = 'swap'; flash('Swap!', 'Hostages, change rooms', 'day'); tone(440, .2); tone(660, .4, 'square', .15, .2); update();
  }
  function deal() {
    const list = shuffle(online().map(p => p.pid));
    g.manual = g.opts.deal === 'cards' && list.length < MIN;
    if (!g.manual && list.length < MIN) return;
    g.inGame = g.manual ? [] : list;
    const n = size(), roles = shuffle(deck(n, g.opts)), seats = shuffle(g.inGame);
    g.players.forEach(p => { p.role = null; p.room = null; });
    seats.forEach((id, i) => { const p = by(id); p.room = i < Math.ceil(n / 2) ? 'A' : 'B'; p.flavor = rnd(3); });
    if (g.opts.deal === 'phones') g.inGame.forEach((id, i) => by(id).role = roles[i]);
    Object.assign(g, { phase: 'deal', round: 0, votes: {}, picks: { A: [], B: [] }, locked: {}, ans: {}, swapped: null, winner: null, paused: null });
    g.leaders = { A: inRoom('A')[rnd(Math.max(1, inRoom('A').length))]?.pid, B: inRoom('B')[rnd(Math.max(1, inRoom('B').length))]?.pid };
    flash('Top secret', g.opts.deal === 'phones' ? 'Check your phone' : 'Deal the cards', 'night'); update();
  }
  function startRound() {
    Object.assign(g, { phase: 'round', end: Date.now() + minutes(g.opts)[g.round] * 60000, paused: null, votes: {}, picks: { A: [], B: [] }, locked: {} });
    lastSec = -1;
    flash(`Round ${g.round + 1}`, 'Go!', 'day'); buzzer(); update();
  }
  function endRound() {
    g.phase = 'hostage'; g.paused = null; flash('Time!', 'Leaders, pick your hostages', 'blood'); buzzer(); update();
  }
  function afterSwap() {
    if (g.round + 1 < minutes(g.opts).length) { g.round++; return startRound(); }
    g.phase = 'final'; flash('Nobody move', 'The final countdown', 'night'); update();
  }
  function clock() {
    if (!g || g.phase !== 'round' || g.paused != null) return;
    const ms = msLeft(), s = Math.ceil(ms / 1000), el = document.getElementById('clock');
    if (el) { el.textContent = clockText(ms); el.classList.toggle('panic', s <= 10); }
    if (s !== lastSec) { lastSec = s; if (s === 60 || s === 30) { tone(880, .15); tone(880, .15, 'square', .15, .25); } else if (s <= 10 && s > 0) tone(s <= 3 ? 1200 : 900, .09, 'square', .25); }
    if (ms <= 0) endRound();
  }
  /* What still has to be answered before the big reveal. */
  function questions() {
    const q = [];
    const has = r => g.opts.deal === 'cards' ? deck(size(), g.opts).includes(r) : playing().some(p => p.role === r);
    if (g.opts.deal === 'cards') q.push(['together', 'Are the Bomber and President in the same room?']);
    if (has('doctor')) q.push(['doctor', 'Did the Doctor card share with the President?']);
    if (has('engineer')) q.push(['engineer', 'Did the Engineer card share with the Bomber?']);
    if (has('gambler')) q.push(['bet', 'Gambler: who wins?']);
    return q;
  }
  function reveal() {
    const role = r => playing().find(p => p.role === r);
    const together = g.opts.deal === 'cards' ? g.ans.together === 'yes' : role('president').room === role('bomber').room;
    const doctorOK = g.ans.doctor !== 'no', engineerOK = g.ans.engineer !== 'no';
    const red = together && engineerOK, blue = doctorOK && !red;
    g.winner = red ? 'red' : blue ? 'blue' : 'none';
    g.together = together;
    g.why = red ? 'The Bomber was in the President’s room. KABOOM!'
      : !doctorOK ? (together ? 'The bomb fizzled, and the President never saw the Doctor. Nobody wins!' : 'The President never saw the Doctor. Blue loses, and Red never got close!')
      : together ? 'Same room, but the Engineer never fixed the bomb. It fizzled!' : 'The President was safe in the other room.';
    playing().forEach(p => { if (p.role === 'gambler' ? g.ans.bet === g.winner : p.role && ROLES[p.role].team === g.winner) p.score++; });
    g.phase = 'over';
    const boom = red;
    flash(boom ? 'KABOOM!' : blue ? 'Saved!' : 'Fizzle!', '', boom ? 'blood' : blue ? 'save' : 'night');
    if (boom) { kaboom(); burst(['💥', '🔥', '✨'], 50); document.body.classList.add('quake'); setTimeout(() => document.body.classList.remove('quake'), 900); }
    else { fanfare(); confetti(); }
    update();
  }

  function view(p) {
    const base = { phase: g.phase, me: { pid: p.pid, name: p.name, face: p.face, body: p.body, role: p.role, room: p.room, flavor: p.flavor }, deal: g.opts.deal, winner: g.winner, why: g.why };
    if (g.phase === 'lobby' || !g.inGame.includes(p.pid)) return { ...base, waiting: true };
    const mates = inRoom(p.room).map(x => ({ pid: x.pid, name: x.name }));
    return { ...base, round: g.round, rounds: minutes(g.opts).length, left: g.phase === 'round' ? msLeft() : 0, paused: g.paused != null, mates, leader: g.leaders[p.room], myVote: g.votes[p.pid], need: ['round', 'hostage'].includes(g.phase) ? need() : 0, picks: g.leaders[p.room] === p.pid ? g.picks[p.room] : [], locked: !!g.locked[p.room], bet: p.role === 'gambler' ? g.ans.bet : null };
  }
  function update() {
    store.set(KEY, g);
    for (const p of g.players) { const c = conns.get(p.pid); if (c && c.open) c.send({ type: 'view', view: view(p) }); }
    render();
  }

  function cheat(n) {
    const count = {};
    deck(n, g.opts).forEach(r => count[r] = (count[r] || 0) + 1);
    return `<table class="bm-cheat"><tr><th>Card</th><th>Role</th><th>How many</th></tr>${Object.keys(ROLES).filter(r => count[r]).map(r => `<tr class="${ROLES[r].team}"><td class="pc ${'♥♦'.includes(ROLES[r].card[0]) ? 'r' : ''}">${ROLES[r].card}</td><td><span>${ROLES[r].name}</span><small>${ROLES[r].goal}</small></td><td>${count[r]}</td></tr>`).join('')}</table>`;
  }
  const roomBox = (r, inner) => `<section class="bm-room ${r}">${scene('rooms', r === 'A' ? 0 : 1, r === 'A' ? '🥞' : '🪩')}<h2><span>Room ${r}</span> · <span>${ROOMS[r]}</span></h2>${inner}</section>`;
  const rosters = () => `<div class="bm-rooms">${['A', 'B'].map(r => roomBox(r, `<div class="sp-people">${inRoom(r).map(p => person(p, '', g.leaders[r] === p.pid ? '<small class="crown">👑 Leader</small>' : '')).join('')}</div>`)).join('')}</div>`;
  const seg = (key, list, val) => `<div class="seg">${list.map(([v, label]) => `<button data-bm="opt" data-k="${key}" data-v="${v}" class="${String(val) === String(v) ? 'on' : ''}">${label}</button>`).join('')}</div>`;

  function screen() {
    const o = g.opts;
    if (g.phase === 'lobby') {
      const url = `${location.origin}${location.pathname}?game=boom&join=${g.code}`, q = qrcode(0, 'M'), n = online().length;
      q.addData(url); q.make();
      const cards = o.deal === 'cards', manual = cards && n < MIN, total = manual ? g.count : Math.max(n, MIN);
      return `<div class="lobby"><section class="panel center">${scene('moments', 0, '💣')}<h2>Scan to join</h2><div class="qr">${q.createSvgTag({ cellSize: 6, margin: 12, scalable: true })}</div><div class="code">${g.code}</div><a class="url" href="${url}" target="_blank">${url}</a></section>
        <section class="panel"><h2>Players (${g.players.length})</h2><div class="sp-people">${g.players.map(p => person(p, `data-bm="kick" data-v="${esc(p.pid)}" title="Tap to remove"`, p.score ? `<small>★ ${p.score}</small>` : '')).join('')}</div>
        <h3>Role cards</h3>${seg('deal', [['phones', 'On phones'], ['cards', 'Playing cards']], o.deal)}
        <h3>Rounds</h3>${seg('rounds', [[3, '3 · 2 · 1 min'], [5, '5 · 4 · 3 · 2 · 1 min']], o.rounds)}
        <h3>Doctor and Engineer</h3>${seg('docs', [[true, 'On'], [false, 'Off']], o.docs)}
        <h3>Spies (10+ players)</h3>${seg('spies', [[true, 'On'], [false, 'Off']], o.spies)}
        ${manual ? `<h3>Players without phones</h3><div class="bm-step"><button data-bm="count" data-v="-1">−</button><b>${g.count}</b><button data-bm="count" data-v="1">+</button></div>` : ''}
        ${cards ? `<p class="note">Pull these cards from a normal deck:</p>${cheat(total)}` : ''}
        <button class="btn big" data-bm="start" ${manual || n >= MIN ? '' : 'disabled'}>${manual || n >= MIN ? 'Deal roles' : `Need ${MIN - n} more`}</button>
        <button class="btn ghost" data-bm="print">🖨 Print role cards</button></section></div>`;
    }
    const cards = o.deal === 'cards', total = size(), last_ = g.round + 1 >= minutes(o).length;
    if (g.phase === 'deal') {
      return `<h1>Go to your rooms!</h1><p class="note">${cards ? 'Shuffle the listed cards and deal one to each player, face down.' : 'Hold the button on your phone to see your secret role.'}</p>
        ${g.manual ? '<p class="note">Split into two equal groups, one per room. Each room picks a leader.</p>' : rosters()}${cards ? cheat(total) : ''}<button class="btn big" data-bm="round">Start round 1</button>`;
    }
    if (g.phase === 'round') {
      return `<h2>Round ${g.round + 1} of ${minutes(o).length}</h2><h1 id="clock">${clockText(msLeft())}</h1><p class="note">Hostages to swap at the end: <b>${need()}</b></p>
        <div class="bm-buttons"><button class="btn ghost" data-bm="pause">${g.paused != null ? '▶ Resume' : '⏸ Pause'}</button><button class="btn ghost" data-bm="end">⏭ End round now</button></div>
        ${g.manual ? '' : rosters()}${cards ? cheat(total) : ''}`;
    }
    if (g.phase === 'hostage') {
      if (g.manual) return `<h1>Time!</h1><p class="note">Each leader picks this many hostages. Swap them now: <b>${need()}</b></p><button class="btn big" data-bm="skipswap">${last_ ? 'Final reveal' : 'Start the next round'}</button>`;
      return `<h1>Pick hostages!</h1><p class="note">Leaders, choose on your phones. Hostages each: <b>${need()}</b></p><div class="bm-rooms">${['A', 'B'].map(r => { const l = by(g.leaders[r]); return roomBox(r, `${l ? person(l, '', '<small class="crown">👑 Leader</small>') : ''}<p class="status ${g.locked[r] ? 'done' : ''}">${g.locked[r] ? '✔ Choice locked in' : 'Choosing…'}</p>
        <details data-key="fb${r}" class="fallback"><summary>Phone not working? Enter the choice here</summary><div class="sp-people">${inRoom(r).filter(p => p.pid !== g.leaders[r]).map(p => person(p, `data-bm="hpick" data-r="${r}" data-v="${esc(p.pid)}" aria-pressed="${g.picks[r].includes(p.pid)}"`)).join('')}</div><button class="btn ghost" data-bm="hlock" data-r="${r}" ${g.picks[r].length === need() && !g.locked[r] ? '' : 'disabled'}>Lock in</button><button class="link" data-bm="newleader" data-r="${r}">🎲 New leader</button></details>`); }).join('')}</div>`;
    }
    if (g.phase === 'swap') {
      return `<h1>Hostage swap!</h1>${scene('moments', 1, '🏃', 'wide')}<div class="bm-rooms">${[['A', 'B'], ['B', 'A']].map(([from, to]) => roomBox(to, `<p class="note">Coming from Room ${from}:</p><div class="sp-people">${g.swapped[from].map(by).filter(Boolean).map(p => person(p)).join('')}</div>`)).join('')}</div>
        <p class="note">New leaders can be chosen on your phones once the round starts.</p><button class="btn big" data-bm="next">${last_ ? 'Final reveal' : 'Start the next round'}</button>`;
    }
    if (g.phase === 'final') {
      const list = questions(), ready = list.every(([k]) => g.ans[k]);
      return `<h1>Nobody move!</h1><p class="note">No more talking or sharing. Answer honestly.</p>${list.map(([k, text]) => `<div class="bm-q"><h3>${text}</h3>${k === 'bet'
        ? (g.ans.bet && !cards ? '<p class="status done">✔ Bet placed</p>' : seg2(k, [['blue', 'Blue Team'], ['red', 'Red Team'], ['none', 'Nobody']]))
        : seg2(k, [['yes', 'Yes'], ['no', 'No']])}</div>`).join('')}<button class="btn big" data-bm="reveal" ${ready ? '' : 'disabled'}>💥 Reveal</button>`;
    }
    const red = g.winner === 'red';
    return `<h1 class="headline">${red ? 'The Red Team wins!' : g.winner === 'blue' ? 'The Blue Team wins!' : 'Nobody wins!'}</h1>${scene('endings', red ? 0 : 1, red ? '💥' : g.winner === 'blue' ? '🎉' : '💨', 'wide')}<p class="note">${g.why}</p>
      ${g.ans.bet ? `<p class="note">${g.ans.bet === g.winner ? '🎲 The Gambler guessed right!' : '🎲 The Gambler guessed wrong.'}</p>` : ''}
      <div class="bm-reveal">${cards ? '' : ['A', 'B'].map(r => roomBox(r, `<div class="bm-grid">${inRoom(r).map(p => `<div class="bm-mini ${ROLES[p.role].team}">${roleFig(p, p.role)}<b class="nm">${esc(p.name)}</b><small>${ROLES[p.role].name}</small></div>`).join('')}</div>`)).join('')}</div>
      <button class="btn big" data-bm="lobby">Play again</button>`;
  }
  function seg2(k, list) { return `<div class="seg">${list.map(([v, label]) => `<button data-bm="ans" data-k="${k}" data-v="${v}" class="${g.ans[k] === v ? 'on' : ''}">${label}</button>`).join('')}</div>`; }

  function render() {
    if (!g) return;
    document.body.classList.add('host', 'boom');
    ambience('dusk');
    const html = `<header><span class="brand">TWO ROOMS AND A BOOM</span><span>Room ${g.code}</span><span><button class="link" data-bm="mute">${muted ? '🔇' : '🔊'}</button><button class="link" data-bm="full">⛶ Full screen</button><button class="link" data-bm="quit">${g.phase === 'lobby' ? 'All games' : 'End game'}</button></span></header>${status ? `<div class="warn">${esc(status)}</div>` : ''}<main>${screen()}</main>`;
    const key = html.replace(/id="clock">[^<]*/, '');
    if (key === last) return;
    last = key;
    const open = [...document.querySelectorAll('details[open]')].map(d => d.dataset.key);
    app().innerHTML = html;
    open.forEach(k => { const d = document.querySelector(`details[data-key="${k}"]`); if (d) d.open = true; });
  }
  function print() {
    const n = g.manual || online().length < MIN ? (g.opts.deal === 'cards' ? g.count : MIN) : online().length;
    let box = document.getElementById('print');
    if (!box) { box = document.createElement('div'); box.id = 'print'; document.body.appendChild(box); }
    const used = {};
    box.innerHTML = deck(n, g.opts).map(r => { const i = used[r] = (used[r] ?? -1) + 1; return roleCard({ face: '' }, r, i); }).join('');
    setTimeout(() => window.print(), 600);
  }
  function hostClick(e) {
    const el = e.target.closest('[data-bm]');
    if (!el || el.disabled) return;
    const { bm, v, k, r } = el.dataset;
    switch (bm) {
      case 'full': document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); return;
      case 'mute': muted = !muted; return render();
      case 'opt': g.opts[k] = v === 'true' ? true : v === 'false' ? false : k === 'rounds' ? +v : v; break;
      case 'count': g.count = Math.max(MIN, Math.min(MAX, g.count + +v)); break;
      case 'print': return print();
      case 'kick': if (!confirm(`Remove ${by(v).name}?`)) return; conns.get(v)?.send({ type: 'refused', why: 'The host removed you.' }); conns.delete(v); g.players = g.players.filter(p => p.pid !== v); break;
      case 'start': return deal();
      case 'round': return startRound();
      case 'pause': if (g.paused == null) g.paused = msLeft(); else { g.end = Date.now() + g.paused; g.paused = null; } break;
      case 'end': if (!confirm('End this round now?')) return; return endRound();
      case 'hpick': return pick(r, v);
      case 'hlock': return lock(r);
      case 'newleader': { const others = inRoom(r).filter(p => p.pid !== g.leaders[r]); g.leaders[r] = others[rnd(others.length)].pid; g.picks[r] = []; g.locked[r] = false; break; }
      case 'skipswap': case 'next': return afterSwap();
      case 'ans': g.ans[k] = v; break;
      case 'reveal': return reveal();
      case 'lobby': g.phase = 'lobby'; break;
      case 'quit': if (g.phase === 'lobby') { location.href = location.pathname; return; } if (!confirm('End this game and return to the lobby?')) return; g.phase = 'lobby'; break;
    }
    update();
  }

  /* ---------- Player (phone) ---------- */
  let code, me, link, conn, v, retry, refused = false, key = '', until = 0, seen = '';
  function join(room) {
    code = room.toUpperCase().replace(/[^A-Z0-9]/g, '');
    me = store.get('boom-player') || { pid: rand(20, 'abcdefghijklmnopqrstuvwxyz0123456789'), name: '', face: '' };
    // A face taken for another game in the collection can be reused.
    if (!me.face) { const other = store.get('spy-player') || store.get('fake-player'); if (other) Object.assign(me, { name: other.name, face: other.face }); }
    document.body.classList.add('phone', 'boom');
    loadArt(() => { key = ''; if (v) show(); });
    form();
    setInterval(() => { const t = document.getElementById('clock'); if (t && v && !v.paused) { const ms = Math.max(0, until - Date.now()); t.textContent = clockText(ms); t.classList.toggle('panic', ms <= 10000); } }, 200);
    document.addEventListener('visibilitychange', () => { hide(); if (!document.hidden && v && !(conn && conn.open)) connect(); });
    window.addEventListener('blur', hide);
  }
  const hide = () => document.querySelector('.bm-secret')?.removeAttribute('data-show');
  function form(problem = '') {
    key = '';
    app().innerHTML = `<main class="join"><h2>Two Rooms · room ${esc(code)}</h2>${problem ? `<div class="warn">${esc(problem)}</div>` : ''}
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
      me.name = $('name').value.trim(); me.face = c.toDataURL('image/jpeg', 0.8); store.set('boom-player', me);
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
      conn.on('open', () => { clearTimeout(retry); key = ''; conn.send({ type: 'hello', pid: me.pid, name: me.name, face: me.face }); });
      conn.on('data', m => {
        if (m.type === 'refused') { refused = true; v = null; p.destroy(); return form(m.why); }
        v = m.view; until = Date.now() + (v.left || 0); show();
      });
      conn.on('close', again);
    });
    p.on('error', again);
  }
  const send = m => conn && conn.open && conn.send(m);
  function secret() {
    const p = v.me;
    if (v.deal === 'cards') return '<p class="note">Your role is on your playing card. Keep it hidden!</p>';
    const c = shown(p.role);
    return `<div class="bm-secret"><div class="front">${person(p)}<p class="note">Hold a button. Let go to hide.</p></div>
      <div class="colour ${c}"><h1>${TEAM[c]}</h1></div><div class="full">${roleCard(p, p.role, p.flavor)}</div></div>
      <div class="bm-buttons"><button class="btn ghost" data-hold="colour">🎨 Show colour only</button><button class="btn big" data-hold="full">👁 Show my card</button></div>`;
  }
  function phone() {
    if (v.waiting) return `${person(v.me)}<h2>You’re in!</h2><p class="note">Watch the TV and wait for the next round.</p>`;
    if (v.phase === 'over') {
      const role = v.me.role, won = role && (role === 'gambler' ? v.bet === v.winner : ROLES[role].team === v.winner);
      return `<h2>${v.winner === 'red' ? 'The Red Team wins!' : v.winner === 'blue' ? 'The Blue Team wins!' : 'Nobody wins!'}</h2>${role ? `<p class="note">${won ? '🏆 You won!' : 'You lost this one.'}</p>${roleCard(v.me, role, v.me.flavor)}` : ''}<p class="note">${v.why}</p>`;
    }
    const leader = v.mates.find(m => m.pid === v.leader), mine = v.leader === v.me.pid;
    const where = `<div class="bm-where ${v.me.room}"><h2><span>Room ${v.me.room}</span> · <span>${ROOMS[v.me.room]}</span></h2><p>${mine ? '<b>👑 You are the leader</b>' : `<span>👑 Leader:</span> <b class="nm">${esc(leader ? leader.name : '?')}</b>`}</p></div>`;
    let now = '';
    if (v.phase === 'deal') now = '<p class="note">Go to your room, then wait for the timer.</p>';
    if (v.phase === 'round') now = `<h1 id="clock">${clockText(v.left)}</h1><details data-key="lead"><summary>Point at a new leader</summary><p class="note">More than half of the room must point at the same person.</p><div class="bm-list">${v.mates.map(m => `<button class="card ${v.myVote === m.pid ? 'chosen' : ''}" data-usurp="${esc(m.pid)}"><b class="nm">${esc(m.name)}</b></button>`).join('')}</div></details>`;
    if (v.phase === 'hostage') now = mine ? (v.locked ? '<h2>Locked in. Watch the TV.</h2>' : `<h2>Choose hostages: ${v.picks.length} / ${v.need}</h2><div class="bm-list">${v.mates.filter(m => m.pid !== v.me.pid).map(m => `<button class="card ${v.picks.includes(m.pid) ? 'chosen' : ''}" data-pick="${esc(m.pid)}"><b class="nm">${esc(m.name)}</b></button>`).join('')}</div><button class="btn big" data-lock ${v.picks.length === v.need ? '' : 'disabled'}>Send them over</button>`) : '<h2>Your leader is choosing hostages…</h2>';
    if (v.phase === 'swap') now = '<h2>Swap! Check your room above.</h2>';
    if (v.phase === 'final') now = v.me.role === 'gambler' ? (v.bet ? '<h2>✔ Bet placed</h2>' : `<h2>Gambler: who wins?</h2><div class="bm-list">${[['blue', 'Blue Team'], ['red', 'Red Team'], ['none', 'Nobody']].map(([b, t]) => `<button class="card" data-bet="${b}">${t}</button>`).join('')}</div>`) : '<h2>Watch the TV</h2>';
    return where + now + secret();
  }
  function show() {
    const html = phone();
    if (html.replace(/id="clock">[^<]*/, '') === key) return;
    key = html.replace(/id="clock">[^<]*/, '');
    const open = [...document.querySelectorAll('details[open]')].map(d => d.dataset.key);
    app().innerHTML = `<header><span class="brand">TWO ROOMS</span><span class="nm">${esc(v.me.name)}</span></header><main class="join">${html}</main>`;
    open.forEach(k => { const d = document.querySelector(`details[data-key="${k}"]`); if (d) d.open = true; });
    // Buzz on big moments only, never based on a player's role.
    const moment = v.phase + v.round;
    if (moment !== seen) { seen = moment; if (['round', 'hostage', 'swap', 'over'].includes(v.phase)) navigator.vibrate?.([200, 100, 200]); }
    document.querySelectorAll('[data-hold]').forEach(b => {
      b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); document.querySelector('.bm-secret').dataset.show = b.dataset.hold; };
      b.onpointerup = b.onpointercancel = b.onlostpointercapture = hide;
      b.oncontextmenu = e => e.preventDefault();
    });
    const on = (sel, f) => document.querySelectorAll(sel).forEach(el => el.onclick = () => f(el));
    on('[data-usurp]', el => send({ type: 'usurp', id: el.dataset.usurp }));
    on('[data-pick]', el => send({ type: 'pick', id: el.dataset.pick }));
    on('[data-lock]', () => send({ type: 'lock' }));
    on('[data-bet]', el => send({ type: 'bet', v: el.dataset.bet }));
  }
  function landing(el) {
    const draw = () => { const s = el(); if (s) s.innerHTML = scene('moments', 0, '💣'); };
    loadArt(draw); draw();
  }
  return { host, join, landing, deck, hostages, hasSaved: () => !!store.get(KEY) };
})();
