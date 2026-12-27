/* Coded Maze: two teams type little codes to race through the same maze from opposite ends.
   The TV shows the maze, phones are old-style computer terminals. Rules are in maze-engine.js. */
window.Maze = (function () {
  const { app, esc, store, rand, confetti, flash, ambience, burst } = UI;
  const E = MazeEngine, W = E.W;
  const pid_ = c => 'family-maze-v1-' + c, KEY = 'maze-host', MAX = 12, PER_TEAM = 6;
  const L = (en, ko) => `<span class="ht-en">${en}</span><span class="ht-ko">${ko}</span>`;
  const isKo = () => document.documentElement.lang === 'ko';
  const say = (en, ko) => isKo() ? ko : en;
  const ask = (en, ko) => confirm(say(en, ko));

  /* ---------- characters ---------- */
  const CAST = [
    ['Robo Rita', '로보 리타'], ['Cheese Wizard', '치즈 마법사'], ['Ninja Penguin', '닌자 펭귄'], ['Banana Detective', '바나나 탐정'],
    ['Cyber Cat', '사이버 고양이'], ['Cowboy Frog', '카우보이 개구리'], ['Space Dumpling', '우주 만두'], ['Disco Shark', '디스코 상어']
  ];
  const O = 'stroke="#05140c" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
  /* Each is [behind the face, in front of the face]. The face sits in a circle at 50,48. */
  const ART = [
    [`<g ${O}><path d="M50 18V6"/><circle cx="50" cy="6" r="5" fill="#ff4d5e"/><rect x="20" y="18" width="60" height="60" rx="10" fill="#9fb4c7"/><rect x="10" y="36" width="10" height="22" rx="4" fill="#ffd23f"/><rect x="80" y="36" width="10" height="22" rx="4" fill="#ffd23f"/><rect x="28" y="80" width="44" height="44" rx="8" fill="#7f95aa"/></g>`,
      `<g ${O}><rect x="37" y="92" width="26" height="14" rx="3" fill="#05140c"/><path d="M41 99h5m4 0h9" stroke="#5cff9d"/></g>`],
    [`<g ${O}><path d="M50 78L14 128h72z" fill="#6a3fd1"/><circle cx="50" cy="48" r="32" fill="#ffd23f"/><circle cx="24" cy="58" r="5" fill="#e0a800"/><circle cx="76" cy="34" r="6" fill="#e0a800"/></g>`,
      `<g ${O}><path d="M22 27L56 0l22 27z" fill="#6a3fd1"/><path d="M14 30h72" stroke-width="7" stroke="#8d63f0"/><circle cx="50" cy="15" r="4" fill="#ffd23f"/><path d="M84 122L94 70" stroke-width="5"/><circle cx="95" cy="66" r="5" fill="#5cff9d"/></g>`],
    [`<g ${O}><ellipse cx="50" cy="82" rx="36" ry="46" fill="#243044"/><ellipse cx="50" cy="96" rx="22" ry="28" fill="#fff"/><circle cx="50" cy="46" r="34" fill="#243044"/><path d="M34 126l-10 7h22zM66 126l10 7H54z" fill="#ff9a3d"/></g>`,
      `<g ${O}><path d="M19 28q31-12 62 0l-2 10q-29-10-58 0z" fill="#e5243b"/><path d="M80 32l16-8-6 16 9 8-18-4z" fill="#e5243b"/><path d="M42 75l8 9 8-9z" fill="#ff9a3d"/></g>`],
    [`<g ${O}><path d="M62 4q34 46 12 98-12 30-50 30-12-4 0-12 24-8 24-36z" fill="#ffd23f"/><circle cx="50" cy="48" r="32" fill="#ffe680"/></g>`,
      `<g ${O}><path d="M20 24q30-26 60 0l8 3H12z" fill="#8a5a2b"/><path d="M36 14h28" stroke="#05140c"/><path d="M26 126l8-40 16 16 16-16 8 40z" fill="#c49a6c"/><circle cx="84" cy="94" r="11" fill="#bfe9ff"/><path d="M76 103l-12 14" stroke-width="6"/></g>`],
    [`<g ${O}><path d="M18 42L16 4l28 18zM82 42L84 4 56 22z" fill="#ff5fb0"/><circle cx="50" cy="48" r="34" fill="#4b3a7a"/><path d="M24 130q0-52 26-52t26 52z" fill="#4b3a7a"/><path d="M76 116q24 0 18-30" fill="none" stroke="#4b3a7a" stroke-width="9"/></g>`,
      `<g ${O}><path d="M16 50Q14 12 50 12t34 38" fill="none" stroke="#37e6ff" stroke-width="7"/><rect x="9" y="40" width="13" height="24" rx="6" fill="#37e6ff"/><rect x="78" y="40" width="13" height="24" rx="6" fill="#37e6ff"/><path d="M12 70l16 4M12 80l16-2M88 70l-16 4M88 80l-16-2" stroke="#fff" stroke-width="2"/></g>`],
    [`<g ${O}><circle cx="28" cy="24" r="13" fill="#45c463"/><circle cx="72" cy="24" r="13" fill="#45c463"/><circle cx="50" cy="50" r="35" fill="#45c463"/><path d="M26 130q-4-50 24-50t24 50z" fill="#45c463"/></g>`,
      `<g ${O}><path d="M30 24q4-24 20-18 16-6 20 18z" fill="#a0602c"/><ellipse cx="50" cy="25" rx="44" ry="8" fill="#a0602c"/><path d="M32 84l18 22 18-22q-18 8-36 0z" fill="#e5243b"/></g>`],
    [`<g ${O}><circle cx="50" cy="52" r="42" fill="#cfe8ff"/><path d="M18 56q32-60 64 0 6 28-32 28T18 56z" fill="#fff0d6"/><rect x="26" y="88" width="48" height="38" rx="14" fill="#e8eef6"/></g>`,
      `<g ${O}><path d="M42 14q8 8 16 0M50 10v10" fill="none"/><rect x="38" y="98" width="24" height="14" rx="4" fill="#ff9a3d"/><path d="M22 122h16m24 0h16" stroke-width="8"/></g>`],
    [`<g ${O}><path d="M50 0q22 14 16 30H36q4-18 14-30z" fill="#4f8fd6"/><path d="M14 130Q4 20 50 14t36 116z" fill="#4f8fd6"/><path d="M28 130q0-52 22-52t22 52z" fill="#fff"/><path d="M15 80L0 104l18-4zM85 80l15 24-18-4z" fill="#4f8fd6"/></g>`,
      `<g ${O}><path d="M22 30l8 9 7-10 7 9 6-11 6 11 7-9 7 10 8-9-6-10H28z" fill="#fff"/><circle cx="50" cy="104" r="13" fill="#d7d7ea"/><path d="M37 104h26M50 91v26M41 95l18 18M59 95l-18 18" stroke-width="1.5"/></g>`]
  ];
  const safeFace = f => /^data:image\/jpeg;base64,[\w+/=]+$/.test(f || '') ? f : '';
  let sheet = false, artAsked = false;
  function loadArt(redraw) {
    if (artAsked) return;
    artAsked = true;
    Sprites.onLoad(() => { sheet = true; redraw(); });
    Sprites.add('maze', 'images/maze/lobby');
  }
  function look(p) {
    const i = p.body % 8;
    if (sheet) return Sprites.figure('maze', i, p.face, '💾', p.body * 47);
    const f = safeFace(p.face);
    return `<span class="sf mz-fig"><svg viewBox="0 0 100 134">${ART[i][0]}${f ? `<svg x="24" y="22" width="52" height="52" viewBox="0 0 52 52"><clipPath id="mz-c${i}"><circle cx="26" cy="26" r="25"/></clipPath><image href="${f}" width="52" height="52" clip-path="url(#mz-c${i})"/></svg>` : '<circle cx="50" cy="48" r="24" fill="#fde4c2"/><circle cx="42" cy="44" r="3"/><circle cx="58" cy="44" r="3"/><path d="M40 56q10 9 20 0" fill="none" stroke="#111" stroke-width="3"/>'}<circle cx="50" cy="48" r="26" fill="none" ${O}/>${ART[i][1]}</svg></span>`;
  }
  const costume = p => L(CAST[p.body % 8][0], CAST[p.body % 8][1]);
  const tname = t => L(E.TEAMS[t].en, E.TEAMS[t].ko);
  const cover = '<img class="mz-cover" src="images/maze/cover.webp" alt="Coded Maze">';

  /* ---------- sound ---------- */
  let ac, muted = () => false;
  function tone(freq, dur, type = 'square', when = 0, vol = .12, to) {
    if (!ac || muted()) return;
    const o = ac.createOscillator(), a = ac.createGain(), t = ac.currentTime + when;
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(a).connect(ac.destination); o.start(t); o.stop(t + dur);
  }
  const notes = (list, gap, dur, type) => list.forEach((f, i) => tone(f, dur, type, i * gap));
  const SOUND = {
    bump: () => tone(150, .35, 'sawtooth', 0, .3, 55), open: () => notes([330, 440, 660], .07, .1), shut: () => tone(110, .25, 'square', 0, .3, 60),
    unlock: () => notes([660, 880, 1320], .09, .15, 'triangle'), key: () => notes([988, 1319], .09, .2, 'triangle'), pickup: () => notes([523, 784, 1047], .06, .1),
    spawn: () => tone(1500, .08, 'square', 0, .05), place: () => notes([220, 196], .12, .12), trap: () => notes([600, 450, 300, 180], .1, .18, 'sawtooth'),
    light: () => tone(400, .2, 'triangle', 0, .2, 1200), defuse: () => notes([700, 900, 1100], .06, .09), grab: () => notes([400, 600], .06, .08), drop: () => tone(300, .2, 'square', 0, .15, 120),
    win: () => notes([523, 659, 784, 1047, 784, 1047, 1319], .13, .35, 'triangle')
  };
  function unlockSound() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch { } }

  /* ---------- the cheat sheet (phones and TV) ---------- */
  const SHEET = {
    driver: [['forward.3', 'Walk 3 squares the way you face', '바라보는 쪽으로 3칸', '앞.3'], ['back.2', 'Walk 2 squares backwards', '뒤로 2칸', '뒤.2'], ['left', 'Turn left (no step)', '왼쪽으로 돌기', '왼쪽'], ['right', 'Turn right (no step)', '오른쪽으로 돌기', '오른쪽'], ['turn.around', 'Face the other way', '뒤돌기', '돌기.뒤'], ['grab', 'Pick up the obstacle in front of you', '앞의 장애물 줍기', '줍기'], ['drop', 'Put an obstacle behind you (or drop.duck)', '내 뒤에 장애물 놓기', '놓기'], ['unlock.door', 'Use a colour key. Stand next to the door', '문 옆에서 색깔 열쇠 사용', '잠금해제.문'], ['cluck', 'Only if you are cursed', '닭 저주에 걸렸을 때만', '꼬끼오']],
    coder: [['open.door5', 'Open an unlocked door', '잠금 해제된 문 열기', '열기.문5'], ['shut.door5', 'Slam a door shut (20s cool-down)', '문 닫기 (20초 대기)', '닫기.문5'], ['turn.light3', 'Light up dark room 3 for 45s', '3번 어두운 방 45초 켜기', '불.3'], ['scan.door5', 'Show the lock puzzle on a door', '문의 자물쇠 문제 보기', '스캔.문5'], ['switch.red,green,red', 'Answer a colour lock (or r,g,r)', '색깔 자물쇠 정답', '스위치.빨강,초록,빨강'], ['code.42', 'Answer a number lock', '숫자 자물쇠 정답', '암호.42'], ['web.f7', 'Place a trap you own at column f, row 7', 'f열 7번 칸에 함정 놓기', '거미줄.f7'], ['defuse.g5', 'Delete an enemy trap (solve its puzzle)', '상대 함정 해체 (문제 풀기)', '해제.g5']],
    both: [['toss.2', 'Throw away backpack slot 2', '가방 2번 칸 버리기', '버리기.2']]
  };
  const sheetRow = ([cmd, en, ko, kc]) => `<button class="mz-code" data-ins="${cmd}"><code class="nm">${cmd}</code><span>${L(en, ko)}<small class="nm">${kc}</small></span></button>`;
  function sheetHtml(opts) {
    return `<h2>${L('CHEAT SHEET', '치트시트')}</h2><p>${L('Tap a code to copy it to your command line.', '코드를 누르면 입력창에 들어가요.')}</p>
      <p class="mz-tip">${L('Change the numbers to suit: tap a code, then the number buttons. forward.8, back.5, open.door2, turn.light3.', '숫자는 바꿔 쓰세요: 코드를 누른 다음 숫자 버튼을 누르면 돼요. forward.8, back.5, open.door2, turn.light3.')}</p>
      <h3>🎮 ${L('Driver (moves the traveller)', '운전자 (말을 움직여요)')}</h3>${SHEET.driver.map(sheetRow).join('')}
      <h3>💻 ${L('Coders (everyone else)', '코더 (나머지 팀원)')}</h3>${SHEET.coder.map(sheetRow).join('')}${opts?.sneaky ? sheetRow(['scan.traps', 'Find hidden enemy traps near your traveller', '내 말 근처의 숨은 함정 찾기', '스캔.함정']) : ''}
      <h3>🎒 ${L('Anyone', '누구나')}</h3>${SHEET.both.map(sheetRow).join('')}
      <p class="mz-tip">${L('Team of one? You can type everything.', '혼자 팀이면 모든 코드를 쓸 수 있어요.')}</p>
      <h3>🪤 ${L('Traps (they only hit the other team)', '함정 (상대 팀에게만 작동)')}</h3>${Object.entries(E.TRAPS).map(([k, x]) => `<p class="mz-rule"><em>${x.icon}</em><span><b class="nm">${k}</b> · ${L(x.en, x.ko)}<br>${L(x.den, x.dko)}</span></p>`).join('')}
      <h3>📜 ${L('Rules', '규칙')}</h3>${[
        ['🏁', 'First traveller to reach the other team’s start wins.', '상대 팀 출발점에 먼저 도착하면 승리!'],
        ['💥', 'Walk too far into a wall or shut door: wait 5 seconds for every extra square.', '벽이나 닫힌 문에 부딪히면 남은 칸마다 5초 대기.'],
        ['🔑', 'Walk over a key to take it. Colour keys open the same colour door: the driver unlocks, a coder opens.', '열쇠 위를 지나면 획득. 같은 색 문: 운전자가 잠금 해제, 코더가 열기.'],
        ['🔓', 'Once unlocked, a door can never be locked again. It can still be shut.', '한 번 해제한 문은 다시 잠기지 않아요. 닫을 수는 있어요.'],
        ['🎁', 'Traps pop up for 20 seconds. Walk over one to put it in your backpack.', '함정 아이템은 20초 동안 나타나요. 지나가면 가방에 담겨요.'],
        ['🦆', 'Obstacles block the way until you grab them. Yours only block the other team.', '장애물은 주워야 지나가요. 내가 놓은 것은 상대만 막아요.'],
        ['🎒', 'The team backpack holds 5 things.', '팀 가방에는 5개까지.']
      ].map(([i, en, ko]) => `<p class="mz-rule"><em>${i}</em><span>${L(en, ko)}</span></p>`).join('')}`;
  }
  function overlay(html) {
    let box = document.getElementById('mz-sheet');
    if (box) return box.remove();
    box = document.createElement('div'); box.id = 'mz-sheet'; document.body.appendChild(box);
    box.innerHTML = `<div class="mz-paper"><div class="mz-bar"><button class="mz-btn" data-close>✕ ${L('Close', '닫기')}</button><span><button class="mz-btn" data-lang="en">EN</button><button class="mz-btn" data-lang="ko">한국어</button></span></div>${html}</div>`;
    box.onclick = e => {
      const ins = e.target.closest('[data-ins]'), input = document.getElementById('mz-in');
      if (ins && input) { input.value = ins.dataset.ins; input.dispatchEvent(new Event('input', { bubbles: true })); }
      if (e.target === box || e.target.closest('[data-close]') || ins && input) box.remove();
    };
  }

  /* =================================================================== Host (TV) */
  let g, peer, status = 'Connecting…', heard = 0, painted = {}, clock = null, pops = [];
  const conns = new Map();
  const by = id => g.players.find(p => p.pid === id);
  const team = t => g.players.filter(p => p.team === t);
  const driverOf = t => { const list = team(t); return list.find(p => p.pid === g.drivers[t]) || list[0]; };
  const S = () => g.S;
  const playing = () => g.phase === 'game' && g.S;

  function host(resume) {
    g = (resume && store.get(KEY)) || { code: rand(5, 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'), players: [], drivers: [null, null], phase: 'lobby', opts: {}, wins: [0, 0], serial: 0, S: null };
    g.opts = { length: 'full', dark: true, sneaky: false, easy: false, ownLocks: false, quiet: false, ...g.opts };
    muted = () => g.opts.quiet;
    heard = g.S?.serial || 0;
    document.addEventListener('pointerdown', unlockSound);
    document.addEventListener('click', hostClick);
    loadArt(() => { painted = {}; render(); });
    open(); update();
    clock = setInterval(beat, 250);
    window.addEventListener('beforeunload', () => peer && peer.destroy());
  }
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
        if (same) { g.drivers = g.drivers.map(d => d === same.pid ? id : d); (p = same).pid = id; }
        else if (g.players.length >= MAX) return c.send({ type: 'refused', why: 'The room is full.' });
        else {
          const body = [...Array(16).keys()].find(k => !g.players.some(x => x.body === k));
          g.players.push(p = { pid: id, name, body, team: team(0).length <= team(1).length ? 0 : 1 });
        }
      }
      p.face = String(m.face || '').slice(0, 80000);
      c.pid = id; c.sentRoster = ''; c.sentView = ''; conns.set(id, c); return update();
    }
    const p = by(c.pid);
    if (!p || conns.get(p.pid) !== c) return;
    if (g.phase === 'lobby') {
      if (m.type === 'team' && (m.t === 0 || m.t === 1) && m.t !== p.team && team(m.t).length < PER_TEAM) { g.drivers = g.drivers.map(d => d === p.pid ? null : d); p.team = m.t; return update(); }
      if (m.type === 'drive') { g.drivers[p.team] = p.pid; return update(); }
      return;
    }
    if (m.type === 'again' && S().winner !== null) return m.n === g.serial && start(true);
    if (m.n !== g.serial) return;
    if (m.type === 'drive') { const d = driverOf(p.team); if (d && !conns.has(d.pid)) { g.drivers[p.team] = p.pid; update(); } return; }
    if (m.type !== 'cmd') return;
    const text = String(m.text || '').slice(0, 60);
    const who = { id: p.pid, team: p.team, driver: driverOf(p.team)?.pid === p.pid, solo: team(p.team).length === 1 };
    const res = E.command(S(), who, text, Date.now());
    c.send({ type: 'res', text, lines: res.lines });
    // Teammates see what was typed and how it went, but not each other's puzzles.
    const short = res.lines.filter(l => l.tone === 'good' || l.tone === 'bad').slice(0, 2);
    if (short.length) for (const mate of team(p.team)) if (mate !== p) conns.get(mate.pid)?.send({ type: 'feed', who: p.name, text, lines: short });
    changed();
  }

  function start(again) {
    if (!team(0).length || !team(1).length) { g.phase = 'lobby'; return update(); }
    // In a rematch the next person on each team takes the wheel.
    g.drivers = [0, 1].map(t => {
      const list = team(t), now = list.findIndex(p => p.pid === driverOf(t).pid);
      return list[(now + (again ? 1 : 0)) % list.length].pid;
    });
    g.S = E.newGame(g.opts, Date.now());
    for (const T of g.S.teams) T.frozenUntil = Date.now() + 3000;
    g.phase = 'game'; g.serial++; g.counted = false; heard = 0; pops = []; painted = {};
    flash(say('READY… CODE!', '준비… 코딩!'), say('Race to the other side', '반대편까지 달려요'), 'day');
    update();
  }

  /* Sounds and banners for whatever just happened. */
  function changed() {
    const s = S();
    for (const x of s.events) {
      if (x.n <= heard) continue;
      heard = x.n;
      SOUND[x.type]?.();
      const who = x.team === undefined ? '' : tname(x.team);
      if (x.type === 'bump') pop(x.team, `💥 ${who}: ${L(`BONK! Wait ${x.secs}s`, `쿵! ${x.secs}초 대기`)}`);
      if (x.type === 'trap') { const i = E.TRAPS[x.kind]; pop(x.team, `${i.icon} ${who} ${L('hit', '함정:')} ${L(i.en, i.ko)}!<small>${L(i.den, i.dko)}</small>`, 4500); burst([i.icon, '💥'], 18); }
      if (x.type === 'place') pop(x.team, `😈 ${who} ${L('armed a trap…', '팀이 함정을 설치…')}`);
      if (x.type === 'unlock') pop(x.team, `🔓 ${who}: door${x.door} ${L('unlocked!', '잠금 해제!')}`);
      if (x.type === 'key') pop(x.team, `🔑 ${who} ${L(`found the ${x.colour} key`, `팀이 ${E.COLOURS[x.colour].ko} 열쇠 획득`)}`);
      if (x.type === 'pickup') pop(x.team, `🎒 ${who} ${L('grabbed a', '획득:')} ${E.TRAPS[x.kind].icon}`);
      if (x.type === 'drop') pop(x.team, `${E.OBSTACLES[x.kind].icon} ${who} ${L('left a present behind', '팀이 선물을 두고 갔어요')}`);
    }
    if (s.winner !== null && !g.counted) {
      g.counted = true; g.wins[s.winner]++;
      SOUND.win(); flash(say(`${E.TEAMS[s.winner].en} WINS!`, `${E.TEAMS[s.winner].ko} 승리!`), '🏁', 'save'); confetti(); burst(['🏁', '🏆', '💾', '⭐'], 40);
    }
    update();
  }
  function pop(t, html, ms = 2600) { pops.push({ t, html, until: Date.now() + ms }); if (pops.length > 3) pops.shift(); }
  function beat() {
    if (!playing()) return;
    if (E.tick(S(), Date.now())) return changed();
    render(); sendViews();
  }

  /* ---------- sending to phones ---------- */
  function view(p) {
    if (g.phase !== 'game') return { phase: 'lobby', me: p.pid, team: p.team, driver: driverOf(p.team)?.pid === p.pid, opts: g.opts };
    const s = S(), T = s.teams[p.team], now = Date.now(), d = driverOf(p.team);
    // Time left, rounded to whole seconds, so clocks on phones need not agree with the TV.
    const left = until => Math.max(0, Math.ceil((until - now) / 1000));
    return {
      phase: 'game', n: g.serial, me: p.pid, team: p.team, driver: d?.pid === p.pid, solo: team(p.team).length === 1,
      driverName: d?.name || '', driverOff: !!d && !conns.has(d.pid), facing: T.face, at: T.ghostUntil > now ? null : E.coord(T.pos),
      frozen: left(T.frozenUntil), jam: left(s.locked[p.pid] || 0), mirror: left(T.mirrorUntil), ghost: left(T.ghostUntil), ink: left(T.inkUntil),
      web: T.web, disco: T.disco, chicken: T.chicken, bag: T.bag.map(({ t, k, c }) => ({ t, k, c })),
      traps: s.traps.filter(x => x.team === p.team).map(x => ({ k: x.k, at: E.coord(x.cell) })),
      winner: s.winner, secs: Math.round(((s.ended || now) - s.began) / 1000), opts: s.opts
    };
  }
  function sendViews() {
    const roster = g.players.map(({ pid, name, face, body, team }) => ({ pid, name, face, body, team }));
    const stamp = roster.map(p => p.pid + p.name + p.body + p.team + (p.face || '').length + (p.face || '').slice(-24)).join();
    for (const p of g.players) {
      const c = conns.get(p.pid);
      if (!c || !c.open) continue;
      if (c.sentRoster !== stamp) { c.send({ type: 'roster', roster, drivers: [driverOf(0)?.pid, driverOf(1)?.pid] }); c.sentRoster = stamp; c.sentView = ''; }
      const v = view(p), json = JSON.stringify(v);
      if (c.sentView !== json) { c.send({ type: 'view', view: v }); c.sentView = json; }
    }
  }
  function update() { store.set(KEY, g); sendViews(); render(); }

  /* ---------- the maze picture ---------- */
  const C = 30, PAD = 22, SIZE = W * C + PAD * 2;
  const cx = i => PAD + (i % W) * C + C / 2, cy = i => PAD + Math.floor(i / W) * C + C / 2;
  const emo = (i, icon, size = 19, cls = '') => `<text class="mz-emo ${cls}" x="${cx(i)}" y="${cy(i) + 1}" font-size="${size}">${icon}</text>`;
  function walls(s) {
    let d = '';
    for (let i = 0; i < W * W; i++) {
      const x = PAD + (i % W) * C, y = PAD + Math.floor(i / W) * C;
      if (!E.linked(s.open, i, 0)) d += `M${x} ${y}h${C}`;
      if (!E.linked(s.open, i, 3)) d += `M${x} ${y}v${C}`;
      if (i % W === W - 1) d += `M${x + C} ${y}v${C}`;
      if (i >= W * (W - 1)) d += `M${x} ${y + C}h${C}`;
    }
    return d;
  }
  function frame(s) {
    let out = `<rect x="${PAD}" y="${PAD}" width="${W * C}" height="${W * C}" class="mz-floor"/>`;
    for (let k = 0; k < W; k++) {
      const m = PAD + k * C + C / 2;
      out += `<g class="mz-axis"><text x="${m}" y="${PAD / 2}">${E.LETTERS[k]}</text><text x="${m}" y="${SIZE - PAD / 2}">${E.LETTERS[k]}</text><text x="${PAD / 2}" y="${m}">${k + 1}</text><text x="${SIZE - PAD / 2}" y="${m}">${k + 1}</text></g>`;
    }
    // Each finish square wears the colour of the team that is running to it.
    [0, 1].forEach(t => { const i = E.goal(s, t); out += `<rect x="${cx(i) - C / 2}" y="${cy(i) - C / 2}" width="${C}" height="${C}" fill="${E.TEAMS[t].hex}" opacity=".45"/>${emo(i, '🏁', 17)}`; });
    return out;
  }
  function things(s, now) {
    let out = '';
    for (const k of s.keys) if (!(k.got[0] && k.got[1])) out += `<circle cx="${cx(k.cell)}" cy="${cy(k.cell)}" r="12" fill="${E.COLOURS[k.colour].hex}" stroke="#05140c" stroke-width="2"/>${emo(k.cell, '🔑', 14)}`;
    for (const o of s.obstacles) out += (o.team >= 0 ? `<circle cx="${cx(o.cell)}" cy="${cy(o.cell)}" r="13" fill="none" stroke="${E.TEAMS[o.team].hex}" stroke-width="3"/>` : '') + emo(o.cell, E.OBSTACLES[o.kind].icon, 21);
    for (const x of s.traps) if (!s.opts.sneaky || now - x.at < 3000) out += `<rect x="${cx(x.cell) - 13}" y="${cy(x.cell) - 13}" width="26" height="26" rx="6" fill="${E.TEAMS[x.team].hex}" opacity=".38" stroke="${E.TEAMS[x.team].hex}" stroke-width="2"/>${emo(x.cell, E.TRAPS[x.k].icon, 18)}`;
    for (const p of s.pickups) out += `<g class="mz-gift ${p.until - now < 5000 ? 'going' : ''}"><rect x="${cx(p.cell) - 13}" y="${cy(p.cell) - 13}" width="26" height="26" rx="5"/>${emo(p.cell, E.TRAPS[p.k].icon, 17)}</g>`;
    return out;
  }
  const DOOR_HEX = { plain: '#c8894b', switch: '#ff5fd2', code: '#e8f4ff' };
  function doors(s) {
    return s.doors.map(d => {
      const mx = (cx(d.a) + cx(d.b)) / 2, my = (cy(d.a) + cy(d.b)) / 2, across = Math.abs(d.a - d.b) === 1;
      const hex = d.kind === 'key' ? E.COLOURS[d.colour].hex : DOOR_HEX[d.kind], h = C / 2;
      const seg = (from, to) => across ? `M${mx} ${my + from}V${my + to}` : `M${mx + from} ${my}H${mx + to}`;
      const locked = !E.unlocked(s, d, 0) && !E.unlocked(s, d, 1);
      // With "each team cracks its own", dots show who has this one open to them.
      const dots = s.opts.ownLocks && d.kind !== 'plain' ? [0, 1].filter(t => d.unlocked[t]).map((t, i) => `<circle cx="${mx - 5 + i * 10}" cy="${my + 11}" r="3.5" fill="${E.TEAMS[t].hex}"/>`).join('') : '';
      return `<g class="mz-door ${d.open ? 'open' : ''}"><path d="${d.open ? seg(-h, -h + 6) + seg(h - 6, h) : seg(-h, h)}" stroke="${hex}"/>
        <rect x="${mx - (locked ? 12 : 8)}" y="${my - 8}" width="${locked ? 24 : 16}" height="15" rx="4" fill="#05140c" stroke="${hex}" stroke-width="1.5"/><text x="${mx}" y="${my}">${d.n}${locked ? '🔒' : ''}</text>${dots}</g>`;
    }).join('');
  }
  function darkness(s, now) {
    let out = s.lights.map(z => {
      const x = PAD + z.x * C, y = PAD + z.y * C, w = z.w * C, h = z.h * C, on = z.until > now;
      if (!on) return `<g class="mz-dark"><rect x="${x + 1}" y="${y + 1}" width="${w - 2}" height="${h - 2}" rx="6"/><text x="${x + w / 2}" y="${y + h / 2}">💡${z.n}</text></g>`;
      return `<g class="mz-lit ${z.until - now < 6000 ? 'going' : ''}"><rect x="${x + 1}" y="${y + 1}" width="${w - 2}" height="${h - 2}" rx="6"/><text x="${x + 14}" y="${y + 10}">${z.n}</text></g>`;
    }).join('');
    for (const T of s.teams) if (T.inkUntil > now) out += `<g class="mz-ink"><circle cx="${cx(T.pos)}" cy="${cy(T.pos)}" r="${C * 2.7}"/><text x="${cx(T.pos)}" y="${cy(T.pos) - C * 1.5}">🦑</text></g>`;
    return out;
  }
  const inDark = (s, i, now) => s.lights.some(z => z.until <= now && i % W >= z.x && i % W < z.x + z.w && Math.floor(i / W) >= z.y && Math.floor(i / W) < z.y + z.h) || s.teams.some(T => T.inkUntil > now && E.near(T.pos, i) <= 2);
  function traveller(s, t, now) {
    const T = s.teams[t], p = driverOf(t), hex = E.TEAMS[t].hex;
    if (T.ghostUntil > now) return '';
    if (inDark(s, T.pos, now)) return `<text class="mz-emo" x="0" y="0" font-size="20">👀</text><circle r="15" fill="none" stroke="${hex}" stroke-width="2.5" stroke-dasharray="4 4"/>`;
    const f = safeFace(p?.face);
    return `<path d="M-7 -13L0 -22L7 -13Z" transform="rotate(${T.face * 90})" fill="${hex}" stroke="#05140c" stroke-width="2"/>
      <circle r="13.5" fill="${hex}" stroke="#05140c" stroke-width="2"/>${f ? `<clipPath id="mz-face${t}"><circle r="11"/></clipPath><image href="${f}" x="-11" y="-11" width="22" height="22" clip-path="url(#mz-face${t})"/>` : '<text class="mz-emo" y="1" font-size="15">🙂</text>'}
      ${T.frozenUntil > now ? '<text class="mz-emo" x="11" y="-10" font-size="13">⏳</text>' : ''}`;
  }

  /* Only touch a part of the screen when it has changed, so animations keep running. */
  function paint(id, html) {
    const el = document.getElementById(id);
    if (el && painted[id] !== html) { painted[id] = html; el.innerHTML = html; }
  }
  function board() {
    const s = S(), now = Date.now();
    if (!document.getElementById('mz-svg')) {
      painted = {};
      app().querySelector('main').innerHTML = `<div class="mz-table"><section class="mz-team" id="mz-t0"></section>
        <div class="mz-mid"><div class="mz-board"><svg id="mz-svg" viewBox="0 0 ${SIZE} ${SIZE}"><g id="mz-frame"></g><g id="mz-things"></g><path id="mz-walls" class="mz-walls"/><g id="mz-doors"></g><g id="mz-darkness"></g>
          <g class="mz-man" id="mz-m0"></g><g class="mz-man" id="mz-m1"></g></svg><div id="mz-pops"></div><div id="mz-end"></div></div></div>
        <section class="mz-team" id="mz-t1"></section></div>
        <div class="mz-tools"><button class="mz-btn" data-mz="sheet">📖 ${L('Cheat sheet', '치트시트')}</button><button class="mz-btn" data-mz="quiet" id="mz-quiet"></button><span id="mz-time"></span></div>`;
      document.getElementById('mz-walls').setAttribute('d', walls(s));
    }
    paint('mz-frame', frame(s));
    paint('mz-things', things(s, now));
    paint('mz-doors', doors(s));
    paint('mz-darkness', darkness(s, now));
    paint('mz-quiet', g.opts.quiet ? '🔇' : '🔊');
    [0, 1].forEach(t => {
      const T = s.teams[t], man = document.getElementById('mz-m' + t);
      // Side by side when both travellers share a square.
      const shift = s.teams[0].pos === s.teams[1].pos ? (t ? 7 : -7) : 0;
      man.style.transform = `translate(${cx(T.pos) + shift}px,${cy(T.pos)}px)`;
      paint('mz-m' + t, traveller(s, t, now));
      paint('mz-t' + t, panel(t, now));
    });
    pops = pops.filter(p => p.until > now);
    paint('mz-pops', pops.map(p => `<div class="mz-pop" style="--team:${E.TEAMS[p.t].hex}">${p.html}</div>`).join(''));
    const secs = Math.max(0, Math.floor(((s.ended || now) - s.began) / 1000));
    paint('mz-time', `⏱ ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`);
    paint('mz-end', s.winner === null ? '' : ending(s));
  }
  const slot = it => !it ? '<i></i>' : it.t === 'trap' ? `<i class="has">${E.TRAPS[it.k].icon}<small class="nm">${it.k}</small></i>`
    : it.t === 'key' ? `<i class="has" style="background:${E.COLOURS[it.c].hex}">🔑</i>` : `<i class="has">${E.OBSTACLES[it.k].icon}<small class="nm">${it.k}</small></i>`;
  function effects(T, now) {
    const secs = until => Math.ceil((until - now) / 1000), out = [];
    if (T.frozenUntil > now) out.push(`⏳ ${L('wait', '대기')} ${secs(T.frozenUntil)}s`);
    if (T.web) out.push(`🕸️ ×${T.web}`);
    if (T.chicken) out.push(`🐔 ×${T.chicken}`);
    if (T.disco) out.push(`🪩 ×${T.disco}`);
    if (T.mirrorUntil > now) out.push(`🪞 ${secs(T.mirrorUntil)}s`);
    if (T.ghostUntil > now) out.push(`👻 ${secs(T.ghostUntil)}s`);
    if (T.inkUntil > now) out.push(`🦑 ${secs(T.inkUntil)}s`);
    return out.map(x => `<em>${x}</em>`).join('');
  }
  function panel(t, now) {
    const s = S(), T = s.teams[t], d = driverOf(t), coders = team(t).filter(p => p !== d);
    const who = p => `<li>${look(p)}<b class="nm">${esc(p.name)}</b>${conns.has(p.pid) ? '' : ' 📵'}</li>`;
    return `<div class="mz-head" style="--team:${E.TEAMS[t].hex}"><h2>${tname(t)}</h2><small>★ ${g.wins[t]} · ${t ? '◀' : ''} ${L('goal', '목표')} <span class="nm">${E.coord(E.goal(s, t))}</span> ${t ? '' : '▶'}</small></div>
      <div class="mz-driver">${d ? `${look(d)}<div><small>🎮 ${L('DRIVER', '운전자')}</small><b class="nm">${esc(d.name)}</b>${conns.has(d.pid) ? '' : ' 📵'}</div>` : ''}</div>
      <div class="mz-fx">${effects(T, now)}</div>
      <p>🎒 ${L('Backpack', '가방')}</p><div class="mz-bag">${[0, 1, 2, 3, 4].map(i => slot(T.bag[i])).join('')}</div>
      <ul class="mz-coders">${coders.map(who).join('')}</ul>
      <p class="mz-stats">💥 ${T.bumps} · 🪤 ${T.sprung} · 🔓 ${T.cracked}</p>
      ${coders.length ? `<button class="mz-link" data-mz="swap" data-v="${t}">🔁 ${L('Swap driver', '운전자 교대')}</button>` : ''}`;
  }
  function ending(s) {
    const T = s.teams;
    const most = (k, icon, en, ko) => T[0][k] === T[1][k] ? '' : `<p>${icon} <b>${tname(T[0][k] > T[1][k] ? 0 : 1)}</b> ${L(en, ko)}</p>`;
    return `<div class="mz-end"><h1 style="color:${E.TEAMS[s.winner].hex}">${tname(s.winner)} ${L('WINS!', '승리!')}</h1>
      ${most('bumps', '🤕', 'gets the Wall Kisser award', '— 벽 뽀뽀상')}${most('cracked', '🧠', 'gets the Super Hacker award', '— 천재 해커상')}${most('sprung', '🪤', 'gets the Trap Magnet award', '— 함정 자석상')}${most('typed', '⌨️', 'gets the Busiest Fingers award', '— 바쁜 손가락상')}
      <div><button class="mz-btn big" data-mz="again">▶ ${L('Rematch (new maze)', '재대결 (새 미로)')}</button><button class="mz-btn" data-mz="lobby">${L('Lobby', '대기실')}</button></div></div>`;
  }

  function lobby() {
    const url = `${location.origin}${location.pathname}?game=maze&join=${g.code}`, q = qrcode(0, 'M');
    q.addData(url); q.make();
    const ready = team(0).length && team(1).length;
    const column = t => `<div class="mz-squad" style="--team:${E.TEAMS[t].hex}"><h3>${tname(t)}</h3><div class="mz-people">${team(t).map(p => {
      const drives = driverOf(t) === p;
      return `<div class="mz-person">${look(p)}<b class="nm">${esc(p.name)}</b><small>${drives ? '🎮 ' + L('Driver', '운전자') : '💻 ' + L('Coder', '코더')}${conns.has(p.pid) ? '' : ' 📵'}</small>
        <span><button data-mz="move" data-v="${esc(p.pid)}" title="Change team">⇄</button><button data-mz="drive" data-v="${esc(p.pid)}" title="Make driver">🎮</button><button data-mz="kick" data-v="${esc(p.pid)}" title="Remove">✕</button></span></div>`;
    }).join('') || `<p>${L('Waiting for players…', '참가자를 기다리는 중…')}</p>`}</div></div>`;
    const seg = (key, choices) => `<div class="mz-seg">${choices.map(([v, label]) => `<button data-mz="opt" data-k="${key}" data-v="${v}" class="${String(g.opts[key]) === String(v) ? 'on' : ''}">${label}</button>`).join('')}</div>`;
    const onOff = [[true, L('On', '켬')], [false, L('Off', '끔')]];
    return `<div class="mz-lobby"><section class="mz-box center">${cover}<h2>${L('Scan to join', 'QR을 찍고 참가하세요')}</h2><div class="qr">${q.createSvgTag({ cellSize: 6, margin: 12, scalable: true })}</div><div class="code">${g.code}</div><a class="url" href="${url}" target="_blank">${url}</a></section>
      <section class="mz-box"><h2>${L('Players', '참가자')} (${g.players.length}/${MAX})</h2>${column(0)}${column(1)}
        <button class="mz-btn big" data-mz="start" ${ready ? '' : 'disabled'}>${ready ? '▶ ' + L('RUN MAZE', '미로 시작') : L('Each team needs a player', '팀마다 1명 이상 필요해요')}</button></section>
      <section class="mz-box"><h3>${L('Maze', '미로')}</h3>${seg('length', [['quick', L('Quick', '짧게')], ['full', L('Full', '길게')]])}
        <h3>${L('Lock puzzles', '자물쇠 문제')}</h3>${seg('easy', [[true, L('Little kids', '어린이')], [false, L('Tricky', '어렵게')]])}
        <h3>${L('Dark rooms', '어두운 방')}</h3>${seg('dark', onOff)}
        <h3>${L('Hidden traps', '숨은 함정')}</h3>${seg('sneaky', onOff)}
        <h3>${L('Unlocked doors', '문 잠금 해제')}</h3>${seg('ownLocks', [[false, L('Open to both', '양 팀 공용')], [true, L('Each team its own', '팀마다 따로')]])}
        <button class="mz-btn" data-mz="quiet">${g.opts.quiet ? '🔇 ' + L('Sound off', '소리 끔') : '🔊 ' + L('Sound on', '소리 켬')}</button><button class="mz-btn" data-mz="sheet">📖 ${L('Cheat sheet', '치트시트')}</button></section></div>`;
  }
  function render() {
    if (!g) return;
    document.body.classList.add('host', 'maze');
    ambience('night');
    if (!app().querySelector('header')) app().innerHTML = '<header><span class="brand">CODED MAZE_</span><span id="mz-room"></span><span id="mz-nav"></span></header><div id="mz-status"></div><main></main>';
    paint('mz-room', `${L('Room', '방')} <b class="nm">${g.code}</b>`);
    paint('mz-nav', `<button class="mz-link" data-mz="full">⛶</button><button class="mz-link" data-mz="quit">${g.phase === 'lobby' ? L('All games', '게임 목록') : L('End game', '게임 끝내기')}</button>`);
    paint('mz-status', status ? `<div class="warn">${esc(status)}</div>` : '');
    if (playing()) return board();
    const main = app().querySelector('main'), html = lobby();
    if (painted.lobby !== html || !main.querySelector('.mz-lobby')) { painted = { ...painted, lobby: html }; main.innerHTML = html; }
  }
  function hostClick(e) {
    const el = e.target.closest('[data-mz]');
    if (!el || el.disabled) return;
    const { mz, v, k } = el.dataset;
    switch (mz) {
      case 'full': document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); return;
      case 'sheet': return overlay(sheetHtml(g.opts));
      case 'kick': if (!ask(`Remove ${by(v).name}?`, `${by(v).name}님을 내보낼까요?`)) return; conns.get(v)?.send({ type: 'refused', why: 'The host removed you.' }); conns.delete(v); g.players = g.players.filter(p => p.pid !== v); break;
      case 'move': { const p = by(v); if (team(1 - p.team).length >= PER_TEAM) return; g.drivers = g.drivers.map(d => d === v ? null : d); p.team = 1 - p.team; break; }
      case 'drive': g.drivers[by(v).team] = v; break;
      case 'swap': { const list = team(+v), i = list.indexOf(driverOf(+v)); g.drivers[+v] = list[(i + 1) % list.length].pid; break; }
      case 'opt': g.opts[k] = k === 'length' ? v : v === 'true'; break;
      case 'quiet': g.opts.quiet = !g.opts.quiet; break;
      case 'start': return start(false);
      case 'again': return start(true);
      case 'lobby': g.phase = 'lobby'; painted = {}; break;
      case 'quit': if (g.phase === 'lobby') { location.href = location.pathname; return; } if (!ask('End this race and return to the lobby?', '경주를 끝내고 대기실로 갈까요?')) return; g.phase = 'lobby'; painted = {}; break;
    }
    update();
  }

  /* =================================================================== Player (phone terminal) */
  let code, me, link, conn, v, people = [], drivers = [], retry, refused = false, key = '', log = [], history = [], back = 0, serial = 0, shown = {}, ends = {}, buzzed = 0;
  function join(room) {
    code = room.toUpperCase().replace(/[^A-Z0-9]/g, '');
    me = store.get('maze-player') || { pid: rand(20, 'abcdefghijklmnopqrstuvwxyz0123456789'), name: '', face: '' };
    // A face taken for another game in the collection can be reused.
    if (!me.face) { const other = ['block', 'tick', 'bomb', 'cave', 'hues', 'coyote', 'spy', 'fake', 'boom', 'poker'].map(k => store.get(k + '-player')).find(x => x && x.face); if (other) Object.assign(me, { name: other.name, face: other.face }); }
    document.body.classList.add('phone', 'maze');
    loadArt(() => { key = ''; if (v) show(); });
    form();
    document.addEventListener('visibilitychange', () => { if (!document.hidden && v && !(conn && conn.open)) connect(); });
    document.addEventListener('click', phoneClick);
    setInterval(() => v?.phase === 'game' && status_(), 500);
    window.visualViewport?.addEventListener('resize', size);
    window.addEventListener('resize', size);
  }
  function form(problem = '') {
    key = '';
    document.body.classList.remove('mz-playing');
    app().innerHTML = `<main class="join"><h1 class="mz-logo">CODED MAZE<i class="mz-cursor"></i></h1><p class="note">${L('Room', '방')} <b class="nm">${esc(code)}</b></p>${problem ? `<div class="warn">${esc(problem)}</div>` : ''}
      <p class="note">${L('Put your face in the circle. Drag to move, pinch to resize.', '원 안에 얼굴을 맞추세요. 끌어서 옮기고 두 손가락으로 크기를 바꿔요.')}</p><canvas id="cam" width="240" height="240"></canvas>
      <input id="zoom" type="range" min="1" max="4" step="0.05" value="1" aria-label="Zoom">
      <label class="btn ghost">📸 ${L('Take photo', '사진 찍기')}<input id="file" type="file" accept="image/*" capture="user" hidden></label>
      <form id="f"><input id="name" maxlength="14" placeholder="${say('Your name', '이름')}" required value="${esc(me.name)}"><button class="btn big">${L('Join game', '게임 참가')}</button></form></main>`;
    const $ = id => document.getElementById(id), pic = Face.picker($('cam'), $('zoom'), $('file'), me.face);
    $('f').onsubmit = e => {
      e.preventDefault();
      if (!pic.ready()) return alert(say('Take a photo first!', '먼저 사진을 찍으세요!'));
      me.name = $('name').value.trim(); me.face = pic.save(); store.set('maze-player', me);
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
      conn.on('open', () => { clearTimeout(retry); key = ''; conn.send({ type: 'hello', pid: me.pid, name: me.name, face: me.face }); });
      conn.on('data', m => {
        if (m.type === 'refused') { refused = true; v = null; p.destroy(); return form(m.why); }
        if (m.type === 'roster') { people = m.roster; drivers = m.drivers; key = ''; return; }
        if (m.type === 'res') return answer(m);
        if (m.type === 'feed') { log.push({ feed: m.who, text: m.text }, ...m.lines.map(l => ({ ...l, dim: true }))); return screenLog(); }
        v = m.view; show();
      });
      conn.on('close', again);
    });
    p.on('error', again);
  }
  const send = m => conn && conn.open && conn.send({ ...m, n: v.n });
  const who = id => people.find(p => p.pid === id) || { pid: id, name: '?', body: 0, face: '', team: 0 };

  function answer(m) {
    log.push({ cmd: m.text });
    for (const line of m.lines) {
      const entry = { ...line };
      log.push(entry);
      // Memory locks: the colours disappear after a few seconds.
      if (line.flash) setTimeout(() => { Object.assign(entry, { en: '▒ ▒ ▒ ▒ ▒', ko: '▒ ▒ ▒ ▒ ▒', flash: 0 }); screenLog(); }, line.flash);
    }
    if (m.lines.some(l => l.tone === 'bad')) navigator.vibrate?.([80, 40, 80]); else navigator.vibrate?.(25);
    screenLog();
  }
  const prompt_ = () => `${v.driver && !v.solo ? 'DRIVE' : v.solo ? 'SOLO' : 'CODE'}:\\${E.TEAMS[v.team].id.toUpperCase()}>`;
  function screenLog() {
    const box = document.getElementById('mz-log');
    if (!box) return;
    log = log.slice(-60);
    box.innerHTML = log.map(l => l.cmd !== undefined ? `<p class="you">&gt; ${esc(l.cmd)}</p>`
      : l.feed !== undefined ? `<p class="dim">${esc(l.feed)}&gt; ${esc(l.text)}</p>`
        : `<p class="${esc(l.tone || '')} ${l.dim ? 'dim' : ''}">${L(esc(l.en), esc(l.ko))}</p>`).join('');
    box.scrollTop = box.scrollHeight;
  }

  /* The little bar above the terminal: facing, effects and backpack. */
  function status_() {
    const box = document.getElementById('mz-stat');
    if (!box || v?.phase !== 'game') return;
    const left = k => Math.max(0, Math.ceil(((ends[k] || 0) - Date.now()) / 1000));
    const fx = [];
    if (left('frozen') && (v.driver || v.solo)) fx.push(`<em class="bad">⏳ ${L('WAIT', '대기')} ${left('frozen')}s</em>`);
    if (left('jam')) fx.push(`<em class="bad">⌨️ ${L('JAMMED', '먹통')} ${left('jam')}s</em>`);
    if (v.web) fx.push(`<em>🕸️ ×${v.web}</em>`);
    if (v.chicken) fx.push(`<em class="bad">🐔 ${L('type cluck', '“꼬끼오” 입력')} ×${v.chicken}</em>`);
    if (v.disco) fx.push(`<em>🪩 ×${v.disco}</em>`);
    if (left('mirror')) fx.push(`<em class="bad">🪞 ${left('mirror')}s</em>`);
    if (left('ghost')) fx.push(`<em>👻 ${left('ghost')}s</em>`);
    const d = who(drivers[v.team]);
    const html = `<div class="mz-facing"><b style="transform:rotate(${v.facing * 90}deg)">▲</b><span>${L(['FACING UP', 'FACING RIGHT', 'FACING DOWN', 'FACING LEFT'][v.facing], ['위를 봐요', '오른쪽을 봐요', '아래를 봐요', '왼쪽을 봐요'][v.facing])}<small class="nm">@ ${v.at || '??'}</small></span></div>
      <div class="mz-bag">${[0, 1, 2, 3, 4].map(i => slot(v.bag[i]).replace('<i', `<i data-n="${i + 1}"`)).join('')}</div>
      <div class="mz-fx">${fx.join('')}${v.traps.map(t => `<em class="mine">${E.TRAPS[t.k].icon} <span class="nm">${t.at}</span></em>`).join('')}</div>
      ${v.driverOff && !v.driver ? `<button class="mz-btn" data-drive>🎮 ${L('Driver lost: take the wheel', '운전자 연결 끊김: 내가 운전')}</button>` : ''}
      ${!v.driver && !v.solo ? `<p class="mz-who">🎮 <b class="nm">${esc(d.name)}</b> ${L('is driving', '님이 운전 중')}</p>` : ''}`;
    if (shown.stat !== html) { shown.stat = html; box.innerHTML = html; }
  }
  function chips() {
    const box = document.getElementById('mz-chips'), input = document.getElementById('mz-in');
    if (!box) return;
    const mine = v.driver || v.solo ? ['forward.', 'back.', 'left', 'right', 'grab', 'drop', 'unlock.door', ...(v.chicken ? ['cluck'] : [])] : [];
    const coder = !v.driver || v.solo ? ['open.door', 'scan.door', 'shut.door', 'turn.light', 'defuse.', ...new Set(v.bag.filter(i => i.t === 'trap').map(i => i.k + '.')), ...(v.opts.sneaky ? ['scan.traps'] : [])] : [];
    let list = [...mine, ...coder].map(c => [c, c]);
    // Typing a colour answer? Offer the colours.
    if (/^(switch|스위치)/i.test(input.value)) list = Object.entries(E.COLOURS).map(([k, c]) => [k, c.box]);
    const html = list.map(([ins, label]) => `<button class="nm" data-chip="${ins}">${label}</button>`).join('');
    if (shown.chips !== html) { shown.chips = html; box.innerHTML = html; }
  }
  function typed() {
    const input = document.getElementById('mz-in');
    document.getElementById('mz-echo').textContent = input.value;
    chips();
  }
  function size() {
    const term = document.querySelector('.mz-phone');
    if (term) term.style.height = (window.visualViewport?.height || innerHeight) + 'px';
  }

  function terminal() {
    shown = {};
    document.body.classList.add('mz-playing');
    app().innerHTML = `<main class="mz-phone" style="--team:${E.TEAMS[v.team].hex}">
      <div class="mz-top"><b>${tname(v.team)}</b><span id="mz-role"></span><button class="mz-btn" data-sheet>📖 ${L('CHEAT SHEET', '치트시트')}</button></div>
      <div id="mz-stat"></div>
      <div class="mz-term"><div id="mz-log" class="nm"></div>
        <form id="mz-form" autocomplete="off"><label class="mz-line"><span class="mz-prompt nm" id="mz-prompt"></span><span class="nm" id="mz-echo"></span><i class="mz-cursor"></i>
          <input id="mz-in" maxlength="60" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="send" aria-label="Command"></label></form></div>
      <div id="mz-chips"></div>
      <div id="mz-nums">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(n => `<button type="button" class="nm" data-num="${n}">${n}</button>`).join('')}<button type="button" class="nm" data-num="del" aria-label="${say('Delete', '지우기')}">⌫</button></div>
      <button class="mz-btn big" id="mz-run">⏎ ${L('RUN', '실행')}</button></main>`;
    const input = document.getElementById('mz-in'), form_ = document.getElementById('mz-form'), run = document.getElementById('mz-run');
    input.oninput = typed;
    // The cursor always sits at the end.
    input.onclick = () => input.setSelectionRange(input.value.length, input.value.length);
    input.onkeydown = e => {
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
      e.preventDefault();
      back = Math.max(0, Math.min(history.length, back + (e.key === 'ArrowUp' ? 1 : -1)));
      input.value = back ? history[history.length - back] : ''; typed();
    };
    form_.onsubmit = e => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      history.push(text); back = 0;
      send({ type: 'cmd', text });
      input.value = ''; typed();
    };
    // Tapping the buttons must not close the keyboard.
    for (const el of [run, document.getElementById('mz-chips'), document.getElementById('mz-nums')]) el.addEventListener('pointerdown', e => e.preventDefault());
    run.onclick = () => form_.requestSubmit();
    screenLog(); size();
  }

  function lobbyPhone() {
    const p = who(v.me);
    return `<div class="sp-person mz-mine">${look(p)}<b class="nm">${esc(p.name)}</b></div><p class="mz-name">${L('You are', '당신은')} ${costume(p)}!</p>${Face.button}
      <div class="mz-seg">${[0, 1].map(t => `<button data-team="${t}" class="${v.team === t ? 'on' : ''}" style="--team:${E.TEAMS[t].hex}">${tname(t)}<small>${people.filter(x => x.team === t).length}</small></button>`).join('')}</div>
      <button class="btn ${v.driver ? '' : 'ghost'}" data-drive>${v.driver ? '🎮 ' + L('You’re the driver!', '당신이 운전자!') : '🎮 ' + L('I’ll drive', '내가 운전할래')}</button>
      <p class="note">${v.driver ? L('You move the traveller.', '말을 움직여요.') : L('You’re a coder: doors, lights and traps.', '코더: 문, 전등, 함정 담당.')}</p>
      <button class="btn ghost" data-sheet>📖 ${L('Cheat sheet', '치트시트')}</button><h2>${L('You’re in!', '참가 완료!')}</h2><p class="note">${L('Watch the TV and wait for the race to start.', 'TV를 보며 경주 시작을 기다리세요.')}</p>`;
  }
  function show() {
    if (v.phase === 'lobby') {
      document.body.classList.remove('mz-playing');
      const html = lobbyPhone();
      if (html === key) return;
      key = html;
      app().innerHTML = `<header><span class="brand">CODED MAZE_</span><span class="nm">${esc(who(v.me).name)}</span></header><main class="join">${html}</main>`;
      const fix = app().querySelector('[data-face]');
      if (fix) fix.onclick = () => Face.editor(app().querySelector('.sp-person > span'), me.face, face => {
        me.face = face; store.set('maze-player', me);
        conn?.open && conn.send({ type: 'hello', pid: me.pid, name: me.name, face });
      });
      return;
    }
    Face.close();
    if (v.n !== serial) {
      serial = v.n; history = []; back = 0; ends = {}; key = '';
      document.getElementById('mz-log')?.closest('main').remove();
      log = [{ tone: 'good', en: 'CODED MAZE v1.0 ... READY.', ko: '코딩 미로 v1.0 ... 준비 완료.' },
        v.solo ? { en: 'You are a team of one: you can type every code.', ko: '혼자 팀: 모든 코드를 쓸 수 있어요.' }
          : v.driver ? { en: 'You are the DRIVER. Watch the TV. Try forward.2', ko: '당신은 운전자. TV를 보세요. forward.2 를 해 보세요.' }
            : { en: 'You are a CODER. Watch the TV for doors and lights. Try scan.door1', ko: '당신은 코더. TV에서 문과 전등을 확인하세요. scan.door1 을 해 보세요.' }];
    }
    if (!document.getElementById('mz-log')) terminal();
    // Keep the countdowns ticking between messages from the TV.
    for (const k of ['frozen', 'jam', 'mirror', 'ghost']) {
      const end = Date.now() + v[k] * 1000;
      if (!v[k]) ends[k] = 0; else if (!ends[k] || Math.abs(ends[k] - end) > 1200) ends[k] = end;
    }
    document.getElementById('mz-role').innerHTML = v.solo ? '🎮💻' : v.driver ? `🎮 ${L('DRIVER', '운전자')}` : `💻 ${L('CODER', '코더')}`;
    document.getElementById('mz-prompt').textContent = prompt_();
    status_(); chips();
    if (v.winner !== null && key !== 'over' + v.n) {
      key = 'over' + v.n;
      const won = v.winner === v.team;
      log.push({ tone: 'puz big', en: won ? '🏆 YOU WIN!' : 'GAME OVER', ko: won ? '🏆 우리 팀 승리!' : '게임 오버' },
        { en: `Time: ${v.secs}s`, ko: `시간: ${v.secs}초` });
      const form_ = document.getElementById('mz-chips');
      form_.insertAdjacentHTML('beforebegin', `<button class="mz-btn big" data-again>▶ ${L('REMATCH', '재대결')}</button>`);
      form_.style.display = document.getElementById('mz-nums').style.display = document.getElementById('mz-run').style.display = 'none';
      screenLog();
      document.getElementById('mz-in').blur();
      if (won) { confetti(); navigator.vibrate?.([100, 60, 100, 60, 300]); }
    }
    // A trap just hit my traveller: give the phone a buzz.
    const hit = v.web + v.chicken + v.disco + (v.mirror ? 1 : 0) + (v.ghost ? 1 : 0) + (v.ink ? 1 : 0);
    if (hit > buzzed) navigator.vibrate?.(250);
    buzzed = hit;
  }
  function phoneClick(e) {
    if (!v || e.target.closest('#mz-sheet')) return;
    const el = e.target.closest('[data-sheet],[data-team],[data-drive],[data-chip],[data-num],[data-again],.mz-bag [data-n]');
    if (!el) return;
    const d = el.dataset, input = document.getElementById('mz-in');
    if ('sheet' in d) return overlay(sheetHtml(v.opts));
    if ('team' in d) return send({ type: 'team', t: +d.team });
    if ('drive' in d) return send({ type: 'drive' });
    if ('again' in d) { el.remove(); return send({ type: 'again' }); }
    if (!input) return;
    if ('chip' in d) {
      const now = input.value.trim();
      input.value = /^(switch|스위치)/i.test(now) && E.COLOURS[d.chip] ? now + (/[.,]$/.test(now) ? '' : /^(switch|스위치)$/i.test(now) ? '.' : ',') + d.chip : d.chip;
    }
    else if ('num' in d) input.value = d.num === 'del' ? input.value.slice(0, -1) : (input.value + d.num).slice(0, input.maxLength);
    else if ('n' in d && v.bag[d.n - 1]) input.value = 'toss.' + d.n;
    else return;
    typed();
    // Only squares (defuse.g5, web.f7) need letters next, so only they bring up the keyboard.
    if (d.chip?.endsWith('.') && !/^(forward|back)\.$/.test(d.chip)) input.focus();
  }
  function landing(el) { const s = el(); if (s) s.innerHTML = cover; }
  return { host, join, landing, hasSaved: () => !!store.get(KEY) };
})();
