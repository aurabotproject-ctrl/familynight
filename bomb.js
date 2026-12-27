/* Bomb Squad: one player defuses on their phone, their team explains how from the manual.
   Unofficial family version inspired by Keep Talking and Nobody Explodes (Steel Crate Games). Rules in bomb-engine.js. */
window.Bomb = (function () {
  const { app, esc, store, rand, confetti, flash, ambience, burst } = UI;
  const E = BombEngine;
  const pid_ = c => 'family-bomb-v1-' + c, KEY = 'bomb-host', MIN = 2, TEAMS_FROM = 4, LIVES = 3, MAX = 16;
  const L = (en, ko) => `<span class="ht-en">${en}</span><span class="ht-ko">${ko}</span>`;
  const T = a => L(a[0], a[1]);
  const isKo = () => document.documentElement.lang === 'ko';
  const say = (en, ko) => isKo() ? ko : en;
  const ask = (en, ko) => confirm(say(en, ko));
  const random = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;

  const TEAMS = [{ en: 'Team Sparks', ko: '번개 팀', icon: '⚡', cls: 'sparks-t' }, { en: 'Team Noodles', ko: '국수 팀', icon: '🍜', cls: 'noodle-t' }];
  const team = i => `<span class="bs-team ${TEAMS[i].cls}">${TEAMS[i].icon} ${L(TEAMS[i].en, TEAMS[i].ko)}</span>`;
  const squad = () => `<span class="bs-team squad-t">🤝 ${L('Bomb Squad', '해체반')}</span>`;
  const hearts = n => `<span class="bs-lives">${'❤️'.repeat(n)}${'🖤'.repeat(Math.max(0, LIVES - n))}</span>`;
  const LOOKS = ['🦄', '🐸', '🤖', '🦖', '🐙', '🧁', '👽', '🦩'];
  const NAMES = {
    wires: ['Wires', '전선', '✂️'], button: ['The Big Button', '큰 버튼', '🔴'], keypad: ['Funny Symbols', '이상한 기호', '🔣'],
    simon: ['Simon Says', '색깔 따라 하기', '🚦'], memory: ['Memory', '기억력', '🧠'], venn: ['Stripy Wires', '줄무늬 전선', '🍭'], maze: ['Invisible Maze', '투명 미로', '🌀']
  };
  const title = type => `${NAMES[type][2]} ${L(NAMES[type][0], NAMES[type][1])}`;
  const COLOR = { red: ['Red', '빨강'], white: ['White', '하양'], blue: ['Blue', '파랑'], black: ['Black', '검정'], yellow: ['Yellow', '노랑'], green: ['Green', '초록'] };
  const LABEL = { Abort: ['Abort', '중지'], Detonate: ['Detonate', '폭발'], Hold: ['Hold', '유지'], Press: ['Press', '누름'] };
  /* The bombs have names, because of course they do. */
  const BOMBS = [
    ['Grandma’s Extra-Spicy Kimchi Jar', '할머니의 왕매운 김치통'], ['The Disco Dynamite', '디스코 다이너마이트'], ['Sir Ticks-a-Lot', '째깍째깍 경'],
    ['The Stinky Sock Bomb', '고린내 양말 폭탄'], ['Dad’s Karaoke Machine', '아빠의 노래방 기계'], ['The Mega Fart Cushion', '초대형 방귀 방석'],
    ['Professor Kaboom’s Rice Cooker', '펑 박사의 밥솥'], ['The Glitter Volcano', '반짝이 화산']
  ];

  /* ---------- pictures and sound ---------- */
  const art = {};   // scene sheets, two pictures each: top and bottom
  let assets = false;
  function loadArt(redraw) {
    Sprites.onLoad(redraw);
    if (assets) return;
    assets = true;
    // Two sheets of 8 characters, so all 16 players can look different.
    Sprites.add('bomb', 'images/bomb/lobby'); Sprites.add('bomb2', 'images/bomb/roles');
    ['rooms', 'moments', 'endings'].forEach(k => Sprites.first('images/bomb/' + k).then(f => { if (f) { art[k] = f.url; redraw(); } }));
  }
  const look = p => Sprites.figure(p.body % 16 < 8 ? 'bomb' : 'bomb2', p.body % 8, p.face, LOOKS[p.body % 8], p.body * 47);
  const person = (p, attrs = '', extra = '') => `<button class="sp-person" ${attrs || 'disabled'}>${look(p)}<b class="nm">${esc(p.name)}</b>${extra}</button>`;

  // Until a picture loads, the mascot stands in.
  const scene = (sheet, half, mood = 'calm') => art[sheet] ? `<i class="bs-scene" style="background-image:url(${art[sheet]});background-position:0 ${half * 100}%"></i>` : mascot(mood);
  const ending = defused => scene('endings', defused ? 1 : 0, defused ? 'safe' : 'boom');
  // Sparks meet in the disco submarine, Noodles in the pancake bunker.
  const den = t => scene('rooms', t === 0 ? 1 : 0);
  /* Sir Ticks-a-Lot, the mascot. */
  function mascot(mood = 'calm') {
    const eyes = mood === 'boom' ? '<path class="bs-line" d="M38 62l16 16M54 62l-16 16M66 62l16 16M82 62l-16 16"/>'
      : `<circle cx="46" cy="70" r="13" fill="#fff"/><circle cx="76" cy="68" r="16" fill="#fff"/><circle cx="${mood === 'sweat' ? 50 : 48}" cy="73" r="5" fill="#111"/><circle cx="${mood === 'sweat' ? 72 : 77}" cy="${mood === 'sweat' ? 63 : 70}" r="6" fill="#111"/>`;
    const mouth = { calm: 'M48 94q14 12 28 0', sweat: 'M46 98q6-8 12 0t12 0t12 0', safe: 'M42 90q20 30 40 0z', boom: 'M52 98q10-10 20 0' }[mood];
    return `<svg class="bs-mascot ${mood}" viewBox="0 0 130 140" aria-hidden="true">
      <path d="M78 30q6-26 28-18" fill="none" stroke="#c9a36b" stroke-width="6" stroke-linecap="round"/>
      <g class="bs-spark"><path d="M108 0l4 9 10-3-5 9 9 6-11 2 1 10-8-7-7 7 1-10-10-2 9-6-5-9 9 3z" fill="#ffcf3f" stroke="#ff7a1a" stroke-width="2"/></g>
      <rect x="62" y="26" width="30" height="18" rx="5" transform="rotate(18 77 35)" fill="#6a5a8c" stroke="#0c0520" stroke-width="4"/>
      <circle cx="62" cy="80" r="48" fill="${mood === 'boom' ? '#4a3a3a' : '#2b2450'}" stroke="#0c0520" stroke-width="5"/>
      <path d="M26 62q8-18 28-22" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="7" stroke-linecap="round"/>
      ${eyes}<path d="${mouth}" class="bs-line" fill="${mood === 'safe' ? '#ff6f91' : 'none'}"/>
      ${mood === 'sweat' ? '<path d="M112 56q10 16 0 20t0-20z" fill="#41c7ff"/>' : ''}
      <ellipse cx="42" cy="130" rx="18" ry="8" fill="#ff3d6e" stroke="#0c0520" stroke-width="4"/><ellipse cx="84" cy="130" rx="18" ry="8" fill="#ff3d6e" stroke="#0c0520" stroke-width="4"/></svg>`;
  }

  let ac;
  function tone(freq, dur, type = 'square', when = 0, vol = .15, to) {
    if (!ac || g?.opts.quiet) return;
    const o = ac.createOscillator(), a = ac.createGain(), t = ac.currentTime + when;
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(a).connect(ac.destination); o.start(t); o.stop(t + dur);
  }
  const SOUND = {
    tick: low => tone(low ? 1400 : 900, .05, 'square', 0, low ? .12 : .04),
    strike: () => { tone(160, .5, 'sawtooth', 0, .3, 90); tone(170, .5, 'square', 0, .2, 95); },
    solved: () => { tone(660, .12); tone(990, .2, 'square', .1); },
    safe: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .4, 'triangle', i * .14, .25)),
    boom: () => { for (let i = 0; i < 14; i++) tone(40 + Math.random() * 120, .5 + Math.random(), 'sawtooth', i * .05, .22); }
  };
  function unlockSound() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch { } }

  /* ---------- the manual (experts' phones, and practice) ---------- */
  const li = list => `<ol class="bs-rules">${list.map(r => `<li>${T(r)}</li>`).join('')}</ol>`;
  const chip = c => `<span class="bs-chip ${c}">${T(COLOR[c])}</span>`;
  const tip = (en, ko) => `<p class="bs-tip">💬 ${L(en, ko)}</p>`;
  function mazeSvg(i, extra = '') {
    const { rings, open } = E.MAZES[i], N = E.N;
    let walls = '';
    for (let k = 0; k < N * N; k++) {
      const x = k % N * 10, y = Math.floor(k / N) * 10;
      if (k % N < N - 1 && !(open[k] & 2)) walls += `M${x + 10} ${y}v10`;
      if (k < N * (N - 1) && !(open[k] & 4)) walls += `M${x} ${y + 10}h10`;
    }
    return `<svg class="bs-maze" viewBox="-1 -1 62 62"><rect width="60" height="60" class="bs-floor"/>${dots()}${rings.map(([x, y]) => `<circle cx="${x * 10 + 5}" cy="${y * 10 + 5}" r="3.6" class="bs-ring"/>`).join('')}${walls ? `<path d="${walls}" class="bs-wall"/>` : ''}${extra}</svg>`;
  }
  const dots = () => [...Array(36).keys()].map(k => `<circle cx="${k % 6 * 10 + 5}" cy="${Math.floor(k / 6) * 10 + 5}" r=".9" class="bs-dot"/>`).join('');

  const PAGES = {
    wires: () => {
      const set = [
        [3, [['No red wires: cut the 2nd.', '빨강 선이 없으면: 2번째를 자르기.'], ['Else, last wire is white: cut the last.', '아니면, 마지막이 하양: 마지막 자르기.'], ['Else, 2 or more blue: cut the last blue.', '아니면, 파랑이 2개 이상: 마지막 파랑 자르기.'], ['Else: cut the last wire.', '그 밖에는: 마지막 자르기.']]],
        [4, [['2+ red AND serial ends in an odd number: cut the last red.', '빨강 2개 이상이고 일련번호 끝이 홀수: 마지막 빨강.'], ['Else, last is yellow and no red: cut the 1st.', '아니면, 마지막이 노랑이고 빨강 없음: 1번째.'], ['Else, exactly 1 blue: cut the 1st.', '아니면, 파랑이 딱 1개: 1번째.'], ['Else, 2+ yellow: cut the last.', '아니면, 노랑 2개 이상: 마지막.'], ['Else: cut the 2nd.', '그 밖에는: 2번째.']]],
        [5, [['Last is black AND serial ends odd: cut the 4th.', '마지막이 검정이고 일련번호 끝이 홀수: 4번째.'], ['Else, exactly 1 red and 2+ yellow: cut the 1st.', '아니면, 빨강 딱 1개, 노랑 2개 이상: 1번째.'], ['Else, no black: cut the 2nd.', '아니면, 검정 없음: 2번째.'], ['Else: cut the 1st.', '그 밖에는: 1번째.']]],
        [6, [['No yellow AND serial ends odd: cut the 3rd.', '노랑이 없고 일련번호 끝이 홀수: 3번째.'], ['Else, exactly 1 yellow and 2+ white: cut the 4th.', '아니면, 노랑 딱 1개, 하양 2개 이상: 4번째.'], ['Else, no red: cut the last.', '아니면, 빨강 없음: 마지막.'], ['Else: cut the 4th.', '그 밖에는: 4번째.']]]
      ];
      return `${tip('Ask: how many wires, which colours from the top, and the serial number.', '물어보세요: 선이 몇 개, 위에서부터 색, 일련번호.')}${set.map(([n, rules]) => `<h3>${L(`${n} wires`, `선 ${n}개`)}</h3>${li(rules)}`).join('')}`;
    },
    button: () => `${tip('Ask: button colour, word, batteries and lights.', '물어보세요: 버튼 색, 글자, 건전지, 표시등.')}<p>${L('Use the FIRST rule that fits.', '위에서부터, 처음 맞는 규칙 하나만!')}</p>${li([
      ['Blue and says Abort → HOLD.', '파랑 + “중지” → 길게 누르기.'],
      ['2+ batteries and says Detonate → TAP.', '건전지 2개 이상 + “폭발” → 톡 누르기.'],
      ['White and a lit CAR light → HOLD.', '하양 + CAR 표시등 켜짐 → 길게 누르기.'],
      ['3+ batteries and a lit FRK light → TAP.', '건전지 3개 이상 + FRK 켜짐 → 톡 누르기.'],
      ['Yellow → HOLD.', '노랑 → 길게 누르기.'],
      ['Red and says Hold → TAP.', '빨강 + “유지” → 톡 누르기.'],
      ['Anything else → HOLD.', '그 밖에는 → 길게 누르기.']])}
      <h3>${L('Holding? A colour strip lights up', '길게 누르면 색 띠가 켜져요')}</h3><p>${L('Let go when the timer shows this number anywhere:', '타이머 어디든 이 숫자가 보일 때 손 떼기:')}</p>
      <table class="bs-table"><tr><th>${chip('blue')}</th><td>4</td></tr><tr><th>${chip('yellow')}</th><td>5</td></tr><tr><th>${chip('white')}</th><td>1</td></tr><tr><th>${L('Other', '다른 색')}</th><td>1</td></tr></table>`,
    keypad: () => `${tip('Ask for all 4 symbols. Make up silly names!', '기호 4개를 모두 물어보세요. 웃긴 이름을 지어도 좋아요!')}<p>${L('Find the ONE column with all 4. Press them from top to bottom.', '4개가 모두 있는 세로줄을 찾아, 위에서 아래 순서로 누르기.')}</p>
      <div class="bs-columns">${E.COLUMNS.map(col => `<div>${col.map(s => `<b class="bs-sym">${s}</b>`).join('')}</div>`).join('')}</div>`,
    simon: () => {
      const table = (rows, en, ko) => `<h3>${L(en, ko)}</h3><table class="bs-table small"><tr><th>${L('Flash →', '깜빡 →')}</th>${E.SIMON_COLORS.map(c => `<th>${chip(c)}</th>`).join('')}</tr>${rows.map((row, i) => `<tr><th>${L(`${i} strikes`, `실수 ${i}번`)}</th>${row.map(c => `<td>${chip(c)}</td>`).join('')}</tr>`).join('')}</table>`;
      return `${tip('Ask: the serial number, strikes, and every flash in order.', '물어보세요: 일련번호, 실수 횟수, 깜빡이는 색 순서.')}<p>${L('Translate each flash with the table and press that colour. The list gets longer each time.', '깜빡인 색을 표에서 바꿔서 그 색을 누르게 하세요. 순서는 점점 길어져요.')}</p>
        ${table(E.SIMON.vowel, 'Serial HAS a vowel (A E I O U)', '일련번호에 모음(A E I O U) 있음')}${table(E.SIMON.none, 'NO vowel', '모음 없음')}`;
    },
    memory: () => {
      const P = n => [`Press position ${n}.`, `${n}번째 자리 누르기.`];
      const lab = n => [`Press the button labelled ${n}.`, `숫자 ${n} 버튼 누르기.`];
      const pos = s => [`Same POSITION as stage ${s}.`, `${s}단계와 같은 자리.`];
      const num = s => [`Same NUMBER as stage ${s}.`, `${s}단계와 같은 숫자.`];
      const stages = [[P(2), P(2), P(3), P(4)], [lab(4), pos(1), P(1), pos(1)], [num(2), num(1), P(3), lab(4)], [pos(1), P(1), pos(2), pos(2)], [num(1), num(2), num(4), num(3)]];
      return `${tip('Write down or remember the position AND number for every stage!', '단계마다 누른 자리와 숫자를 꼭 기억하세요!')}<p>${L('Positions count from the left. A mistake goes back to stage 1.', '자리는 왼쪽부터 세요. 틀리면 1단계부터 다시.')}</p>
        ${stages.map((rows, i) => `<h3>${L(`Stage ${i + 1}`, `${i + 1}단계`)}</h3><table class="bs-table rows">${rows.map((r, d) => `<tr><th>${L('Big', '큰 수')} ${d + 1}</th><td>${T(r)}</td></tr>`).join('')}</table>`).join('')}`;
    },
    venn: () => {
      const yes = v => v ? '●' : '·';
      const WHAT = { C: ['✂️ CUT', '✂️ 자르기'], D: ['🚫 Leave it', '🚫 놔두기'], S: ['Cut if serial ends EVEN', '일련번호 끝이 짝수면 자르기'], P: ['Cut if there is a Parallel port', 'Parallel 포트가 있으면 자르기'], B: ['Cut if 2+ batteries', '건전지 2개 이상이면 자르기'] };
      return `${tip('Check one wire at a time: red? blue? star? light on?', '한 선씩 확인: 빨강? 파랑? 별? 불 켜짐?')}<table class="bs-table small venn"><tr><th>${chip('red')}</th><th>${chip('blue')}</th><th>★</th><th>💡</th><th></th></tr>
        ${E.VENN.map((k, i) => `<tr class="k${k}"><td>${yes(i & 8)}</td><td>${yes(i & 4)}</td><td>${yes(i & 2)}</td><td>${yes(i & 1)}</td><td class="t">${T(WHAT[k])}</td></tr>`).join('')}</table>`;
    },
    maze: () => `${tip('Ask where the two circles are. Then: where is the dot, and the triangle?', '동그라미 두 개의 위치를 물어보세요. 그다음 점과 세모의 위치!')}<p>${L('Find the matching maze. Guide the dot to the triangle. The defuser cannot see the walls!', '같은 동그라미의 미로를 찾으세요. 점을 세모까지 안내! 해체 담당은 벽이 안 보여요.')}</p><div class="bs-mazes">${E.MAZES.map((_, i) => mazeSvg(i)).join('')}</div>`
  };
  const page = type => `<article class="bs-page"><h2>${title(type)}</h2>${PAGES[type]()}</article>`;

  /* ---------- Host (TV) ---------- */
  let g, peer, status = 'Connecting…', last = '', lastSecond = 0;
  let held = null;   // the Defuser's finger on the big button, for the TV
  const conns = new Map();
  const by = id => g.players.find(p => p.pid === id);
  const online = () => g.players.filter(p => conns.has(p.pid));
  const members = t => g.players.filter(p => p.team === t);
  // Fewer than 4 players make one squad; the teams only matter from 4 up.
  const crew = t => g.coop ? g.players : members(t);
  const smallLobby = () => online().length < TEAMS_FROM;
  const canStart = () => online().length >= MIN && (smallLobby() || [0, 1].every(t => online().filter(p => p.team === t).length >= 2));
  const playing = () => g.phase !== 'lobby';
  const experts = () => {
    const all = crew(g.side).filter(p => p.pid !== g.defuser), here = all.filter(p => conns.has(p.pid));
    return here.length ? here : all;
  };
  /* Who holds the page for each puzzle. They go round the team in turn. */
  const speakers = () => { const list = experts(); return g.types.map((_, i) => list.length ? list[(i + g.turn) % list.length].pid : ''); };
  const strikeRate = () => 1 + .25 * g.strikes;
  const timeLeft = () => Math.max(0, g.paused ? g.left : g.left - (Date.now() - g.at) * strikeRate());
  const freeze = () => { g.left = timeLeft(); g.at = Date.now(); };
  const clockText = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

  function host(resume) {
    g = (resume && store.get(KEY)) || { code: rand(5, 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'), players: [], phase: 'lobby', opts: {}, serial: 0, score: [0, 0], saved: [0, 0] };
    g.opts = { level: 'easy', mins: 5, bombs: 2, share: 'turns', off: [], quiet: false, ...g.opts };
    if (g.phase === 'play') { g.paused = true; g.at = Date.now(); }
    document.addEventListener('pointerdown', unlockSound);
    document.addEventListener('click', hostClick);
    loadArt(() => { last = ''; render(); });
    open(); update();
    setInterval(tick, 200);
    setInterval(() => { if (g.phase === 'play' && !g.paused) blink(g.bomb.modules[g.cur], '.bs-tv'); }, 450);
    window.addEventListener('resize', fit);
    window.addEventListener('beforeunload', () => { if (g.phase === 'play') { freeze(); store.set(KEY, g); } peer && peer.destroy(); });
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
  function tick() {
    if (!g || g.phase !== 'play' || g.paused) return;
    const ms = timeLeft(), s = Math.ceil(ms / 1000);
    if (ms <= 0) return finish(false, 'time');
    const el = document.querySelector('[data-clock]');
    if (el) { el.textContent = clockText(ms); el.classList.toggle('low', s <= 30); }
    if (s !== lastSecond) SOUND.tick(s <= 10);
    lastSecond = s;
  }
  const smaller = () => members(0).length <= members(1).length ? 0 : 1;
  function receive(c, m) {
    if (!m) return;
    if (m.type === 'hello') {
      const id = String(m.pid || '').slice(0, 40), name = String(m.name || '').trim().slice(0, 14);
      if (!id || !name) return;
      let p = by(id);
      if (!p) {
        const same = g.players.find(x => x.name.toLowerCase() === name.toLowerCase());
        if (same && conns.has(same.pid)) return c.send({ type: 'refused', why: 'That name is taken.' });
        if (same) { if (g.defuser === same.pid) g.defuser = id; (p = same).pid = id; }
        else if (g.players.length >= MAX) return c.send({ type: 'refused', why: 'The room is full.' });
        else {
          const used = k => g.players.filter(x => x.body === k).length;
          const body = [...Array(16).keys()].sort((a, b) => used(a) - used(b) || a - b)[0];
          g.players.push(p = { pid: id, name, body, team: smaller() });
        }
      }
      p.face = String(m.face || '').slice(0, 80000);
      c.pid = id; c.sentRoster = ''; conns.set(id, c); return update();
    }
    const p = by(c.pid);
    if (!p || conns.get(p.pid) !== c || !playing()) return;
    const defuser = p.pid === g.defuser;
    if (m.type === 'go' && defuser && g.phase === 'ready') return startTurn();
    if (m.type === 'next' && g.phase === 'result') return nextTurn();
    // The bomb number stops a late tap from landing on the next bomb.
    if (!defuser || g.phase !== 'play' || g.paused || m.n !== g.serial) return;
    if (m.type === 'focus' && g.bomb.modules[m.i] && !g.bomb.modules[m.i].solved) { g.cur = m.i; update(); }
    if (m.type === 'hold') { held = m.on ? { long: !!m.long } : null; render(); }
    if (m.type === 'move') { move(m.i, m.move); poke(m.i, m.move); }
  }

  /* ---------- turns ---------- */
  function start() {
    if (!canStart()) return update();
    g.coop = smallLobby();
    if (g.coop) {
      Object.assign(g, { score: [0, 0], saved: [0, 0], turn: 0, next: [0, 0], extra: false, rung: 1, lives: LIVES, cleared: 0, result: null, side: 0 });
      return nextTurn();
    }
    const here = [0, 1].map(t => online().filter(p => p.team === t));
    const each = g.opts.bombs === 'all' ? Math.max(here[0].length, here[1].length) : g.opts.bombs;
    Object.assign(g, { score: [0, 0], saved: [0, 0], turn: 0, total: each * 2, next: [0, 0], first: random(2), extra: false });
    nextTurn();
  }
  function chooseDefuser(t) {
    const here = crew(t).filter(p => conns.has(p.pid)), list = here.length ? here : crew(t);
    return list.length ? list[g.next[t]++ % list.length].pid : '';
  }
  function nextTurn() {
    if (g.coop) {
      if (g.lives <= 0) return over(-1);
      // A cleared level moves you up. After a KABOOM you have another go at the same level.
      if (g.result?.defused) g.rung++;
      const step = E.climb(g.rung, g.opts.mins * 60);
      g.types = E.pickTypes(step.level, E.TYPES.filter(t => !g.opts.off.includes(t)), step.count);
      g.diff = step.level; g.secs = step.secs; g.name = random(BOMBS.length); g.turn++;
      return ready();
    }
    if (g.turn >= g.total) {
      // Equal points: the team with more seconds saved wins. Still equal: one more bomb each.
      if (g.score[0] !== g.score[1]) return over(g.score[0] > g.score[1] ? 0 : 1);
      if (g.saved[0] !== g.saved[1]) return over(g.saved[0] > g.saved[1] ? 0 : 1);
      g.total += 2; g.extra = true;
    }
    // Both teams get the same kinds of puzzle, with different answers.
    if (g.turn % 2 === 0) { g.types = E.pickTypes(g.opts.level, E.TYPES.filter(t => !g.opts.off.includes(t))); g.name = random(BOMBS.length); }
    g.side = (g.first + g.turn) % 2; g.turn++;
    ready();
  }
  function ready() {
    g.defuser = chooseDefuser(g.side);
    g.phase = 'ready'; g.bomb = null; g.result = null; g.paused = false;
    flash(by(g.defuser)?.name || '?', say('is on the bomb!', '님이 해체 담당!'), 'day');
    update();
  }
  function startTurn() {
    g.serial++; held = null; quietUntil = 0;
    Object.assign(g, { phase: 'play', bomb: E.makeBomb(g.types, g.coop ? g.diff : g.opts.level), cur: 0, strikes: 0, paused: false, left: g.coop ? g.secs * 1000 : g.opts.mins * 60000, at: Date.now(), fx: { n: 0, kind: '' } });
    lastSecond = 0; SOUND.solved(); update();
  }
  function move(i, what) {
    if (i !== g.cur || !what) return;
    if (what.c) quietUntil = Date.now() + 3000;   // Simon stops flashing while it's being pressed
    // The phone says what its timer showed when the button was let go. Trust it if it is close to ours.
    if (what.clock) {
      const [min, sec] = String(what.clock).split(':').map(Number);
      if (!(Math.abs((min * 60 + sec) * 1000 - timeLeft()) < 4000)) what = { clock: clockText(timeLeft()) };
    }
    const result = E.play(g.bomb, i, what, g.strikes);
    if (!result) return;
    if (result === 'strike') {
      freeze(); g.strikes++; g.fx = { n: g.fx.n + 1, kind: 'strike' };
      if (g.strikes >= 3) return finish(false, 'strikes');
      SOUND.strike(); flash(say('STRIKE!', '땡!'), '✖'.repeat(g.strikes), 'blood');
    }
    if (g.bomb.modules.every(m => m.solved)) return finish(true);
    if (result === 'solved' || g.bomb.modules[i].solved) {
      g.fx = { n: g.fx.n + 1, kind: result === 'strike' ? 'strike' : 'solved' };
      if (result !== 'strike') SOUND.solved();
      const count = g.bomb.modules.length;
      for (let k = 1; k <= count; k++) { const j = (i + k) % count; if (!g.bomb.modules[j].solved) { g.cur = j; break; } }
    }
    update();
  }
  /* 1 point per puzzle; a defused bomb adds 3, plus 1 for every 30 seconds to spare. */
  function finish(defused, why = '') {
    if (g.phase !== 'play') return;
    const solved = g.bomb.modules.filter(m => m.solved).length, secs = defused ? Math.ceil(timeLeft() / 1000) : 0;
    const points = solved + (defused ? 3 + Math.floor(secs / 30) : 0);
    g.score[g.side] += points; g.saved[g.side] += secs;
    if (g.coop) { if (defused) g.cleared++; else g.lives--; }
    g.result = { defused, why, solved, secs, points };
    g.phase = 'result';
    if (defused) { SOUND.safe(); flash(say('DEFUSED!', '해체 성공!'), '🎉', 'save'); confetti(); }
    else {
      SOUND.boom(); flash(say('KABOOM!', '펑!'), why === 'time' ? say('Out of time', '시간 초과') : say('Three strikes', '실수 세 번'), 'blood');
      burst(['💥', '🔥', '🍜', '✨'], 50); document.body.classList.add('quake'); setTimeout(() => document.body.classList.remove('quake'), 900);
    }
    update();
  }
  function over(winner) {
    if (g.coop) { g.record = g.cleared > (store.get('bomb-best') || 0); if (g.record) store.set('bomb-best', g.cleared); }
    g.phase = 'over'; g.winner = winner; if (!g.coop || g.cleared) { confetti(); burst(['🏆', '💣', '✨'], 40); } update();
  }

  /* ---------- sending to phones ---------- */
  function view(p) {
    const base = { phase: g.phase, me: p.pid, team: p.team };
    if (!playing()) return { ...base, waiting: true, coop: smallLobby() };
    const defuser = p.pid === g.defuser, mine = g.coop || p.team === g.side, live = g.phase === 'play';
    return {
      ...base, coop: !!g.coop, rung: g.rung, lives: g.lives, cleared: g.cleared, record: g.record, n: g.serial, side: g.side, defuser: g.defuser, score: g.score, winner: g.winner, result: g.result, name: g.name,
      paused: g.paused, left: live ? timeLeft() : 0, rate: live ? strikeRate() : 1, strikes: live ? g.strikes : 0, fx: live ? g.fx : null,
      types: g.types, cur: live ? g.cur : 0, solved: g.bomb ? g.bomb.modules.map(m => m.solved) : g.types.map(() => false),
      speakers: mine ? speakers() : [], share: g.opts.share,
      // Only the defuser's phone ever receives the bomb itself.
      bomb: defuser && live && !g.paused ? g.bomb : null
    };
  }
  function update() {
    store.set(KEY, g);
    const roster = g.players.map(({ pid, name, face, body, team }) => ({ pid, name, face, body, team }));
    const stamp = roster.map(p => p.pid + p.name + p.body + p.team + (p.face || '').length + (p.face || '').slice(-24)).join();
    for (const p of g.players) {
      const c = conns.get(p.pid);
      if (!c || !c.open) continue;
      if (c.sentRoster !== stamp) { c.send({ type: 'roster', roster }); c.sentRoster = stamp; }
      c.send({ type: 'view', view: view(p) });
    }
    render();
  }

  /* ---------- TV screens ---------- */
  const name = id => `<b class="nm">${esc(by(id)?.name || '?')}</b>`;
  const column = (t, card) => `<div class="bs-col ${TEAMS[t].cls}"><h3>${team(t)}</h3><div class="sp-people">${members(t).map(card).join('')}</div></div>`;
  const best = () => store.get('bomb-best') || 0;
  const turnLabel = () => g.coop ? `${L('Level', '레벨')} ${g.rung}` : g.extra ? L('Tie-break', '연장전') : `${L('Bomb', '폭탄')} ${g.turn} / ${g.total}`;
  const scoreboard = () => g.coop ? `<div class="bs-scores"><div class="turn">${L('Levels cleared', '통과한 레벨')}<strong>${g.cleared}</strong></div><div>${L('Lives', '목숨')}<strong>${hearts(g.lives)}</strong></div><div>${L('Best ever', '최고 기록')}<strong>${Math.max(best(), g.cleared)}</strong></div></div>` : `<div class="bs-scores">${[0, 1].map(t => `<div class="${g.side === t && g.phase !== 'over' ? 'turn' : ''}">${team(t)}<strong>${g.score[t]}</strong></div>`).join('')}</div>`;
  const RULES = [
    ['💣', 'Two teams take turns. One player is the Defuser and sees the bomb on their phone. Their team are the Experts and see only the manual.', '두 팀이 번갈아 해요. 한 명은 해체 담당으로 휴대폰에서 폭탄을 보고, 팀원은 전문가로 설명서만 봐요.'],
    ['📺', 'The Defuser’s screen is shown live on the TV, so everyone watching can enjoy the panic.', '해체 담당의 화면이 TV에 생중계돼요. 구경하는 사람들도 함께 조마조마!'],
    ['🙈', 'No peeking! Experts sit with their backs to the TV, and the Defuser never looks at the manual.', '훔쳐보기 금지! 전문가는 TV를 등지고 앉고, 해체 담당은 설명서를 보면 안 돼요.'],
    ['🗣️', 'Experts take turns: each puzzle’s page belongs to one person. Talk it out!', '전문가는 돌아가며 설명해요. 퍼즐마다 설명서를 가진 사람이 달라요. 말로 해결!'],
    ['🔋', 'The Defuser should start by reading out the serial number, batteries, lights and ports.', '해체 담당은 먼저 일련번호, 건전지, 표시등, 포트를 말해 주세요.'],
    ['✖', 'A wrong move is a strike and the timer runs faster. Three strikes, or no time: KABOOM.', '틀리면 실수 1번, 타이머가 빨라져요. 실수 3번이나 시간 초과면 펑!'],
    ['⭐', '1 point per puzzle solved. A defused bomb adds 3, plus 1 for every 30 seconds left. Most points wins.', '퍼즐 하나에 1점. 폭탄을 해체하면 3점, 남은 30초마다 1점 추가. 점수가 높은 팀이 승리!'],
    ['🤝', '2 or 3 players: no teams. Climb as many levels as you can together, taking turns as Defuser. The bombs get harder. A KABOOM costs one of your 3 lives.', '2~3명: 팀 없이 함께 최대한 높은 레벨까지! 해체 담당은 돌아가며 해요. 폭탄은 점점 어려워지고, 펑 터지면 목숨 3개 중 1개를 잃어요.'],
    ['🤫', 'The other team watches the TV and does not help or give anything away.', '상대 팀은 TV를 보며 구경만! 도와주거나 힌트 주기 금지.']
  ];
  function guide(html) {
    let box = document.getElementById('bs-guide');
    if (box) return box.remove();
    box = document.createElement('div'); box.id = 'bs-guide'; document.body.appendChild(box);
    box.onclick = e => { if (e.target === box || e.target.closest('[data-close]')) box.remove(); };
    box.innerHTML = `<div class="bs-sheet"><button class="btn ghost" data-close>✕ ${L('Close', '닫기')}</button>${html}</div>`;
  }
  const rulesHtml = () => `<h2>${L('Rules', '규칙')}</h2>${RULES.map(([i, en, ko]) => `<p class="bs-rule"><em>${i}</em><span>${L(en, ko)}</span></p>`).join('')}`;
  const guideButton = () => `<button class="btn ghost small" data-bs-rules>📜 ${L('Rules', '규칙')}</button>`;
  const practiceButton = () => `<button class="btn ghost small" data-bs-manual>📖 ${L('Practise reading the manual', '설명서 미리 읽기')}</button>`;
  document.addEventListener('click', e => {
    if (e.target.closest('[data-bs-rules]')) guide(rulesHtml());
    if (e.target.closest('[data-bs-manual]')) guide(E.TYPES.map(page).join(''));
  });

  function lobby() {
    const url = `${location.origin}${location.pathname}?game=bomb&join=${g.code}`, q = qrcode(0, 'M');
    q.addData(url); q.make();
    const small = smallLobby(), ready = canStart();
    const card = p => person(p, `data-bs="swap" data-v="${esc(p.pid)}"`, `<small data-bs="kick" data-v="${esc(p.pid)}">✕${conns.has(p.pid) ? '' : ' 📵'}</small>`);
    const seg = (key, list) => `<div class="seg bs-seg">${list.map(([v, label]) => `<button data-bs="opt" data-k="${key}" data-v="${v}" class="${g.opts[key] === v ? 'on' : ''}">${label}</button>`).join('')}</div>`;
    return `<div class="lobby"><section class="panel center">${scene('moments', 0)}<h2>${L('Scan to join', 'QR을 찍고 참가하세요')}</h2><div class="qr">${q.createSvgTag({ cellSize: 6, margin: 12, scalable: true })}</div><div class="code">${g.code}</div><a class="url" href="${url}" target="_blank">${url}</a></section>
      <section class="panel"><h2>${L('Players', '참가자')} (${g.players.length})</h2>${small ? `<p class="note">${L('2–3 players: one squad, climbing levels. 4 or more: two teams.', '2~3명: 한 팀으로 레벨 도전. 4명 이상: 두 팀 대결.')}</p><div class="bs-col"><h3>${squad()}</h3><div class="sp-people">${g.players.map(card).join('')}</div></div>`
        : `<p class="note">${L('Tap a player to change team.', '팀을 바꾸려면 사람을 누르세요.')}</p>${column(0, card)}${column(1, card)}`}
        <button class="btn big" data-bs="start" ${ready ? '' : 'disabled'}>${ready ? L('Start the game', '게임 시작') : online().length < MIN ? L(`Need ${MIN - online().length} more`, `${MIN - online().length}명 더 필요해요`) : L('Each team needs 2+', '팀마다 2명 이상')}</button></section>
      <section class="panel">${small ? `<p class="note">${L(`Levels start easy and get harder. ${LIVES} lives. Best so far: ${best()}`, `쉬운 레벨부터 점점 어려워져요. 목숨 ${LIVES}개. 최고 기록: ${best()}`)}</p>` : `<h3>${L('Difficulty', '난이도')}</h3>${seg('level', [['easy', L('Easy · 3', '쉬움 · 3개')], ['normal', L('Normal · 4', '보통 · 4개')], ['hard', L('Hard · 5', '어려움 · 5개')]])}`}
        <h3>${L('Bomb timer', '폭탄 타이머')}</h3>${seg('mins', [[3, L('3 min', '3분')], [5, L('5 min', '5분')], [7, L('7 min', '7분')]])}
        ${small ? '' : `<h3>${L('Bombs per team', '팀마다 폭탄 수')}</h3>${seg('bombs', [[1, '1'], [2, '2'], ['all', L('Everyone defuses', '모두 한 번씩')]])}`}
        <h3>${L('The manual', '설명서')}</h3>${seg('share', [['turns', L('Take turns', '돌아가며')], ['all', L('Everyone sees', '모두 보기')]])}
        <h3>${L('Puzzles', '퍼즐 종류')}</h3><div class="bs-packs">${E.TYPES.map(t => `<button data-bs="kind" data-v="${t}" class="${g.opts.off.includes(t) ? '' : 'on'}">${title(t)}</button>`).join('')}</div>
        <button class="btn ghost small" data-bs="quiet">${g.opts.quiet ? '🔇 ' + L('Sound off', '소리 끔') : '🔊 ' + L('Sound on', '소리 켬')}</button>${guideButton()}${practiceButton()}</section></div>`;
  }
  const bombName = i => `<p class="bs-name">“${T(BOMBS[i])}”</p>`;
  function screen() {
    if (g.phase === 'lobby') return lobby();
    if (g.phase === 'over' && g.coop) return `<h1 class="headline">${L(`You cleared ${g.cleared} ${g.cleared === 1 ? 'level' : 'levels'}!`, `${g.cleared}개 레벨 통과!`)}</h1>${ending(g.cleared > 0)}<h2>${g.record ? L('🏆 A new record!', '🏆 새 기록!') : L(`Best so far: ${best()}`, `최고 기록: ${best()}`)}</h2><div class="sp-people">${g.players.map(p => person(p)).join('')}</div>
      <button class="btn big" data-bs="start">${L('Play again', '다시 하기')}</button><button class="btn ghost" data-bs="lobby">${L('Back to the lobby', '대기실로')}</button>`;
    if (g.phase === 'over') return `<h1 class="headline">${team(g.winner)} ${L('wins!', '승리!')}</h1>${ending(true)}${scoreboard()}<div class="sp-people">${members(g.winner).map(p => person(p)).join('')}</div>
      <button class="btn big" data-bs="start">${L('Play again', '다시 하기')}</button><button class="btn ghost" data-bs="lobby">${L('Back to the lobby', '대기실로')}</button>`;
    const d = by(g.defuser);
    const top = `${scoreboard()}<p class="bs-turn">${turnLabel()}</p>${bombName(g.name)}`;
    if (g.phase === 'ready') return `${top}<div class="bs-row">${d ? person(d) : ''}${den(g.coop ? g.turn % 2 : g.side)}</div><h2>${name(g.defuser)}: ${L('you’re the Defuser!', '당신이 해체 담당!')}</h2>
      <div class="bs-away big"><b>🙈 ${L('EXPERTS, TURN AROUND!', '전문가는 뒤로 도세요!')}</b><span>${experts().map(p => name(p.pid)).join(' · ')}</span>
        <small>${L('Sit with your back to the TV. The bomb shows up on this screen, so looking is cheating.', 'TV를 등지고 앉으세요. 이 화면에 폭탄이 나오니까 보면 반칙이에요.')}</small></div>
      <p class="note">${L('Once they are facing away, press Start on the Defuser’s phone.', '모두 뒤돌았으면 해체 담당 휴대폰에서 시작을 누르세요.')}</p>
      <div class="bs-row"><button class="btn small" data-bs="go">▶ ${L('Start the bomb', '폭탄 작동')}</button>${guideButton()}</div><button class="link" data-bs="other">${L('Choose a different Defuser', '다른 해체 담당 고르기')}</button>`;
    if (g.phase === 'play') {
      const who = speakers(), ms = timeLeft();
      return `<div class="bs-away strip">🙈 <b>${L('Experts: backs to the TV! No peeking.', '전문가는 TV를 등지세요! 보면 반칙.')}</b></div>
        <div class="bs-live"><div class="bs-side">${scoreboard()}<p class="bs-turn">${turnLabel()}</p>${bombName(g.name)}
        <div class="bs-row">${d ? person(d, '', `<small>✂️ ${L('Defuser', '해체 담당')}${conns.has(d.pid) ? '' : ' 📵'}</small>`) : ''}${mascot(g.strikes || ms <= 60000 ? 'sweat' : 'calm')}</div>
        <div class="bs-clock ${ms <= 30000 ? 'low' : ''}" data-clock>${clockText(ms)}</div><p class="bs-strikes">${[0, 1, 2].map(i => `<i class="${i < g.strikes ? 'on' : ''}">✖</i>`).join('')}</p>
        <div class="bs-mods">${g.bomb.modules.map((m, i) => `<div class="${m.solved ? 'done' : i === g.cur ? 'now' : ''}"><b>${title(m.type)}</b><span>${m.solved ? '✔' : `🗣️ ${g.opts.share === 'turns' ? name(who[i]) : L('All experts', '전문가 모두')}`}</span></div>`).join('')}</div>
        <div class="bs-row"><button class="btn small" data-bs="pause">${g.paused ? '▶ ' + L('Resume', '계속') : '⏸ ' + L('Pause', '일시정지')}</button><button class="btn ghost small" data-bs="end">💥 ${L('Give up', '포기')}</button></div></div>
        ${mirror()}</div>`;
    }
    const r = g.result;
    return `${top}${ending(r.defused)}<h1>${r.defused ? L('Defused!', '해체 성공!') : L('KABOOM!', '펑!')}</h1>
      <p class="note">${r.solved} / ${g.types.length} ${L('puzzles', '퍼즐')}${r.defused ? ` · ${clockText(r.secs * 1000)} ${L('left', '남음')}` : ` · ${r.why === 'time' ? L('out of time', '시간 초과') : r.why === 'strikes' ? L('three strikes', '실수 세 번') : L('gave up', '포기')}`}</p>
      <h2>${g.coop ? (r.defused ? L(`Level ${g.rung} cleared!`, `레벨 ${g.rung} 통과!`) : g.lives ? L(`Lives left: ${g.lives}`, `남은 목숨: ${g.lives}`) : L('No lives left.', '목숨이 없어요.')) : `${team(g.side)} +${r.points}`}</h2><button class="btn big" data-bs="next">${g.coop ? (!g.lives ? L('Final result', '최종 결과') : r.defused ? L('Next level', '다음 레벨') : L('Try again', '다시 도전')) : g.turn >= g.total && (g.score[0] !== g.score[1] || g.saved[0] !== g.saved[1]) ? L('Final scores', '최종 점수') : L('Next bomb', '다음 폭탄')} ▶</button>`;
  }
  /* The Defuser's screen, copied live onto the TV for the audience. Nothing here can be tapped. */
  function mirror() {
    if (g.paused) return `<div class="bs-tv paused"><h1>⏸ ${L('Paused', '일시정지')}</h1></div>`;
    const b = g.bomb, m = b.modules[g.cur];
    return `<div class="bs-tv"><p class="bs-onair">🔴 ${L('LIVE from', '생중계:')} ${name(g.defuser)}</p><div class="bs-bombside">${casingHtml(b.case)}
      <div class="bs-tabs">${b.modules.map((x, i) => `<button class="${i === g.cur ? 'on' : ''} ${x.solved ? 'done' : ''}">${x.solved ? '✔' : NAMES[x.type][2]}</button>`).join('')}</div></div>
      <section class="bs-module ${held ? (held.long ? 'long' : 'pressing') : ''}"><h3>${title(m.type)}</h3>${PUZZLE[m.type](m)}</section></div>`;
  }
  /* Show the audience what was just tapped. */
  function poke(i, what) {
    if (!what || i !== g.cur) return;
    const el = [...document.querySelectorAll('.bs-tv [data-move]')].find(x => x.dataset.move === JSON.stringify(what));
    if (!el) return;
    el.classList.add('poked'); setTimeout(() => el.classList.remove('poked'), 500);
  }
  /* Shrink the live screen to fit the TV. */
  function fit() {
    const main = app().querySelector('main');
    if (!main) return;
    main.style.zoom = 1;
    if (!main.querySelector('.bs-live') || innerWidth <= innerHeight) return;
    const need = main.scrollHeight - 30, room = innerHeight - main.offsetTop;
    if (need > room) main.style.zoom = Math.max(.6, room / need);
  }
  function render() {
    if (!g) return;
    document.body.classList.add('host', 'bomb');
    ambience('dusk');
    const html = `<header><span class="brand">BOMB SQUAD</span><span>${L('Room', '방')} ${g.code}</span><span><button class="link" data-bs="full">⛶</button><button class="link" data-bs="quit">${g.phase === 'lobby' ? L('All games', '게임 목록') : L('End game', '게임 끝내기')}</button></span></header>${status ? `<div class="warn">${esc(status)}</div>` : ''}<main>${screen()}</main>`;
    const key = html.replace(/data-clock>[^<]*/, '').replace(/bs-clock low/, 'bs-clock ');
    if (key === last) return;
    last = key; app().innerHTML = html;
    // The big button on the TV follows the Defuser's finger.
    const big = app().querySelector('.bs-tv [data-big]');
    if (big && held) { big.classList.add('down'); if (held.long) big.parentElement.classList.add('holding'); }
    fit();
  }
  function hostClick(e) {
    const el = e.target.closest('[data-bs]');
    if (!el || el.disabled) return;
    const { bs, v, k } = el.dataset;
    switch (bs) {
      case 'full': document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); return;
      case 'swap': { const p = by(v); if (p) p.team = 1 - p.team; break; }
      case 'kick': if (!ask(`Remove ${by(v).name}?`, `${by(v).name}님을 내보낼까요?`)) return; conns.get(v)?.send({ type: 'refused', why: 'The host removed you.' }); conns.delete(v); g.players = g.players.filter(p => p.pid !== v); break;
      case 'opt': g.opts[k] = /^\d+$/.test(v) ? +v : v; break;
      case 'kind': {
        const off = g.opts.off.includes(v) ? g.opts.off.filter(x => x !== v) : [...g.opts.off, v];
        if (off.length < E.TYPES.length) g.opts.off = off;
        break;
      }
      case 'quiet': g.opts.quiet = !g.opts.quiet; break;
      case 'start': return start();
      case 'go': if (g.phase === 'ready') return startTurn(); return;
      case 'other': g.defuser = chooseDefuser(g.side); break;
      case 'pause':
        if (g.paused) { g.at = Date.now(); g.paused = false; } else { freeze(); g.paused = true; }
        break;
      case 'end': if (!ask('Give up on this bomb?', '이 폭탄을 포기할까요?')) return; return finish(false, 'gaveup');
      case 'next': return nextTurn();
      case 'lobby': g.phase = 'lobby'; break;
      case 'quit': if (g.phase === 'lobby') { location.href = location.pathname; return; } if (!ask('End this game and return to the lobby?', '게임을 끝내고 대기실로 갈까요?')) return; g.phase = 'lobby'; break;
    }
    update();
  }

  /* ---------- Player (phone) ---------- */
  let code, me, link, conn, v, people = [], retry, refused = false, key = '', ends = 0;
  let tab = null, tabFor = '', tapped = 0, fxSeen = 0, stage = '', hold = null, flashes = 0, quietUntil = 0;
  function join(room) {
    code = room.toUpperCase().replace(/[^A-Z0-9]/g, '');
    me = store.get('bomb-player') || { pid: rand(20, 'abcdefghijklmnopqrstuvwxyz0123456789'), name: '', face: '' };
    // A face taken for another game in the collection can be reused.
    if (!me.face) { const other = ['cave', 'hues', 'coyote', 'spy', 'fake', 'boom', 'poker'].map(k => store.get(k + '-player')).find(x => x && x.face); if (other) Object.assign(me, { name: other.name, face: other.face }); }
    document.body.classList.add('phone', 'bomb');
    loadArt(() => { key = ''; if (v) show(); });
    form();
    document.addEventListener('visibilitychange', () => { if (document.hidden) letGo(true); else if (v && !(conn && conn.open)) connect(); });
    document.addEventListener('click', phoneClick);
    document.addEventListener('pointerdown', press);
    document.addEventListener('pointerup', () => letGo());
    document.addEventListener('pointercancel', () => letGo(true));
    document.addEventListener('contextmenu', e => { if (e.target.closest('[data-big]')) e.preventDefault(); });
    setInterval(() => { const el = document.querySelector('[data-clock]'); if (el && v?.phase === 'play' && !v.paused) el.textContent = now(); }, 100);
    setInterval(() => blink(v?.bomb?.modules[v.cur], '.phone'), 450);
  }
  const now = () => clockText(v.paused ? v.left : Math.max(0, v.left - (Date.now() - ends) * v.rate));
  function form(problem = '') {
    key = '';
    app().innerHTML = `<main class="join"><h2>${L('Bomb Squad', '폭탄 해체반')} · ${esc(code)}</h2>${problem ? `<div class="warn">${esc(problem)}</div>` : ''}
      <p class="note">${L('Put your face in the circle. Drag to move, pinch to resize.', '원 안에 얼굴을 맞추세요. 끌어서 옮기고 두 손가락으로 크기를 바꿔요.')}</p><canvas id="cam" width="240" height="240"></canvas>
      <input id="zoom" type="range" min="1" max="4" step="0.05" value="1" aria-label="Zoom">
      <label class="btn ghost">📸 ${L('Take photo', '사진 찍기')}<input id="file" type="file" accept="image/*" capture="user" hidden></label>
      <form id="f"><input id="name" maxlength="14" placeholder="${say('Your name', '이름')}" required value="${esc(me.name)}"><button class="btn big">${L('Join game', '게임 참가')}</button></form></main>`;
    const $ = id => document.getElementById(id), pic = Face.picker($('cam'), $('zoom'), $('file'), me.face);
    $('f').onsubmit = e => {
      e.preventDefault();
      if (!pic.ready()) return alert(say('Take a photo first!', '먼저 사진을 찍으세요!'));
      me.name = $('name').value.trim(); me.face = pic.save(); store.set('bomb-player', me);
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
        if (m.type === 'roster') { people = m.roster; key = ''; return; }
        v = m.view; ends = Date.now(); show();
      });
      conn.on('close', again);
    });
    p.on('error', again);
  }
  const send = m => conn && conn.open && conn.send(m);
  const who = id => people.find(p => p.pid === id) || { pid: id, name: '?', body: 0, face: '' };

  /* The casing: what the Defuser has to read out. */
  function casingHtml(c) {
    const part = (label, inner) => `<div><small>${label}</small>${inner}</div>`;
    return `<div class="bs-case">${part(L('Serial', '일련번호'), `<b class="bs-serial">${esc(c.serial)}</b>`)}
      ${part(L('Batteries', '건전지'), c.batteries.length ? `<span>${c.batteries.map(b => `<i class="bs-bat ${b}">${b}</i>`).join('')}</span>` : L('none', '없음'))}
      ${part(L('Lights', '표시등'), c.indicators.length ? `<span>${c.indicators.map(i => `<i class="bs-ind ${i.lit ? 'lit' : ''}">${i.label}</i>`).join('')}</span>` : L('none', '없음'))}
      ${part(L('Ports', '포트'), c.ports.length ? `<span>${c.ports.map(p => `<i class="bs-port">${p}</i>`).join('')}</span>` : L('none', '없음'))}</div>`;
  }
  const PUZZLE = {
    wires: m => `<div class="bs-wires">${m.wires.map((c, i) => `<button data-move='{"i":${i}}' class="${m.cut.includes(i) ? 'cut' : ''}" ${m.cut.includes(i) ? 'disabled' : ''}><i class="${c}"></i><span>${T(COLOR[c])}</span></button>`).join('')}</div><p class="note">${L('Tap a wire to cut it.', '선을 누르면 잘려요.')}</p>`,
    button: m => `<div class="bs-button"><button data-big class="${m.color}">${T(LABEL[m.label])}<small>${T(COLOR[m.color])}</small></button><div class="bs-strip ${m.strip}"><span>${T(COLOR[m.strip])}</span></div></div><p class="note">${L('Tap quickly, or press and hold.', '톡 누르거나, 길게 누르세요.')}</p>`,
    keypad: m => `<div class="bs-keys">${m.keys.map(k => `<button data-move='{"k":"${k}"}' class="${m.done.includes(k) ? 'done' : ''}"><b class="bs-sym">${k}</b></button>`).join('')}</div>`,
    simon: m => `<div class="bs-simon">${['blue', 'red', 'yellow', 'green'].map(c => `<button class="${c}" data-simon="${c}" data-move='{"c":"${c}"}'><span>${T(COLOR[c])}</span></button>`).join('')}</div><p class="note">${L('Round', '단계')} ${m.stage} / ${m.seq.length}</p>`,
    memory: m => `<p class="bs-dots">${[...Array(m.stages).keys()].map(i => `<i class="${i < m.stage ? 'on' : ''}"></i>`).join('')}</p><p>${L(`Stage ${m.stage + 1}`, `${m.stage + 1}단계`)}</p><div class="bs-display">${m.show}</div><div class="bs-memory">${m.labels.map((n, i) => `<button data-move='{"p":${i},"s":${m.stage}}'>${n}</button>`).join('')}</div>`,
    venn: (m) => `<div class="bs-venn">${m.wires.map((w, i) => `<button data-move='{"i":${i}}' class="${m.cut.includes(i) ? 'cut' : ''}" ${m.cut.includes(i) ? 'disabled' : ''}><em class="${w.led ? 'on' : ''}"></em><i class="${w.red && w.blue ? 'both' : w.red ? 'red' : w.blue ? 'blue' : 'white'}"></i><b>${w.star ? '★' : ''}</b></button>`).join('')}</div>
      <p class="note">${L('From the left. Each wire: colours, light, star.', '왼쪽부터. 선마다: 색, 불, 별.')}</p>`,
    maze: m => `${mazeView(m)}<div class="bs-pad">${[['up', '▲'], ['left', '◀'], ['down', '▼'], ['right', '▶']].map(([d, a]) => `<button data-move='{"d":"${d}"}' class="${d}" aria-label="${d}">${a}</button>`).join('')}</div>`
  };
  /* The Defuser's maze: rings, dot and triangle, but no walls. */
  function mazeView(m) {
    const xy = k => [k % E.N * 10 + 5, Math.floor(k / E.N) * 10 + 5];
    const [x, y] = xy(m.at), [gx, gy] = xy(m.goal);
    return `<svg class="bs-maze big" viewBox="-1 -1 62 62"><rect width="60" height="60" class="bs-floor"/>${dots()}${E.MAZES[m.maze].rings.map(([a, b]) => `<circle cx="${a * 10 + 5}" cy="${b * 10 + 5}" r="3.6" class="bs-ring"/>`).join('')}<path d="M${gx} ${gy - 3}l3.4 6h-6.8z" fill="#ff3d6e"/><circle cx="${x}" cy="${y}" r="2.6" fill="#fff"/></svg>`;
  }

  function defuserScreen() {
    const b = v.bomb, m = b.modules[v.cur];
    return `<div class="bs-hud"><span class="bs-time" data-clock>${now()}</span><span class="bs-strikes">${[0, 1, 2].map(i => `<i class="${i < v.strikes ? 'on' : ''}">✖</i>`).join('')}</span></div>
      ${casingHtml(b.case)}
      <div class="bs-tabs">${b.modules.map((x, i) => `<button data-focus="${i}" class="${i === v.cur ? 'on' : ''} ${x.solved ? 'done' : ''}" ${x.solved ? 'disabled' : ''}>${x.solved ? '✔' : NAMES[x.type][2]}</button>`).join('')}</div>
      <section class="bs-module"><h3>${title(m.type)}</h3>${PUZZLE[m.type](m)}</section>
      <p class="note">${v.share === 'turns' ? `🗣️ ${L('Explaining', '설명')}: <b class="nm">${esc(who(v.speakers[v.cur]).name)}</b>` : L('All experts can help.', '전문가 모두 도와줄 수 있어요.')}</p>`;
  }
  function expertScreen() {
    const turns = v.share === 'turns', mine = v.types.map((_, i) => i).filter(i => !turns || v.speakers[i] === v.me);
    const live = v.phase === 'play';
    // Jump to the current page when the Defuser moves to a new puzzle.
    const stamp = `${v.n}|${v.phase}|${v.cur}`;
    if (stamp !== tabFor) { tabFor = stamp; tab = null; }
    if (!mine.includes(tab)) tab = mine.includes(v.cur) ? v.cur : mine.find(i => !v.solved[i]) ?? mine[0] ?? null;
    const myTurn = live && (!turns || v.speakers[v.cur] === v.me);
    const away = `<div class="bs-away">🙈 <b>${L('Turn your back to the TV!', 'TV를 등지고 앉으세요!')}</b><small>${L('The bomb is shown there. No peeking.', '거기에 폭탄이 나와요. 보면 반칙!')}</small></div>`;
    const banner = !live ? `<div class="bs-banner">📖 ${L('Read your pages. The bomb starts soon.', '설명서를 미리 읽으세요. 곧 시작해요.')}</div>`
      : myTurn ? `<div class="bs-banner go">🗣️ ${L('YOUR TURN to explain', '당신이 설명할 차례')}: ${title(v.types[v.cur])}</div>`
        : `<div class="bs-banner">🤫 <b class="nm">${esc(who(v.speakers[v.cur]).name)}</b> ${L('is explaining', '님이 설명 중')}: ${title(v.types[v.cur])}${mine.length ? `<br><small>${L('Read ahead on your page.', '내 설명서를 미리 읽어 두세요.')}</small>` : ''}</div>`;
    return `${live ? `<div class="bs-hud"><span class="bs-time" data-clock>${now()}</span><span class="bs-strikes">${[0, 1, 2].map(i => `<i class="${i < v.strikes ? 'on' : ''}">✖</i>`).join('')}</span></div>` : ''}${away}${banner}
      ${mine.length > 1 ? `<div class="bs-tabs">${mine.map(i => `<button data-tab="${i}" class="${i === tab ? 'on' : ''} ${v.solved[i] ? 'done' : ''}">${v.solved[i] ? '✔' : NAMES[v.types[i]][2]}</button>`).join('')}</div>` : ''}
      ${tab === null ? `<p class="note">${L('No page this time. Help your team remember and count!', '이번엔 설명서가 없어요. 팀이 기억하고 세는 걸 도와주세요!')}</p>` : page(v.types[tab])}`;
  }
  function phone() {
    const p = who(v.me);
    if (v.waiting) return `${person(p)}${v.coop ? squad() : team(v.team)}${Face.button}<h2>${L('You’re in!', '참가 완료!')}</h2><p class="note">${L('Watch the TV and wait for the game to start.', 'TV를 보며 게임 시작을 기다리세요.')}</p>${guideButton()}${practiceButton()}`;
    const defuser = v.defuser === v.me, mine = v.coop || v.team === v.side;
    const top = `<div class="bs-me">${look(p)}<div><b class="nm">${esc(p.name)}</b>${v.coop ? squad() : team(v.team)}</div><span class="bs-mini">${v.coop ? `<i class="squad-t">${L('Level', '레벨')} ${v.rung}</i>${hearts(v.lives)}` : `<i class="sparks-t">${v.score[0]}</i><i class="noodle-t">${v.score[1]}</i>`}</span></div>`;
    if (v.phase === 'over' && v.coop) return `${top}${ending(v.cleared > 0)}<h1>${L(`Levels cleared: ${v.cleared}`, `통과한 레벨: ${v.cleared}`)}</h1>${v.record ? `<h2>${L('🏆 A new record!', '🏆 새 기록!')}</h2>` : ''}`;
    if (v.phase === 'over') return `${top}${ending(true)}<h1>${v.winner === v.team ? L('🏆 You won!', '🏆 이겼어요!') : L('You lost this one.', '이번엔 졌어요.')}</h1>${team(v.winner)}`;
    if (v.phase === 'result') {
      const r = v.result;
      return `${top}${ending(r.defused)}<h1>${r.defused ? L('Defused!', '해체 성공!') : L('KABOOM!', '펑!')}</h1><h2>${v.coop ? (r.defused ? L(`Level ${v.rung} cleared!`, `레벨 ${v.rung} 통과!`) : L(`Lives left: ${v.lives}`, `남은 목숨: ${v.lives}`)) : `${team(v.side)} +${r.points}`}</h2><button class="btn" data-next>${L('Next', '다음')} ▶</button>`;
    }
    if (!mine) return `${top}${den(v.team)}<h2>${team(v.side)} ${L('is on the bomb', '팀이 해체 중')}</h2><p class="note">${L('Watch the TV. No helping!', 'TV를 보세요. 도와주기 금지!')}</p>${guideButton()}`;
    if (v.paused) return `${top}<h1>⏸ ${L('Paused', '일시정지')}</h1>`;
    if (defuser) {
      if (v.phase === 'ready') return `${top}${scene('moments', 1)}<h1>✂️ ${L('You’re the Defuser!', '당신이 해체 담당!')}</h1>${bombName(v.name)}<p class="note">${L('Your screen will be shown on the TV. Start by reading out the serial number, batteries, lights and ports.', '내 화면이 TV에 나와요. 먼저 일련번호, 건전지, 표시등, 포트를 말해 주세요.')}</p><div class="bs-away">🙈 <b>${L('Check: are your Experts facing away from the TV?', '확인: 전문가들이 TV를 등지고 있나요?')}</b></div><button class="btn big" data-go>▶ ${L('Start the bomb!', '폭탄 작동!')}</button>${guideButton()}`;
      return v.bomb ? defuserScreen() : top;
    }
    return expertScreen();
  }
  function show() {
    // Don't redraw while a finger is on the big button.
    if (hold && v.phase === 'play' && !v.paused && v.defuser === v.me && v.bomb?.modules[v.cur].type === 'button') return;
    hold = null;
    const html = phone(), plain = html.replace(/data-clock>[^<]*/, '');
    if (plain !== key) {
      key = plain;
      const at = scrollY;
      app().innerHTML = `<header><span class="brand">BOMB SQUAD</span><span class="nm">${esc(who(v.me).name)}</span></header><main class="join">${html}</main>`;
      scrollTo(0, at);
      const fix = app().querySelector('[data-face]');
      if (!fix) Face.close();
      else fix.onclick = () => Face.editor(app().querySelector('.sp-person > span'), me.face, face => {
        me.face = face; store.set('bomb-player', me);
        send({ type: 'hello', pid: me.pid, name: me.name, face });
      });
    }
    // Buzz on a strike or a solved puzzle, and when you become the Defuser.
    if (v.fx && v.fx.n !== fxSeen) { fxSeen = v.fx.n; if (v.fx.n && v.defuser === v.me) navigator.vibrate?.(v.fx.kind === 'strike' ? [200, 80, 200] : 60); }
    const moment = `${v.n}|${v.phase}`;
    if (moment !== stage && v.phase === 'ready' && v.defuser === v.me) navigator.vibrate?.(200);
    stage = moment;
  }
  /* Simon's buttons keep flashing the list so far. */
  function blink(m, root) {
    document.querySelectorAll(`${root} .bs-simon .lit`).forEach(b => b.classList.remove('lit'));
    if (!m || m.type !== 'simon' || Date.now() < quietUntil) { flashes = 0; return; }
    const step = flashes++ % (m.stage + 3);
    if (step < m.stage) setTimeout(() => document.querySelector(`${root} [data-simon="${m.seq[step]}"]`)?.classList.add('lit'), 80);
  }
  const act = what => { navigator.vibrate?.(30); send({ type: 'move', n: v.n, i: v.cur, move: what }); };
  function press(e) {
    const el = e.target.closest('[data-big]');
    if (!el || !v?.bomb || hold) return;
    e.preventDefault();
    el.classList.add('down');
    send({ type: 'hold', n: v.n, on: true });
    hold = { el, long: false, timer: setTimeout(() => { hold.long = true; el.parentElement.classList.add('holding'); navigator.vibrate?.(60); send({ type: 'hold', n: v.n, on: true, long: true }); }, 500) };
  }
  function letGo(cancel) {
    if (!hold) return;
    const { el, long, timer } = hold;
    clearTimeout(timer); hold = null;
    send({ type: 'hold', n: v.n, on: false });
    el.classList.remove('down'); el.parentElement.classList.remove('holding');
    if (!cancel && v?.bomb) act(long ? { clock: document.querySelector('[data-clock]')?.textContent || now() } : { tap: true });
    key = ''; show();
  }
  function phoneClick(e) {
    if (!v || e.target.closest('#bs-guide')) return;
    const el = e.target.closest('[data-move],[data-focus],[data-tab],[data-go],[data-next]');
    if (!el || el.disabled) return;
    if ('tab' in el.dataset) { tab = +el.dataset.tab; key = ''; return show(); }
    // A short pause between taps, so one excited double tap can't count twice.
    if (Date.now() - tapped < 350) return;
    tapped = Date.now();
    if ('go' in el.dataset) return send({ type: 'go' });
    if ('next' in el.dataset) return send({ type: 'next' });
    if ('focus' in el.dataset) return send({ type: 'focus', n: v.n, i: +el.dataset.focus });
    if (el.dataset.simon) quietUntil = Date.now() + 3000;
    act(JSON.parse(el.dataset.move));
  }
  function landing(el) {
    const draw = () => { const s = el(); if (s) s.innerHTML = scene('moments', 0); };
    loadArt(draw); draw();
  }
  return { host, join, landing, hasSaved: () => !!store.get(KEY) };
})();
