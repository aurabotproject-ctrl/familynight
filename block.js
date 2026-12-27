/* Block Rush: two teams stack blocks on two boards at once. Droppers take turns, one pusher per team
   shoves finished rows over to the other side. Rules are in block-engine.js. */
window.Block = (function () {
  const { app, esc, store, rand, confetti, flash, ambience, burst } = UI;
  const E = BlockEngine;
  const pid_ = c => 'family-block-v1-' + c, KEY = 'block-host', MIN = 2, TEAMS_FROM = 4, MAX = 8, SIDE = 4;
  const L = (en, ko) => `<span class="ht-en">${en}</span><span class="ht-ko">${ko}</span>`;
  const isKo = () => document.documentElement.lang === 'ko';
  const say = (en, ko) => isKo() ? ko : en;
  const ask = (en, ko) => confirm(say(en, ko));
  // Inside the test page, phones are told the next sensible button so the bots can play properly.
  const DEMO = (() => { try { return !!window.parent.DEMO_HUB; } catch { return false; } })();

  /* One costume each, in the order they sit on images/block/lobby. The colour only trims their name card. */
  const CAST = [
    ['Rooster Rita', '수탉 리타', '🐔', '#ff4d5e'], ['Beaver Bo', '비버 보', '🦫', '#ff9326'],
    ['Giraffe Gigi', '기린 지지', '🦒', '#ffe234'], ['Dino Dex', '공룡 덱스', '🦖', '#35d46a'],
    ['Robo Jelly', '젤리 로봇', '🤖', '#2fd8ff'], ['Mole Momo', '두더지 모모', '🐹', '#4a6cff'],
    ['Unicorn Uma', '유니콘 우마', '🦄', '#b061ff'], ['Piggy Pop', '꿀꿀 팝', '🐷', '#ff7ac8']
  ];
  /* Every shape has its own colour and symbol: [colour, symbol, English, Korean]. */
  const BLOCKS = {
    I: ['#2fd8ff', '◆', 'Cyan', '하늘'], O: ['#ffe234', '■', 'Yellow', '노랑'], T: ['#b061ff', '♥', 'Purple', '보라'], S: ['#35d46a', '★', 'Green', '초록'],
    Z: ['#ff4d5e', '●', 'Red', '빨강'], J: ['#4a6cff', '✚', 'Blue', '파랑'], L: ['#ff9326', '▲', 'Orange', '주황']
  };
  const TEAMS = [['Team Hammer', '망치 팀', '🔨'], ['Team Wrench', '렌치 팀', '🔧']];
  const teamName = t => `${TEAMS[t][2]} ${L(TEAMS[t][0], TEAMS[t][1])}`;

  /* ---------- pictures and sound ---------- */
  let assets = false, cover = '';
  function loadArt(redraw) {
    Sprites.onLoad(redraw);
    if (assets) return;
    assets = true;
    // Gigi's neck curls round the face without closing, so her spot is given by hand.
    Sprites.add('block', 'images/block/lobby', 4, 2, { 2: { x: 50.5, y: 43.5, w: 35, behind: true } });
    Sprites.first('images/block/cover').then(f => { if (f) { cover = f.url; redraw(); } });
  }
  const look = p => Sprites.figure('block', p.body % 8, p.face, CAST[p.body % 8][2], p.body * 47);
  const person = (p, extra = '') => `<span class="sp-person bk-person" style="--c:${CAST[p.body % 8][3]}">${look(p)}<b class="nm">${esc(p.name)}</b>${extra}</span>`;
  const coverArt = () => cover ? `<img class="bk-cover" src="${cover}" alt="Block Rush">` : '<div class="bk-cover stand"><i></i><i></i><i></i><i></i><b>BLOCK<br>RUSH</b></div>';
  const swatch = k => `<i class="bk-sq" style="--c:${BLOCKS[k][0]}">${BLOCKS[k][1]}</i>`;
  const nextPiece = type => {
    if (!type) return '';
    const m = E.SHAPES[type];
    return `<span class="bk-next" style="--c:${BLOCKS[type][0]};grid-template-columns:repeat(${m[0].length},1em)">${m.join('').split('').map(x => `<i class="${x === '1' ? 'on' : ''}"></i>`).join('')}</span>`;
  };

  let ac;
  function tone(freq, dur, type = 'square', when = 0, vol = .12, to) {
    if (!ac || g?.opts.quiet) return;
    const o = ac.createOscillator(), a = ac.createGain(), t = ac.currentTime + when;
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(a).connect(ac.destination); o.start(t); o.stop(t + dur);
  }
  const SOUND = {
    land: () => tone(150, .09, 'triangle', 0, .25, 70),
    row: () => [660, 880, 1320].forEach((f, i) => tone(f, .14, 'square', i * .07, .1)),
    push: () => { tone(200, .35, 'sawtooth', 0, .18, 900); tone(90, .3, 'square', .3, .2, 50); },
    miss: () => tone(140, .25, 'sawtooth', 0, .2, 90),
    tick: () => tone(880, .1, 'square', 0, .12),
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .35, 'triangle', i * .13, .22))
  };
  function unlockSound() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch { } }

  /* ---------- rules ---------- */
  const RULES = [
    ['👥', 'Two boards, both playing at the same time. 2 players go head to head, or 4–8 play in two teams. 3 cannot play.', '두 게임판이 동시에 진행돼요. 2명은 1대1, 4~8명은 두 팀. 3명은 할 수 없어요.'],
    ['⚔️', '2 players: no pushers. A full row flies over to the other board by itself.', '2명: 밀기 담당이 없어요. 꽉 찬 줄은 저절로 상대 게임판으로 날아가요.'],
    ['🧱', 'Droppers take turns. One piece falls on your team’s board: move it, turn it, drop it. When it lands, the next dropper gets the next piece.', '블록 담당은 차례대로 해요. 팀 게임판에 블록이 하나씩 떨어져요. 옮기고, 돌리고, 내려놓으세요. 착지하면 다음 담당 차례.'],
    ['🎨', 'Every shape has its own colour, so rows are a mix of colours.', '모양마다 색이 달라서 한 줄에 여러 색이 섞여요.'],
    ['✨', 'In team games a full row does NOT disappear. It sits there glowing until your pusher pushes it out.', '팀 게임에서는 꽉 찬 줄이 사라지지 않아요. 밀기 담당이 밀어낼 때까지 빛나며 남아요.'],
    ['🕹️', 'Pusher: move your arrow up or down to a glowing row, then tap its colours from LEFT to RIGHT.', '밀기 담당: 화살표를 빛나는 줄로 옮긴 뒤, 그 줄의 색을 왼쪽부터 순서대로 누르세요.'],
    ['❌', 'One wrong colour and you start that row again after a short pause.', '색을 하나라도 틀리면 잠깐 멈춘 뒤 처음부터.'],
    ['📤', 'A pushed row lands at the bottom of the other team’s board, with one square missing. Push 2 rows, they get 2 rows.', '밀어낸 줄은 상대 팀 게임판 맨 아래로 가요 (한 칸은 비어 있어요). 2줄을 밀면 상대에게 2줄.'],
    ['🏆', 'If your stack reaches the top, your team loses.', '블록이 천장까지 쌓이면 그 팀이 져요.']
  ];
  function guide() {
    let box = document.getElementById('bk-guide');
    if (box) return box.remove();
    box = document.createElement('div'); box.id = 'bk-guide'; document.body.appendChild(box);
    box.onclick = e => { if (e.target === box || e.target.closest('[data-close]')) box.remove(); };
    box.innerHTML = `<div class="bk-sheet"><button class="btn ghost" data-close>✕ ${L('Close', '닫기')}</button><h2>${L('Rules', '규칙')}</h2>${RULES.map(([i, en, ko]) => `<p class="bk-rule"><em>${i}</em><span>${L(en, ko)}</span></p>`).join('')}</div>`;
  }
  const guideButton = () => `<button class="btn ghost small" data-bk-rules>📜 ${L('Rules', '규칙')}</button>`;
  document.addEventListener('click', e => { if (e.target.closest('[data-bk-rules]')) guide(); });

  /* ---------- Host (TV) ---------- */
  let g, peer, status = 'Connecting…', last = '', loop = null, prev = 0, savedAt = 0;
  const conns = new Map();
  const by = id => g.players.find(p => p.pid === id);
  const online = () => g.players.filter(p => conns.has(p.pid));
  const members = t => g.players.filter(p => p.team === t && (g.phase === 'lobby' ? conns.has(p.pid) : g.S?.players[p.pid]));
  const pusherOf = t => { const m = members(t); return m.find(p => p.pid === g.pushers[t]) || m[0]; };
  const duelLobby = () => online().length <= MIN;
  const canStart = () => online().length === MIN || online().length >= TEAMS_FROM && [0, 1].every(t => members(t).length >= 2 && members(t).length <= SIDE);

  function host(resume) {
    g = (resume && store.get(KEY)) || { code: rand(5, 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'), players: [], phase: 'lobby', opts: {}, pushers: ['', ''], wins: [0, 0], S: null, serial: 0 };
    g.opts = { speed: 'normal', quiet: false, ...g.opts };
    // A game saved before droppers took turns cannot be carried on.
    if (g.S && !g.S.teams[0].order) { g.S = null; g.phase = 'lobby'; }
    // A reloaded TV comes back paused, so nobody's blocks fall while phones reconnect.
    if (g.phase === 'count') g.phase = 'play';
    if (g.phase === 'play') g.paused = true;
    document.addEventListener('pointerdown', unlockSound);
    document.addEventListener('click', hostClick);
    document.addEventListener('visibilitychange', () => { if (document.hidden && g.phase === 'play' && !g.paused) { g.paused = true; update(); } });
    loadArt(() => { last = ''; render(); });
    open(); update(); run();
    window.addEventListener('beforeunload', () => { save(); peer && peer.destroy(); });
  }
  const save = () => { savedAt = Date.now(); store.set(KEY, g); };
  function open() {
    peer = new Peer(pid_(g.code), window.PEER_OPTIONS);
    peer.on('open', () => { status = ''; render(); });
    peer.on('connection', c => {
      c.on('data', m => receive(c, m));
      c.on('close', () => { if (conns.get(c.pid) === c) { conns.delete(c.pid); update(); } });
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
          if (g.S) E.rename(g.S, same.pid, id);
          g.pushers = g.pushers.map(x => x === same.pid ? id : x); (p = same).pid = id;
        } else {
          // Someone who left the lobby makes room for a new arrival.
          if (g.players.length >= MAX && g.phase === 'lobby') { const gone = g.players.findIndex(x => !conns.has(x.pid)); if (gone >= 0) g.players.splice(gone, 1); }
          if (g.players.length >= MAX) return c.send({ type: 'refused', why: 'The room is full.' });
          const body = [...Array(8).keys()].find(k => !g.players.some(x => x.body === k));
          const size = t => g.players.filter(x => x.team === t).length;
          g.players.push(p = { pid: id, name, body, team: size(1) < size(0) ? 1 : 0 });
        }
      }
      p.face = String(m.face || '').slice(0, 80000);
      c.pid = id; c.sent = c.sentRoster = ''; conns.set(id, c); return update();
    }
    const p = by(c.pid);
    if (!p || conns.get(p.pid) !== c) return;
    if (g.phase === 'lobby') {
      if (m.type === 'switch' && g.players.filter(x => x.team !== p.team).length < SIDE) p.team = 1 - p.team;
      else if (m.type === 'push-me') g.pushers[p.team] = p.pid;
      else return;
      return update();
    }
    if (m.type === 'again' && g.phase === 'over') return m.n === g.serial && start(true);
    if (g.phase !== 'play' || g.paused) return;
    let ok = false;
    if (m.type === 'mv') ok = E.move(g.S, p.pid, String(m.a));
    else if (m.type === 'sel') ok = E.select(g.S, p.pid, m.d);
    else if (m.type === 'key') ok = E.key(g.S, p.pid, String(m.c));
    if (ok) { events(); update(); }
  }

  function start(rotate) {
    if (!canStart()) { g.phase = 'lobby'; return update(); }
    const duel = duelLobby();
    if (duel) { const [a, b] = online(); if (a.team === b.team) b.team = 1 - a.team; }
    if (rotate && !duel) for (const t of [0, 1]) { const m = members(t), i = m.indexOf(pusherOf(t)); g.pushers[t] = m[(i + 1) % m.length].pid; }
    if (!duel) for (const t of [0, 1]) g.pushers[t] = pusherOf(t).pid;
    const list = online().map(p => ({ id: p.pid, team: p.team, role: !duel && g.pushers[p.team] === p.pid ? 'push' : 'drop' }));
    g.S = E.start(list, { ...g.opts, auto: duel });
    g.phase = 'count'; g.count = 3999; g.paused = false; g.serial++; prev = 0;
    update();
  }

  /* The clock. Twenty times a second is smooth enough for blocks and easy on the TV. */
  function run() {
    clearInterval(loop);
    loop = setInterval(() => {
      const now = performance.now(), dt = Math.min(100, prev ? now - prev : 50);
      prev = now;
      if (g.paused) return;
      if (g.phase === 'count') {
        const before = Math.ceil(g.count / 1000);
        g.count -= dt;
        if (g.count <= 0) { g.phase = 'play'; tone(1320, .3); update(); }
        else if (Math.ceil(g.count / 1000) !== before) { SOUND.tick(); update(); }
      } else if (g.phase === 'play') {
        E.step(g.S, dt);
        events(); update();
        if (now - savedAt > 3000) save();
      }
    }, 50);
  }
  /* Sounds, title cards and confetti for whatever just happened. */
  function events() {
    for (const e of g.S.events.splice(0)) {
      if (e.type === 'land') SOUND.land();
      if (e.type === 'row') SOUND.row();
      if (e.type === 'miss') SOUND.miss();
      if (e.type === 'push') { SOUND.push(); shout(e.team); }
      if (e.type === 'over') {
        g.phase = 'over';
        if (e.team >= 0) { g.wins[e.team]++; SOUND.win(); confetti(); burst(['🧱', '🏆', '⭐', '🎉'], 40); }
        flash(e.team < 0 ? say('A DRAW!', '무승부!') : say(`${TEAMS[e.team][0]} wins!`, `${TEAMS[e.team][1]} 승리!`), '🏗️', 'save');
        save();
      }
    }
  }
  /* A small banner over the board that just got a delivery, without hiding the game. */
  function shout(from) {
    const box = document.querySelector(`.bk-side[data-t="${1 - from}"] .bk-shout`);
    if (!box) return;
    box.textContent = say('INCOMING ROW! 🧱', '줄이 넘어왔다! 🧱');
    box.classList.remove('go'); void box.offsetWidth; box.classList.add('go');
  }

  /* ---------- sending to phones ---------- */
  function view(p) {
    const base = { phase: g.phase, me: p.pid, n: g.serial, team: p.team };
    if (g.phase === 'lobby') return { ...base, duel: duelLobby(), pusher: pusherOf(p.team)?.pid === p.pid, full: g.players.filter(x => x.team !== p.team).length >= SIDE };
    const S = g.S, P = S.players[p.pid];
    if (!P) return { ...base, phase: 'wait' };
    const T = S.teams[P.team];
    const v = { ...base, duel: S.auto, team: P.team, role: P.role, paused: !!g.paused, count: g.phase === 'count' ? Math.ceil(g.count / 1000) : 0, winner: S.winner };
    if (P.role === 'drop') Object.assign(v, { next: T.next, now: E.current(S, P.team), after: E.upNext(S, P.team), shape: T.piece?.t || '' });
    else Object.assign(v, { sel: T.sel, rows: T.full, typed: T.typed, width: S.W, locked: S.time < T.lockedUntil, pushed: T.pushed });
    if (DEMO && g.phase === 'play') v.hint = E.hint(S, p.pid);
    return v;
  }
  function update() {
    const roster = g.players.map(({ pid, name, face, body, team }) => ({ pid, name, face, body, team }));
    const stamp = roster.map(p => p.pid + p.name + p.body + p.team + (p.face || '').length + (p.face || '').slice(-24)).join();
    for (const p of g.players) {
      const c = conns.get(p.pid);
      if (!c || !c.open) continue;
      if (c.sentRoster !== stamp) { c.send({ type: 'roster', roster }); c.sentRoster = stamp; c.sent = ''; }
      const v = view(p), text = JSON.stringify(v);
      if (c.sent !== text) { c.send({ type: 'view', view: v }); c.sent = text; }
    }
    if (g.phase !== 'play') save();
    render();
  }

  /* ---------- TV screens ---------- */
  function lobby() {
    const url = `${location.origin}${location.pathname}?game=block&join=${g.code}`, q = qrcode(0, 'M');
    q.addData(url); q.make();
    const duel = duelLobby();
    const card = (p, t) => `<div class="bk-pick">${person(p, `<small>${L(CAST[p.body % 8][0], CAST[p.body % 8][1])}</small>`)}
      <span class="bk-role">${duel ? L('🧱 Builder', '🧱 블록') : pusherOf(t) === p ? L('🕹️ Pusher', '🕹️ 밀기') : L('🧱 Dropper', '🧱 블록')}</span>
      <span class="bk-tools"><button data-bk="switch" data-v="${esc(p.pid)}" title="Other team">⇄</button>${duel ? '' : `<button data-bk="pusher" data-v="${esc(p.pid)}" title="Make pusher">🕹️</button>`}<button data-bk="kick" data-v="${esc(p.pid)}" title="Remove">✕</button></span></div>`;
    const column = t => `<div class="bk-team t${t}"><h3>${teamName(t)} (${members(t).length})</h3>${members(t).map(p => card(p, t)).join('') || `<p class="note">${L('Waiting…', '기다리는 중…')}</p>`}</div>`;
    const n = online().length, why = n < MIN ? L(`Need ${MIN - n} more`, `${MIN - n}명 더 필요해요`) : n < TEAMS_FROM && !duel ? L('3 can’t play: 1 more, or 1 less', '3명은 안 돼요: 1명 더 또는 1명 빼기') : !canStart() ? L('Each team needs 2 to 4', '팀마다 2~4명이어야 해요') : '';
    const speed = [['chill', L('Chill', '느긋하게')], ['normal', L('Normal', '보통')], ['fast', L('Fast', '빠르게')]];
    return `<div class="lobby"><section class="panel center">${coverArt()}<h2>${L('Scan to join', 'QR을 찍고 참가하세요')}</h2><div class="qr">${q.createSvgTag({ cellSize: 6, margin: 12, scalable: true })}</div><div class="code">${g.code}</div><a class="url" href="${url}" target="_blank">${url}</a></section>
      <section class="panel"><h2>${L('Building crews', '공사팀')} (${n}/${MAX})</h2><p class="note">${duel ? L('2 players: head to head, full rows cross on their own. 4–8: two teams.', '2명: 1대1, 꽉 찬 줄은 저절로 넘어가요. 4~8명: 두 팀.') : L('⇄ changes team · 🕹️ makes them the pusher', '⇄ 팀 바꾸기 · 🕹️ 밀기 담당으로')}</p><div class="bk-teams">${column(0)}${column(1)}</div>
        <h3>${L('Falling speed', '떨어지는 속도')}</h3><div class="seg">${speed.map(([v, l]) => `<button data-bk="speed" data-v="${v}" class="${g.opts.speed === v ? 'on' : ''}">${l}</button>`).join('')}</div>
        <button class="btn big" data-bk="start" ${canStart() ? '' : 'disabled'}>${why || L('Start building', '공사 시작')}</button>
        <div class="bk-row">${guideButton()}<button class="btn ghost small" data-bk="quiet">${g.opts.quiet ? '🔇' : '🔊'} ${L('Sound', '소리')}</button></div></section></div>`;
  }
  /* The part of the game screen that changes often is drawn on canvas; this is everything around it. */
  const skeleton = () => `<div class="bk-arena">${[0, 1].map(t => `<div class="bk-side t${t}" data-t="${t}"><div class="bk-info"></div><p class="bk-shout"></p></div>`).join('<canvas data-t="0"></canvas><canvas data-t="1"></canvas>')}</div>`;
  function side(t) {
    const S = g.S, T = S.teams[t], crew = g.players.filter(p => S.players[p.pid]?.team === t).sort((a, b) => (S.players[a.pid].role === 'push') - (S.players[b.pid].role === 'push'));
    const who = p => {
      const P = S.players[p.pid], now = E.current(S, t) === p.pid;
      const job = P.role === 'push' ? `🕹️ ${L('Pusher', '밀기')}` : now ? `🧱 <b>${L('Building!', '쌓는 중!')}</b>` : E.upNext(S, t) === p.pid ? L('Up next', '다음 차례') : L('Waiting', '대기');
      return `<div class="bk-crew ${now ? 'now' : ''} ${conns.has(p.pid) ? '' : 'gone'}">${person(p)}<span><small>${job}</small></span></div>`;
    };
    return `<h2>${teamName(t)} <small>★ ${g.wins[t]}</small></h2><p class="bk-stat">📤 ${S.auto ? L('Rows sent', '보낸 줄') : L('Rows pushed', '밀어낸 줄')}: <b>${T.pushed}</b></p><p class="bk-mine">${L('Next piece', '다음 블록')} ${nextPiece(T.next)}</p><div class="bk-crews">${crew.map(who).join('')}</div>`;
  }
  function overlay() {
    if (g.phase === 'count') return `<div class="bk-over count"><h1>${Math.ceil(g.count / 1000)}</h1><p>${L('Watch for your turn!', '내 차례를 확인하세요!')}</p></div>`;
    if (g.phase === 'over') {
      const w = g.S.winner;
      return `<div class="bk-over"><h1 class="headline">${w < 0 ? L('A draw!', '무승부!') : `${teamName(w)} ${L('wins!', '승리!')}`}</h1>
        <div class="sp-people">${g.players.filter(p => g.S.players[p.pid] && g.S.players[p.pid].team === w).map(p => person(p)).join('')}</div>
        <button class="btn big" data-bk="again">${g.S.auto ? L('Play again', '다시 하기') : L('Play again (new pushers)', '다시 하기 (밀기 담당 교체)')}</button><button class="btn ghost" data-bk="lobby">${g.S.auto ? L('Back to the lobby', '대기실로') : L('Change teams', '팀 바꾸기')}</button></div>`;
    }
    return g.paused ? `<div class="bk-over"><h1>⏸ ${L('Paused', '일시 정지')}</h1><button class="btn big" data-bk="pause">▶ ${L('Carry on', '계속하기')}</button></div>` : '';
  }
  function render() {
    if (!g) return;
    document.body.classList.add('host', 'block');
    ambience('dusk');
    if (!document.getElementById('bk-top')) { app().innerHTML = '<div id="bk-top"></div><div id="bk-main"></div><div id="bk-over"></div>'; last = ''; }
    const $ = id => document.getElementById(id), set = (id, html) => { const el = $(id); if (el.dataset.html !== html) { el.dataset.html = html; el.innerHTML = html; } };
    const playing = g.phase !== 'lobby';
    document.body.classList.toggle('playing', playing);
    set('bk-top', `<header><span class="brand">BLOCK RUSH</span><span>${L('Room', '방')} ${g.code}</span><span>${g.phase === 'play' ? `<button class="link" data-bk="pause">${g.paused ? '▶' : '⏸'}</button>` : ''}<button class="link" data-bk="full">⛶</button><button class="link" data-bk="quit">${playing ? L('End game', '게임 끝내기') : L('All games', '게임 목록')}</button></span></header>${status ? `<div class="warn">${esc(status)}</div>` : ''}`);
    set('bk-main', playing ? skeleton() : lobby());
    if (playing) for (const box of document.querySelectorAll('.bk-side')) {
      const html = side(+box.dataset.t), info = box.firstChild;
      if (info.dataset.html !== html) { info.dataset.html = html; info.innerHTML = html; }
    }
    set('bk-over', playing ? overlay() : '');
    if (playing) draw();
  }

  /* ---------- the boards ---------- */
  function draw() {
    const S = g.S, t0 = performance.now();
    for (const canvas of document.querySelectorAll('.bk-arena canvas')) {
      const t = +canvas.dataset.t, T = S.teams[t], W = S.W, H = S.H;
      const c = Math.max(12, Math.floor(Math.min((innerHeight - 90) / H, (innerWidth - 420) / (2 * (W + 1.6)))));
      const left = Math.round(c * 1.3), w = left + W * c + 4, h = H * c + 4;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      const x = canvas.getContext('2d');
      x.clearRect(0, 0, w, h);
      x.save(); x.translate(left + 2, 2);
      x.fillStyle = '#140a2acc'; x.fillRect(0, 0, W * c, H * c);
      x.strokeStyle = '#ffffff14'; x.lineWidth = 1;
      for (let i = 0; i <= W; i++) { x.beginPath(); x.moveTo(i * c, 0); x.lineTo(i * c, H * c); x.stroke(); }
      for (let i = 0; i <= H; i++) { x.beginPath(); x.moveTo(0, i * c); x.lineTo(W * c, i * c); x.stroke(); }
      const block = (cx, cy, shape, alpha = 1) => {
        const [color, symbol] = BLOCKS[shape];
        const px = cx * c, py = cy * c;
        x.globalAlpha = alpha; x.fillStyle = color; x.fillRect(px + 1, py + 1, c - 2, c - 2);
        x.fillStyle = '#ffffff55'; x.fillRect(px + 2, py + 2, c - 4, Math.max(2, c * .14));
        x.fillStyle = '#000000aa'; x.font = `${Math.round(c * .55)}px system-ui`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(symbol, px + c / 2, py + c / 2 + 1);
        x.globalAlpha = 1;
      };
      T.board.forEach((shape, i) => { if (shape !== null) block(i % W, Math.floor(i / W), shape); });
      for (const y of T.full) {
        x.strokeStyle = '#fff'; x.lineWidth = 3; x.globalAlpha = .55 + .45 * Math.sin(t0 / 160);
        x.strokeRect(1.5, y * c + 1.5, W * c - 3, c - 3); x.globalAlpha = 1;
      }
      // The shadow shows where the piece will land.
      const p = T.piece;
      if (p) {
        let y = p.y; while (E.fits(S, T, p, p.r, p.x, y + 1)) y++;
        x.strokeStyle = BLOCKS[p.t][0]; x.lineWidth = 2; x.setLineDash([4, 3]);
        for (const [cx, cy] of E.cells(p, p.r, p.x, y)) x.strokeRect(cx * c + 3, cy * c + 3, c - 6, c - 6);
        x.setLineDash([]);
        for (const [cx, cy] of E.cells(p)) block(cx, cy, p.t);
      }
      // The pusher's arrow, and how far through the row they are.
      if (S.auto) { x.restore(); continue; }
      const sy = T.sel * c, ready = T.full.includes(T.sel);
      x.fillStyle = ready ? '#ffffff30' : '#ffffff14'; x.fillRect(0, sy, W * c, c);
      T.typed.forEach((shape, i) => { x.fillStyle = '#fff'; x.fillRect(i * c + 3, sy + c - 6, c - 6, 4); });
      x.restore();
      x.fillStyle = S.time < T.lockedUntil ? '#ff3d6e' : ready ? '#ffcf3f' : '#ffffffaa';
      x.beginPath(); x.moveTo(2, sy + 3); x.lineTo(left - 3, sy + c / 2 + 2); x.lineTo(2, sy + c + 1); x.closePath(); x.fill();
    }
  }

  function hostClick(e) {
    const el = e.target.closest('[data-bk]');
    if (!el || el.disabled) return;
    const { bk, v } = el.dataset;
    switch (bk) {
      case 'full': document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); return;
      case 'switch': { const p = by(v); if (g.players.filter(x => x.team !== p.team).length >= SIDE) return; p.team = 1 - p.team; break; }
      case 'pusher': g.pushers[by(v).team] = v; break;
      case 'kick': if (!ask(`Remove ${by(v).name}?`, `${by(v).name}님을 내보낼까요?`)) return; conns.get(v)?.send({ type: 'refused', why: 'The host removed you.' }); conns.delete(v); g.players = g.players.filter(p => p.pid !== v); break;
      case 'speed': g.opts.speed = v; break;
      case 'quiet': g.opts.quiet = !g.opts.quiet; break;
      case 'start': return start(false);
      case 'again': return start(true);
      case 'pause': g.paused = !g.paused; break;
      case 'lobby': g.phase = 'lobby'; g.S = null; break;
      case 'quit':
        if (g.phase === 'lobby') { location.href = location.pathname; return; }
        if (!ask('End this game and return to the lobby?', '게임을 끝내고 대기실로 갈까요?')) return;
        g.phase = 'lobby'; g.S = null; break;
    }
    update();
  }

  /* ---------- Player (phone) ---------- */
  let code, me, link, conn, v, people = [], retry, refused = false, shell = '';
  function join(room) {
    code = room.toUpperCase().replace(/[^A-Z0-9]/g, '');
    me = store.get('block-player') || { pid: rand(20, 'abcdefghijklmnopqrstuvwxyz0123456789'), name: '', face: '' };
    if (!me.face) { const other = store.get('spy-player') || store.get('tick-player') || store.get('bomb-player') || store.get('cave-player') || store.get('coyote-player'); if (other) Object.assign(me, { name: other.name, face: other.face }); }
    document.body.classList.add('phone', 'block');
    loadArt(() => { shell = ''; if (v) show(); });
    form();
    document.addEventListener('visibilitychange', () => { release(); if (!document.hidden && v && !(conn && conn.open)) connect(); });
    document.addEventListener('pointerdown', press);
    ['pointerup', 'pointercancel', 'blur'].forEach(n => window.addEventListener(n, release));
    // Keyboards, screen readers and test bots send a click with no finger behind it.
    document.addEventListener('click', e => { const b = e.target.closest('[data-bk]'); if (b && !b.disabled && (e.detail === 0 || !b.matches('.bk-pad'))) act(b); });
  }
  function form(problem = '') {
    shell = '';
    app().innerHTML = `<main class="join"><h2>Block Rush · ${esc(code)}</h2>${problem ? `<div class="warn">${esc(problem)}</div>` : ''}
      <p class="note">${L('Put your face in the circle. Drag to move, pinch to resize.', '원 안에 얼굴을 맞추세요. 끌어서 옮기고 두 손가락으로 크기를 바꿔요.')}</p><canvas id="cam" width="240" height="240"></canvas>
      <input id="zoom" type="range" min="1" max="4" step="0.05" value="1" aria-label="Zoom">
      <label class="btn ghost">📸 ${L('Take photo', '사진 찍기')}<input id="file" type="file" accept="image/*" capture="user" hidden></label>
      <form id="f"><input id="name" maxlength="14" placeholder="${isKo() ? '이름' : 'Your name'}" required value="${esc(me.name)}"><button class="btn big">${L('Join game', '게임 참가')}</button></form></main>`;
    const $ = id => document.getElementById(id), pic = Face.picker($('cam'), $('zoom'), $('file'), me.face);
    $('f').onsubmit = e => {
      e.preventDefault();
      if (!pic.ready()) return alert(say('Take a photo first!', '먼저 사진을 찍으세요!'));
      me.name = $('name').value.trim(); me.face = pic.save(); store.set('block-player', me);
      refused = false; UI.stayAwake(); app().innerHTML = `<main><p class="note">${L('Connecting… keep the TV screen open.', '연결 중… TV 화면을 켜 두세요.')}</p></main>`; connect();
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
      conn.on('open', () => { clearTimeout(retry); shell = ''; conn.send({ type: 'hello', pid: me.pid, name: me.name, face: me.face }); });
      conn.on('data', m => {
        if (m.type === 'refused') { refused = true; v = null; release(); p.destroy(); return form(m.why); }
        if (m.type === 'roster') { people = m.roster; shell = ''; return; }
        v = m.view; show();
      });
      conn.on('close', again);
    });
    p.on('error', again);
  }
  const send = m => conn && conn.open && conn.send(m);
  const who = id => people.find(p => p.pid === id) || { pid: id, name: '?', body: 0, face: '', team: 0 };

  /* Holding a move button repeats it. */
  let held = null;
  function release() { if (held) { clearTimeout(held.t); held = null; } }
  function press(e) {
    const b = e.target.closest('.bk-pad');
    if (!b || b.disabled) return;
    e.preventDefault(); release();
    act(b); navigator.vibrate?.(15);
    if (!b.matches('[data-hold]')) return;
    const again = wait => { held = { t: setTimeout(() => { if (!b.isConnected || b.disabled) return release(); act(b); again(90); }, wait) }; };
    again(230);
  }
  function act(b) {
    const { bk, a, d, c } = b.dataset;
    if (bk === 'mv') send({ type: 'mv', a });
    else if (bk === 'sel') send({ type: 'sel', d: +d });
    else if (bk === 'key') send({ type: 'key', c });
    else if (bk === 'again') send({ type: 'again', n: v.n });
    else if (bk === 'switch' || bk === 'push-me') send({ type: bk });
  }

  const pad = (cls, label, attrs) => `<button class="bk-pad ${cls}" ${attrs}>${label}</button>`;
  const mv = (a, icon, cls = '', hold = false) => pad(cls, icon, `data-bk="mv" data-a="${a}" ${hold ? 'data-hold' : ''}`);
  /* The controls stay put while you play; only the small parts around them are redrawn. */
  function frame() {
    const p = who(v.me), c = p.body % 8;
    const top = `<div class="bk-me" style="--c:${CAST[c][3]}">${look(p)}<div><b class="nm">${esc(p.name)}</b><span>${teamName(v.team)}</span></div></div>`;
    if (v.phase === 'lobby' && v.duel) return `${top}<div id="bk-face">${Face.button}</div><h2>${L('1 vs 1 ⚔️', '1대1 ⚔️')}</h2><p class="note">${L('Fill a row and it flies over to your rival.', '줄을 채우면 상대에게 날아가요.')}</p>${guideButton()}`;
    if (v.phase === 'lobby') return `${top}<div id="bk-face">${Face.button}</div><h2>${v.pusher ? L('You are the PUSHER 🕹️', '당신은 밀기 담당 🕹️') : L('You are a DROPPER 🧱', '당신은 블록 담당 🧱')}</h2>
      <p class="note">${v.pusher ? L('You push finished rows over to the other team.', '완성된 줄을 상대 팀으로 밀어내요.') : L('You take turns dropping blocks.', '차례대로 블록을 내려놓아요.')}</p>
      <button class="btn ghost" data-bk="switch" ${v.full ? 'disabled' : ''}>⇄ ${L('Switch team', '팀 바꾸기')}</button>${v.pusher ? '' : `<button class="btn ghost" data-bk="push-me">🕹️ ${L('I want to be the pusher', '밀기 담당 할래요')}</button>`}${guideButton()}`;
    if (v.phase === 'wait') return `${top}<h2>${L('You’re in!', '참가 완료!')}</h2><p class="note">${L('Watch the TV and wait for the next game.', 'TV를 보며 다음 게임을 기다리세요.')}</p>${guideButton()}`;
    if (v.phase === 'over') return `${top}<h1>${v.winner === v.team ? L('🏆 You won!', '🏆 이겼어요!') : v.winner < 0 ? L('A draw!', '무승부!') : L('Buried! 🧱', '파묻혔어요! 🧱')}</h1><button class="btn big" data-bk="again">${L('Play again', '다시 하기')}</button>${guideButton()}`;
    if (v.role === 'drop') return `${top}<div id="bk-info"></div><div class="bk-controls">${mv('rot', '⟳', 'wide')}${mv('l', '◀', '', true)}${mv('r', '▶', '', true)}${mv('soft', '▼', '', true)}${mv('drop', '⤓', 'drop')}</div>`;
    return `${top}<div id="bk-info"></div><div class="bk-push"><div class="bk-arrows">${pad('', '▲', 'data-bk="sel" data-d="-1" data-hold')}<div id="bk-ladder"></div>${pad('', '▼', 'data-bk="sel" data-d="1" data-hold')}</div>
      <div class="bk-keys">${Object.entries(BLOCKS).map(([k, [color, symbol, en, ko]]) => pad('key', `${symbol}<small>${L(en, ko)}</small>`, `data-bk="key" data-c="${k}" style="--c:${color}"`)).join('')}</div></div>`;
  }
  let buzzed = '', myTurn = false;
  function show() {
    const stamp = [v.phase, v.role, v.n, v.team, v.duel, v.pusher, v.full, v.winner, people.length].join('|');
    if (stamp !== shell) {
      shell = stamp; release();
      app().innerHTML = `<header><span class="brand">BLOCK RUSH</span><span class="nm">${esc(who(v.me).name)}</span></header><main class="join">${frame()}</main>`;
      const fix = app().querySelector('[data-face]');
      if (!fix) Face.close();
      else fix.onclick = () => Face.editor(app().querySelector('.bk-me > span'), me.face, face => {
        me.face = face; store.set('block-player', me);
        send({ type: 'hello', pid: me.pid, name: me.name, face });
      });
    }
    const info = document.getElementById('bk-info');
    if (!info) return;
    const banner = v.count ? `<h1>${v.count}</h1>` : v.paused ? `<h2>⏸ ${L('Paused', '일시 정지')}</h2>` : '';
    let html;
    if (v.role === 'drop') {
      const mine = v.now === v.me, name = esc(who(v.now).name);
      html = banner || (v.duel ? `<p class="bk-say go">${L('Fill a row to send it over!', '줄을 채워 상대에게 보내요!')}</p>` : mine ? `<p class="bk-say go">${L('YOUR TURN!', '내 차례!')} ${v.shape ? nextPiece(v.shape) : ''}</p>`
        : `<p class="bk-say"><span><b class="nm">${name}</b> ${L('is building', '님이 쌓는 중')}${v.after === v.me ? ` · ${L('you’re next!', '다음은 나!')}` : ''}</span></p>`)
        + `<p class="bk-mine">${L('Next piece', '다음 블록')} ${nextPiece(v.next)}</p>`;
      app().querySelectorAll('[data-bk=mv]').forEach(b => { b.disabled = !mine || v.paused || !!v.count; });
      // Buzz when the turn arrives, and let go of anything still held down.
      const turnNow = mine && !v.count && !v.paused && v.winner === null;
      if (turnNow && !myTurn && !v.duel) navigator.vibrate?.(120);
      if (!mine) release();
      myTurn = turnNow;
    }
    else {
      const ready = v.rows.includes(v.sel);
      html = banner || `<p class="bk-say ${ready ? 'go' : ''}">${v.locked ? L('Wrong! Wait…', '틀렸어요! 잠깐…') : ready ? L('Tap the row’s colours, left to right', '줄의 색을 왼쪽부터 누르세요') : v.rows.length ? L('A row is full! Move to it ▲▼', '줄 완성! 화살표를 옮기세요 ▲▼') : L('Waiting for a full row…', '줄이 완성되길 기다려요…')}</p>
        <p class="bk-typed">${ready ? Array.from({ length: v.width }, (_, i) => v.typed[i] === undefined ? '<i></i>' : swatch(v.typed[i])).join('') : ''}</p>`;
      document.getElementById('bk-ladder').innerHTML = Array.from({ length: E.H }, (_, y) => `<i class="${v.rows.includes(y) ? 'full' : ''} ${y === v.sel ? 'sel' : ''}"></i>`).join('');
      app().querySelectorAll('[data-bk=key]').forEach(b => { b.disabled = !ready || v.locked || v.paused || !!v.count; });
      const key = v.rows.join();
      if (v.rows.length && key !== buzzed) navigator.vibrate?.([80, 60, 80]);
      buzzed = key;
    }
    if (info.dataset.html !== html) { info.dataset.html = html; info.innerHTML = html; }
    // Test bots are pointed at the next sensible button.
    app().querySelectorAll('[data-hint]').forEach(b => b.removeAttribute('data-hint'));
    if (v.hint) {
      const h = v.hint;
      const sel = h === 'up' ? '[data-d="-1"]' : h === 'down' ? '[data-d="1"]' : h[0] === 'k' ? `[data-c="${h.slice(1)}"]` : `[data-a="${h}"]`;
      app().querySelector(sel)?.setAttribute('data-hint', '');
    }
  }

  function landing(el) {
    const paint = () => { const s = el(); if (s) s.innerHTML = coverArt(); };
    loadArt(paint); paint();
  }
  return { host, join, landing, hasSaved: () => !!store.get(KEY) };
})();
