/* Hues and Clues: a colour-guessing party game. Unofficial family version inspired by Hues and Cues. */
window.Hues = (function () {
  const { app, esc, store, rand, confetti, flash, ambience, burst } = UI;
  const pid_ = c => 'family-hues-v1-' + c, KEY = 'hues-host', MIN = 3, MAX = 10;
  const L = (en, ko) => `<span class="ht-en">${en}</span><span class="ht-ko">${ko}</span>`;
  const isKo = () => document.documentElement.lang === 'ko';
  const say = (en, ko) => isKo() ? ko : en;
  const ask = (en, ko) => confirm(say(en, ko));
  const LOOKS = ['🦎', '🦩', '🐙', '🦄', '🐸', '🦚', '🐼', '🦊'];
  const RING = ['#ff3d6e', '#41c7ff', '#3ddc97', '#ffcf3f', '#b56bff', '#ff8a1f', '#ffffff', '#111111', '#ff9ad5', '#8b5a2b'];

  /* ---------- the 480 colours: 30 across (hue), 16 down (pale to deep) ---------- */
  const COLS = 30, ROWS = 16, LETTERS = 'ABCDEFGHIJKLMNOP';
  function rgb(l, c, h) {
    const a = c * Math.cos(h * Math.PI / 180), b = c * Math.sin(h * Math.PI / 180);
    const x = (l + .3963377774 * a + .2158037573 * b) ** 3, y = (l - .1055613458 * a - .0638541728 * b) ** 3, z = (l - .0894841775 * a - 1.291485548 * b) ** 3;
    return [4.0767416621 * x - 3.3077115913 * y + .2309699292 * z, -1.2684380046 * x + 2.6097574011 * y - .3413193965 * z, -.0041960863 * x - .7034186147 * y + 1.707614701 * z];
  }
  const hex = (l, c, h) => {
    let v = rgb(l, c, h);
    while (v.some(n => n < -.001 || n > 1.001) && c > 0) v = rgb(l, c -= .004, h);
    return '#' + v.map(n => { n = Math.min(1, Math.max(0, n)); return Math.round(255 * (n <= .0031308 ? 12.92 * n : 1.055 * n ** (1 / 2.4) - .055)).toString(16).padStart(2, '0'); }).join('');
  };
  const COLOURS = Array.from({ length: COLS * ROWS }, (_, i) => {
    const r = Math.floor(i / COLS), col = i % COLS;
    return hex(.93 - r * .04, .26, (10 + col * 12) % 360);
  });
  const rowOf = i => Math.floor(i / COLS), colOf = i => i % COLS;
  const coord = i => LETTERS[rowOf(i)] + (colOf(i) + 1);
  const dist = (a, b) => Math.max(Math.abs(rowOf(a) - rowOf(b)), Math.abs(colOf(a) - colOf(b)));
  const points = (cell, target) => [3, 2, 1][dist(cell, target)] || 0;
  const isCell = n => Number.isInteger(n) && n >= 0 && n < COLS * ROWS;
  const random = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
  /* Four colours to choose from, well away from each other. */
  function deal() {
    const out = [];
    while (out.length < 4) { const i = random(COLS * ROWS); if (out.every(o => dist(o, i) > 5)) out.push(i); }
    return out;
  }

  /* ---------- clue rules ---------- */
  const NAMES_EN = 'red blue green yellow purple orange pink brown black white gray grey'.split(' ');
  const NAMES_KO = '빨강 빨간 빨간색 빨강색 적색 파랑 파란 파란색 파랑색 청색 초록 초록색 녹색 노랑 노란 노란색 노랑색 보라 보라색 주황 주황색 오렌지 오렌지색 분홍 분홍색 핑크 핑크색 갈색 밤색 검정 검정색 검은 검은색 까만 까만색 흑색 하양 하얀 하얀색 흰 흰색 백색 회색'.split(' ');
  const POINTING = 'lighter darker brighter paler deeper up down left right higher lower above below more less 밝게 어둡게 연하게 진하게 더 덜 위 아래 위로 아래로 왼쪽 오른쪽'.split(' ');
  /* Returns a reason if a typed clue breaks a rule, otherwise null. An empty clue is fine: it was said out loud. */
  function broken(text, second, first) {
    const words = text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    if (!words.length) return null;
    if (words.length > (second ? 2 : 1)) return second ? ['Two words at most.', '두 단어까지만 돼요.'] : ['One word only.', '한 단어만 돼요.'];
    if (words.some(w => NAMES_EN.includes(w) || NAMES_KO.includes(w))) return ['No basic colour names!', '기본 색 이름은 안 돼요!'];
    if (words.some(w => /\d/.test(w) || w === 'here' || w === '여기')) return ['No board positions.', '판의 위치는 말할 수 없어요.'];
    if (second && words.some(w => POINTING.includes(w))) return ['No “lighter”, “darker” or directions.', '“더 밝게”, “왼쪽” 같은 말은 안 돼요.'];
    if (second && first && words.join(' ') === first.toLowerCase()) return ['Use a new clue.', '새로운 힌트를 쓰세요.'];
    return null;
  }

  /* ---------- pictures ---------- */
  const art = {};
  let assets = false;
  function loadArt(redraw) {
    Sprites.onLoad(redraw);
    if (assets) return;
    assets = true;
    Sprites.add('hues', 'images/hues/lobby');
    ['moments', 'reactions', 'mascot'].forEach(k => Sprites.first('images/hues/' + k).then(f => { if (f) { art[k] = f.url; redraw(); } }));
  }
  const scene = (half, icon) => art.moments ? `<i class="hu-scene" style="background-image:url(${art.moments});background-position:0 ${half * 100}%"></i>` : `<i class="hu-scene stand">${icon}</i>`;
  /* reactions.png is 2 x 2: bullseye, close, edge, miss. */
  const reaction = (i, icon) => art.reactions ? `<i class="hu-react" style="background-image:url(${art.reactions});background-position:${i % 2 * 100}% ${Math.floor(i / 2) * 100}%"></i>` : `<i class="hu-react stand">${icon}</i>`;
  const mascot = () => art.mascot ? `<img class="hu-mascot" src="${art.mascot}" alt="">` : '<i class="hu-mascot stand">🦎</i>';
  const look = p => Sprites.figure('hues', p.body % 8, p.face, LOOKS[p.body % 8], p.body * 47);
  const person = (p, attrs = '', extra = '') => `<button class="sp-person" ${attrs || 'disabled'}>${look(p)}<b class="nm">${esc(p.name)}</b>${extra}</button>`;
  const faceOf = f => /^data:image\/jpeg;base64,[\w+/=]+$/.test(f) ? f : '';
  const swatch = (i, cls = '', extra = '') => `<span class="hu-swatch ${cls}" style="background:${COLOURS[i]}">${extra}</span>`;

  /* A marker on the board: the player's face with their ring colour. */
  function pin(q, p, fresh) {
    const f = faceOf(p.face);
    return `<i class="hu-pin ${fresh ? 'fresh' : ''}" style="left:${(colOf(q.cell) + .5) / COLS * 100}%;top:${(rowOf(q.cell) + .5) / ROWS * 100}%;--ring:${RING[p.body % RING.length]}">${f ? `<img src="${f}" alt="">` : `<span>${LOOKS[p.body % 8]}</span>`}<b>${q.n}</b></i>`;
  }
  /* The scoring frame: 3 x 3 (inner) and 5 x 5 (rim), cut off at the board edges. */
  function frame(target, reach, cls) {
    const r0 = Math.max(0, rowOf(target) - reach), r1 = Math.min(ROWS - 1, rowOf(target) + reach);
    const c0 = Math.max(0, colOf(target) - reach), c1 = Math.min(COLS - 1, colOf(target) + reach);
    return `<i class="hu-frame ${cls}" style="left:${c0 / COLS * 100}%;top:${r0 / ROWS * 100}%;width:${(c1 - c0 + 1) / COLS * 100}%;height:${(r1 - r0 + 1) / ROWS * 100}%"></i>`;
  }

  /* ---------- rules (TV and phones) ---------- */
  function guide() {
    let box = document.getElementById('hu-guide');
    if (box) return box.remove();
    box = document.createElement('div'); box.id = 'hu-guide'; document.body.appendChild(box);
    box.onclick = e => { if (e.target === box || e.target.closest('[data-close]')) box.remove(); };
    const rules = [
      ['🤫', 'The clue giver picks 1 of 4 secret colours on their phone.', '힌트를 주는 사람이 휴대폰에서 비밀 색 4개 중 1개를 골라요.'],
      ['1️⃣', 'First clue: ONE word, said out loud.', '첫 번째 힌트: 딱 한 단어를 소리 내어 말해요.'],
      ['📍', 'Everyone else places a marker. Two markers can’t share a square, and a placed marker can’t move.', '나머지는 마커를 놓아요. 한 칸에 마커 2개는 안 되고, 놓은 마커는 못 옮겨요.'],
      ['2️⃣', 'Second clue: up to TWO words, or skip it and score now. Then a second marker each, in reverse order.', '두 번째 힌트: 두 단어까지, 또는 건너뛰고 바로 점수 계산. 그다음 반대 순서로 마커를 하나 더 놓아요.'],
      ['🚫', 'No basic colour names (red, blue, pink, brown, black, white, grey and so on).', '기본 색 이름은 금지 (빨강, 파랑, 분홍, 갈색, 검정, 하양, 회색 등).'],
      ['🚫', 'No letters, numbers or “here”. No pointing at things in the room. No repeating a clue.', '글자, 숫자, “여기” 금지. 방 안의 물건 가리키기 금지. 같은 힌트 반복 금지.'],
      ['🚫', 'On the second clue, no “lighter”, “darker” or “a bit left”.', '두 번째 힌트에서 “더 밝게”, “더 진하게”, “조금 왼쪽” 금지.'],
      ['🎯', 'Guessers: 3 points for the exact square, 2 inside the 3×3 frame, 1 just outside it.', '맞히는 사람: 정확한 칸 3점, 3×3 틀 안 2점, 틀 바로 바깥 1점.'],
      ['⭐', 'Clue giver: 1 point for each marker inside the frame (2 points each with 3 players).', '힌트 준 사람: 틀 안의 마커 1개당 1점 (3명일 때는 2점).'],
      ['🏆', '3–6 players give clues twice each, 7–10 once each. A tie for first is played off.', '3–6명은 각자 두 번, 7–10명은 각자 한 번 힌트를 줘요. 동점이면 연장전!'],
      ['📱', 'Phone screens show colours a bit differently. Trust the TV, and turn off Night Shift.', '휴대폰 색은 조금 다를 수 있어요. TV를 기준으로 하고, 야간 모드는 꺼 주세요.']
    ];
    box.innerHTML = `<div class="hu-sheet"><button class="btn ghost" data-close>✕ ${L('Close', '닫기')}</button><h2>${L('Rules', '규칙')}</h2>${rules.map(([i, en, ko]) => `<p><em>${i}</em><span>${L(en, ko)}</span></p>`).join('')}</div>`;
  }
  const guideButton = () => `<button class="btn ghost small" data-hu-rules>📜 ${L('Rules', '규칙')}</button>`;
  document.addEventListener('click', e => { if (e.target.closest('[data-hu-rules]')) guide(); });

  /* ---------- Host (TV) ---------- */
  let g, peer, status = 'Connecting…', last = '';
  const conns = new Map();
  const by = id => g.players.find(p => p.pid === id);
  const online = () => g.players.filter(p => conns.has(p.pid));
  const PLAYING = ['pick', 'clue1', 'guess1', 'clue2', 'guess2', 'reveal', 'over'];
  const playing = () => PLAYING.includes(g.phase);

  function host(resume) {
    g = (resume && store.get(KEY)) || { code: rand(5, 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'), players: [], phase: 'lobby', order: [], opts: {} };
    g.opts = { turns: true, first: '', ...g.opts };
    document.addEventListener('click', hostClick);
    document.addEventListener('change', e => { if (e.target.id === 'hu-first') { g.opts.first = e.target.value; update(); } });
    loadArt(() => { last = ''; render(); });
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
    ['order', 'queue', 'pending', 'winners'].forEach(k => { if (g[k]) g[k] = g[k].map(swap); });
    g.cue = swap(g.cue); g.opts.first = swap(g.opts.first);
    (g.guesses || []).forEach(q => q.pid = swap(q.pid));
    if (g.gains && from in g.gains) { g.gains[to] = g.gains[from]; delete g.gains[from]; }
  }
  const rounds = () => g.order.length <= 6 ? 2 : 1;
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
          const used = k => g.players.filter(x => x.body === k).length;
          const body = [...Array(MAX).keys()].sort((a, b) => used(a) - used(b) || a - b)[0];
          g.players.push(p = { pid: id, name, body, score: 0, wins: 0 });
        }
      }
      // Someone who arrives during a game joins in from the next turn.
      if (playing() && g.phase !== 'over' && !g.order.includes(p.pid)) {
        g.order.push(p.pid);
        for (let i = 0; i < (g.order.length <= 6 ? 2 : 1); i++) g.queue.push(p.pid);
        g.total = g.turn + g.queue.length;
      }
      p.face = String(m.face || '').slice(0, 80000);
      c.pid = id; c.sentRoster = ''; conns.set(id, c); return update();
    }
    const p = by(c.pid);
    if (!p || conns.get(p.pid) !== c || !playing() || !g.order.includes(p.pid)) return;
    const cue = p.pid === g.cue;
    if (m.type === 'choose' && cue && g.phase === 'pick' && g.choices.includes(m.cell)) choose(m.cell);
    else if (m.type === 'clue' && cue && (g.phase === 'clue1' || g.phase === 'clue2')) {
      const text = String(m.text || '').trim().slice(0, 30);
      if (!broken(text, g.phase === 'clue2', g.clues[0])) giveClue(text);
    }
    else if (m.type === 'score' && cue && g.phase === 'clue2') reveal();
    else if (m.type === 'place' && ['guess1', 'guess2'].includes(g.phase) && isCell(m.cell) && g.pending.includes(p.pid) && (!g.opts.turns || g.pending[0] === p.pid)) place(p, m.cell);
    else if (m.type === 'next' && g.phase === 'reveal') nextTurn();
  }

  function start() {
    const list = online().map(p => p.pid);
    if (list.length < MIN) return;
    g.order = list;
    g.players.forEach(p => p.score = 0);
    const f = list.indexOf(g.opts.first), from = f >= 0 ? f : random(list.length);
    const circle = [...list.slice(from), ...list.slice(0, from)];
    g.queue = list.length <= 6 ? [...circle, ...circle] : circle;
    g.turn = 0; g.total = g.queue.length; g.extra = false; g.winners = [];
    nextTurn();
  }
  function nextTurn() {
    if (!g.queue.length) {
      const best = Math.max(...g.order.map(id => by(id).score));
      const top = g.order.filter(id => by(id).score === best);
      if (top.length === 1) return over(top);
      g.queue = [...top]; g.total += top.length; g.extra = true;
    }
    g.cue = g.queue.shift(); g.turn++;
    g.phase = 'pick'; g.choices = deal(); g.target = null; g.clues = []; g.guesses = []; g.pending = []; g.gains = {};
    flash(by(g.cue).name, say(g.extra ? 'Tie-break! Give the clue' : 'gives the clue', g.extra ? '연장전! 힌트를 주세요' : '님이 힌트를 줘요'), g.extra ? 'blood' : 'day');
    update();
  }
  function choose(cell) { g.target = cell; g.phase = 'clue1'; update(); }
  const guessers = () => {
    const i = g.order.indexOf(g.cue), n = g.order.length;
    return Array.from({ length: n - 1 }, (_, k) => g.order[(i + k + 1) % n]);
  };
  function giveClue(text) {
    const second = g.phase === 'clue2';
    g.clues.push(text);
    g.pending = second ? guessers().reverse() : guessers();
    g.phase = second ? 'guess2' : 'guess1';
    if (text) flash(text, say(second ? 'Second clue' : 'First clue', second ? '두 번째 힌트' : '첫 번째 힌트'), 'night');
    update();
  }
  function place(p, cell) {
    if (g.guesses.some(q => q.cell === cell)) return update();
    g.guesses.push({ pid: p.pid, cell, n: g.phase === 'guess2' ? 2 : 1 });
    g.pending = g.pending.filter(id => id !== p.pid);
    if (!g.pending.length) return allPlaced();
    update();
  }
  function allPlaced() {
    g.pending = [];
    if (g.phase === 'guess2') return reveal();
    g.phase = 'clue2'; update();
  }
  function reveal() {
    const gains = Object.fromEntries(g.order.map(id => [id, 0]));
    let inside = 0;
    for (const q of g.guesses) {
      gains[q.pid] += points(q.cell, g.target);
      if (dist(q.cell, g.target) <= 1) inside++;
    }
    gains[g.cue] = inside * (g.order.length === 3 ? 2 : 1);
    g.order.forEach(id => by(id).score += gains[id]);
    g.gains = gains; g.phase = 'reveal'; g.pending = [];
    const exact = g.guesses.some(q => q.cell === g.target);
    flash(exact ? say('Bullseye!', '정확해요!') : say('Reveal!', '공개!'), coord(g.target), 'save');
    if (exact) { confetti(); burst(['🎯', '🎨', '✨']); }
    update();
  }
  function over(winners) {
    g.phase = 'over'; g.winners = winners;
    winners.forEach(id => by(id).wins++);
    confetti(); burst(['🏆', '🎨', '🦎'], 40); update();
  }

  /* ---------- sending to phones ---------- */
  function view(p) {
    const base = { phase: g.phase, me: p.pid };
    if (!playing() || !g.order.includes(p.pid)) return { ...base, waiting: true };
    const cue = p.pid === g.cue, open = g.phase === 'reveal' || g.phase === 'over';
    return {
      ...base, turn: g.turn, total: g.total, cue: g.cue, turns: g.opts.turns, clues: g.clues, guesses: g.guesses, pending: g.pending,
      scores: Object.fromEntries(g.order.map(id => [id, by(id).score])), gains: g.gains, winners: g.winners,
      choices: cue && g.phase === 'pick' ? g.choices : [], target: cue || open ? g.target : null   // only the clue giver gets the secret
    };
  }
  function update() {
    store.set(KEY, g);
    const roster = g.players.map(({ pid, name, face, body }) => ({ pid, name, face, body }));
    const stamp = roster.map(p => p.pid + p.name + p.body + (p.face || '').length + (p.face || '').slice(-24)).join();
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
  function board() {
    const open = g.phase === 'reveal';
    const newest = g.guesses[g.guesses.length - 1];
    return `<div class="hu-board">
      <div class="hu-top">${Array.from({ length: COLS }, (_, i) => `<span>${i + 1}</span>`).join('')}</div>
      <div class="hu-side">${[...LETTERS].map(l => `<span>${l}</span>`).join('')}</div>
      <div class="hu-field"><div class="hu-cells">${COLOURS.map(c => `<i style="background:${c}"></i>`).join('')}</div>
        ${open ? frame(g.target, 2, 'rim') + frame(g.target, 1, 'in') + frame(g.target, 0, 'hit') : ''}
        ${g.guesses.map(q => pin(q, by(q.pid), q === newest && !open)).join('')}</div></div>`;
  }
  function scores() {
    return `<ul class="hu-scores ${g.order.length > 6 ? 'many' : ''}">${[...g.order].sort((a, b) => by(b).score - by(a).score).map(id => {
      const p = by(id), gain = g.phase === 'reveal' ? g.gains[id] : 0;
      return `<li class="${id === g.cue ? 'cue' : ''} ${g.pending.includes(id) && (!g.opts.turns || g.pending[0] === id) ? 'now' : ''}" style="--ring:${RING[p.body % RING.length]}">${look(p)}<b class="nm">${esc(p.name)}</b>${conns.has(id) ? '' : '<i title="offline">📵</i>'}${gain ? `<em>+${gain}</em>` : ''}<span>${p.score}</span></li>`;
    }).join('')}</ul>`;
  }
  const clueBubbles = () => `<div class="hu-clues">${g.clues.map((c, i) => `<p><small>${i + 1}</small>${c ? `<span class="nm">${esc(c)}</span>` : L('(said out loud)', '(말로 했어요)')}</p>`).join('')}</div>`;

  function side() {
    if (g.phase === 'pick') return `${mascot()}<h2>${name(g.cue)} ${L('is choosing a secret colour…', '님이 비밀 색을 고르는 중…')}</h2><p class="note">${L('No peeking at their phone!', '휴대폰 훔쳐보기 금지!')}</p><button class="link" data-hu="auto">${L('Phone not working? Pick for them', '휴대폰이 안 되나요? 대신 고르기')}</button>`;
    if (g.phase === 'clue1') return `${mascot()}<h2>${name(g.cue)}: ${L('say ONE word!', '한 단어를 말하세요!')}</h2><p class="note">${L('No colour names, letters or numbers.', '색 이름, 글자, 숫자는 금지.')}</p><button class="btn ghost small" data-hu="said">🗣 ${L('Clue said', '힌트 말했어요')}</button>`;
    if (g.phase === 'clue2') return `${clueBubbles()}<h2>${name(g.cue)}: ${L('second clue?', '두 번째 힌트?')}</h2><p class="note">${L('Up to TWO words, or skip and score now.', '두 단어까지, 또는 바로 점수 계산.')}</p><div class="hu-row"><button class="btn small" data-hu="said">🗣 ${L('Clue said', '힌트 말했어요')}</button><button class="btn ghost small" data-hu="score">⏭ ${L('Skip: score now', '건너뛰고 점수')}</button></div>`;
    if (g.phase === 'guess1' || g.phase === 'guess2') {
      const who = g.opts.turns ? name(g.pending[0]) : g.pending.map(name).join(', ');
      return `${clueBubbles()}<h2>${who}</h2><p class="note">${L('place your marker on your phone!', '휴대폰으로 마커를 놓으세요!')}</p><button class="link" data-hu="skip">${L('Skip this player', '이 사람 건너뛰기')}</button>`;
    }
    const best = Math.max(0, ...g.guesses.map(q => points(q.cell, g.target)));
    const i = best === 3 ? 0 : best === 2 ? 1 : best === 1 ? 2 : 3;
    return `${reaction(i, ['🤩', '😄', '😅', '🙈'][i])}<div class="hu-answer">${swatch(g.target)}<h2>${coord(g.target)}</h2></div>${clueBubbles()}<button class="btn" data-hu="next">${g.queue.length ? L('Next turn', '다음 차례') : L('Final scores', '최종 점수')} ▶</button>`;
  }

  function screen() {
    if (g.phase === 'lobby') {
      const url = `${location.origin}${location.pathname}?game=hues&join=${g.code}`, q = qrcode(0, 'M'), n = online().length;
      q.addData(url); q.make();
      return `<div class="lobby"><section class="panel center">${scene(0, '🎨')}<h2>${L('Scan to join', 'QR을 찍고 참가하세요')}</h2><div class="qr">${q.createSvgTag({ cellSize: 6, margin: 12, scalable: true })}</div><div class="code">${g.code}</div><a class="url" href="${url}" target="_blank">${url}</a></section>
        <section class="panel"><h2>${L('Players', '참가자')} (${g.players.length})</h2><div class="sp-people">${g.players.map(p => person(p, `data-hu="kick" data-v="${esc(p.pid)}" title="Tap to remove"`, p.wins ? `<small>★ ${p.wins}</small>` : '')).join('')}</div>
        <h3>${L('Placing markers', '마커 놓기')}</h3><div class="seg hu-seg"><button data-hu="turns" data-v="1" class="${g.opts.turns ? 'on' : ''}">${L('Take turns', '차례대로')}</button><button data-hu="turns" data-v="" class="${g.opts.turns ? '' : 'on'}">${L('All at once', '다 같이')}</button></div>
        <h3>${L('Who goes first? (most colourful outfit!)', '누가 먼저? (가장 알록달록한 옷!)')}</h3><select id="hu-first"><option value="">${say('🎲 Random', '🎲 무작위')}</option>${g.players.map(p => `<option value="${esc(p.pid)}" ${g.opts.first === p.pid ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>
        <button class="btn big" data-hu="start" ${n < MIN ? 'disabled' : ''}>${n < MIN ? L(`Need ${MIN - n} more`, `${MIN - n}명 더 필요해요`) : L('Start the game', '게임 시작')}</button>
        ${guideButton()}</section></div>`;
    }
    if (g.phase === 'over') {
      const won = g.winners.map(by).filter(Boolean);
      return `<h1 class="headline">${won.length > 1 ? L('Winners!', '우승자들!') : L('Winner!', '우승!')}</h1>${scene(1, '🏆')}<div class="sp-people hu-winners">${won.map(p => person(p)).join('')}</div>${scores()}
        <button class="btn big" data-hu="start">${L('Play again', '다시 하기')}</button><button class="btn ghost" data-hu="lobby">${L('Back to the lobby', '대기실로')}</button>`;
    }
    return `<div class="hu-play">${board()}<aside><p class="hu-turn">${g.extra ? L('Tie-break', '연장전') : `${L('Turn', '차례')} ${g.turn} / ${g.total}`}</p>${side()}${scores()}${guideButton()}</aside></div>`;
  }

  function render() {
    if (!g) return;
    document.body.classList.add('host', 'hues');
    ambience('dusk');
    const html = `<header><span class="brand">HUES &amp; CLUES</span><span>${L('Room', '방')} ${g.code}</span><span><button class="link" data-hu="full">⛶</button><button class="link" data-hu="quit">${g.phase === 'lobby' ? L('All games', '게임 목록') : L('End game', '게임 끝내기')}</button></span></header>${status ? `<div class="warn">${esc(status)}</div>` : ''}<main>${screen()}</main>`;
    if (html === last) return;
    last = html; app().innerHTML = html;
  }
  function hostClick(e) {
    const el = e.target.closest('[data-hu]');
    if (!el || el.disabled) return;
    const { hu, v } = el.dataset;
    switch (hu) {
      case 'full': document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); return;
      case 'turns': g.opts.turns = !!v; break;
      case 'kick': if (!ask(`Remove ${by(v).name}?`, `${by(v).name}님을 내보낼까요?`)) return; conns.get(v)?.send({ type: 'refused', why: 'The host removed you.' }); conns.delete(v); g.players = g.players.filter(p => p.pid !== v); break;
      case 'start': if (online().length < MIN) { g.phase = 'lobby'; break; } return start();
      case 'auto': return choose(g.choices[0]);
      case 'said': return giveClue('');
      case 'score': return reveal();
      case 'skip':
        if (g.opts.turns) g.pending = g.pending.slice(1); else g.pending = [];
        return g.pending.length ? update() : allPlaced();
      case 'next': return nextTurn();
      case 'lobby': g.phase = 'lobby'; break;
      case 'quit': if (g.phase === 'lobby') { location.href = location.pathname; return; } if (!ask('End this game and return to the lobby?', '게임을 끝내고 대기실로 갈까요?')) return; g.phase = 'lobby'; break;
    }
    update();
  }

  /* ---------- Player (phone) ---------- */
  let code, me, link, conn, v, people = [], retry, refused = false, key = '', sel = -1, centre = -1, stage = '', buzzed = '', typed = '';
  function join(room) {
    code = room.toUpperCase().replace(/[^A-Z0-9]/g, '');
    me = store.get('hues-player') || { pid: rand(20, 'abcdefghijklmnopqrstuvwxyz0123456789'), name: '', face: '' };
    // A face taken for another game in the collection can be reused.
    if (!me.face) { const other = ['coyote', 'spy', 'fake', 'boom', 'poker'].map(k => store.get(k + '-player')).find(x => x && x.face); if (other) Object.assign(me, { name: other.name, face: other.face }); }
    document.body.classList.add('phone', 'hues');
    loadArt(() => { key = ''; if (v) show(); });
    form();
    document.addEventListener('visibilitychange', () => { hide(); if (!document.hidden && v && !(conn && conn.open)) connect(); });
    document.addEventListener('input', e => { if (e.target.id === 'hu-clue') typed = e.target.value; });
    document.addEventListener('click', phoneClick);
  }
  function form(problem = '') {
    key = '';
    app().innerHTML = `<main class="join"><h2>Hues and Clues · ${esc(code)}</h2>${problem ? `<div class="warn">${esc(problem)}</div>` : ''}
      <p class="note">${L('Put your face in the circle. Drag to move, pinch to resize.', '원 안에 얼굴을 맞추세요. 끌어서 옮기고 두 손가락으로 크기를 바꿔요.')}</p><canvas id="cam" width="240" height="240"></canvas>
      <input id="zoom" type="range" min="1" max="4" step="0.05" value="1" aria-label="Zoom">
      <label class="btn ghost">📸 ${L('Take photo', '사진 찍기')}<input id="file" type="file" accept="image/*" capture="user" hidden></label>
      <form id="f"><input id="name" maxlength="14" placeholder="${say('Your name', '이름')}" required value="${esc(me.name)}"><button class="btn big">${L('Join game', '게임 참가')}</button></form></main>`;
    const $ = id => document.getElementById(id), pic = Face.picker($('cam'), $('zoom'), $('file'), me.face);
    $('f').onsubmit = e => {
      e.preventDefault();
      if (!pic.ready()) return alert(say('Take a photo first!', '먼저 사진을 찍으세요!'));
      me.name = $('name').value.trim(); me.face = pic.save(); store.set('hues-player', me);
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
        v = m.view; show();
      });
      conn.on('close', again);
    });
    p.on('error', again);
  }
  const send = m => conn && conn.open && conn.send(m);
  const who = id => people.find(p => p.pid === id) || { pid: id, name: '?', body: 0, face: '' };
  const hide = () => document.querySelector('.hu-secret')?.classList.remove('show');

  /* The clue giver's colour, hidden unless the button is held. */
  const secret = () => `<div class="hu-secret"><div class="hid">🤫</div><div class="shown" style="background:${COLOURS[v.target]}"><b>${coord(v.target)}</b></div></div>
    <button class="btn hu-hold" data-hold>👁 ${L('Hold to see your colour', '누르고 있으면 내 색 보기')}</button>`;
  const clueList = () => v.clues?.length ? `<div class="hu-clues">${v.clues.map((c, i) => `<p><small>${i + 1}</small>${c ? `<span class="nm">${esc(c)}</span>` : L('Listen to the clue!', '힌트를 들으세요!')}</p>`).join('')}</div>` : '';

  /* Tap the small board to choose an area, then tap the exact square in the big view. */
  function picker(active) {
    const map = `<div class="hu-map" data-map><canvas width="${COLS * 12}" height="${ROWS * 12}"></canvas>
      ${v.guesses.map(q => pin(q, who(q.pid))).join('')}${active && centre >= 0 ? frame(centre, 3, 'view') : ''}</div>`;
    if (!active) return map;
    let near = `<p class="note">${L('Tap the board to zoom in.', '판을 누르면 확대돼요.')}</p>`;
    if (centre >= 0) {
      const r0 = Math.max(0, Math.min(ROWS - 7, rowOf(centre) - 3)), c0 = Math.max(0, Math.min(COLS - 7, colOf(centre) - 3));
      let cells = '';
      for (let r = r0; r < r0 + 7; r++) for (let c = c0; c < c0 + 7; c++) {
        const i = r * COLS + c, taken = v.guesses.find(q => q.cell === i), f = taken && faceOf(who(taken.pid).face);
        cells += `<button data-cell="${i}" class="${sel === i ? 'on' : ''}" ${taken ? 'disabled' : ''} style="background:${COLOURS[i]}" aria-label="${coord(i)}">${taken ? (f ? `<img src="${f}" alt="">` : '●') : ''}</button>`;
      }
      near = `<div class="hu-zoom">${cells}</div>`;
    }
    return `${map}${sel >= 0 ? `<div class="hu-place">${swatch(sel)}<button class="btn" data-place>📍 ${coord(sel)} · ${L('Put it here', '여기에 놓기')}</button></div>` : ''}${near}`;
  }

  function phone() {
    const p = who(v.me);
    if (v.waiting) return `${person(p)}${Face.button}<h2>${L('You’re in!', '참가 완료!')}</h2><p class="note">${L('Watch the TV and wait for the next game.', 'TV를 보며 다음 게임을 기다리세요.')}</p>${guideButton()}`;
    const cue = v.cue === v.me, cueName = `<b class="nm">${esc(who(v.cue).name)}</b>`;
    const top = `<div class="hu-me">${look(p)}<b class="nm">${esc(p.name)}</b><span>★ ${v.scores[v.me]}</span></div>`;
    if (v.phase === 'over') return `${top}<h1>${v.winners.includes(v.me) ? L('🏆 You won!', '🏆 이겼어요!') : L('Game over', '게임 끝')}</h1><div class="sp-people">${v.winners.map(id => person(who(id))).join('')}</div>${guideButton()}`;
    if (v.phase === 'reveal') {
      const gain = v.gains[v.me] || 0;
      const i = cue ? (gain >= 3 ? 0 : gain ? 1 : 3) : (() => { const best = Math.max(0, ...v.guesses.filter(q => q.pid === v.me).map(q => points(q.cell, v.target))); return best === 3 ? 0 : best === 2 ? 1 : best === 1 ? 2 : 3; })();
      return `${top}${reaction(i, ['🤩', '😄', '😅', '🙈'][i])}<h1>+${gain}</h1><div class="hu-answer">${swatch(v.target)}<b>${coord(v.target)}</b></div><button class="btn" data-next>${L('Continue', '계속')} ▶</button>${guideButton()}`;
    }
    if (v.phase === 'pick') return top + (cue
      ? `<h2>${L('Pick your secret colour', '비밀 색을 고르세요')}</h2><p class="note">${L('Don’t let anyone see your screen!', '화면을 아무에게도 보여주지 마세요!')}</p><div class="hu-choices">${v.choices.map(i => `<button data-choose="${i}" style="background:${COLOURS[i]}"><b>${coord(i)}</b></button>`).join('')}</div>`
      : `<h2>${cueName} ${L('is choosing a colour…', '님이 색을 고르는 중…')}</h2>${guideButton()}`);
    if (v.phase === 'clue1' || v.phase === 'clue2') {
      const second = v.phase === 'clue2';
      if (!cue) return `${top}${clueList()}<h2>${L('Listen to', '')} ${cueName}${L('', '님의 힌트를 들으세요')}</h2>${picker(false)}${guideButton()}`;
      return `${top}${secret()}<h2>${second ? L('Second clue: up to 2 words', '두 번째 힌트: 두 단어까지') : L('Your clue: ONE word', '힌트: 딱 한 단어')}</h2>
        <p class="note">${L('Say it out loud. Typing it puts it on the TV (optional).', '소리 내어 말하세요. 입력하면 TV에 나와요 (선택).')}</p>
        <input id="hu-clue" maxlength="30" autocomplete="off" placeholder="${second ? say('up to 2 words', '두 단어까지') : say('one word', '한 단어')}" value="${esc(typed)}">
        <button class="btn big" data-clue>🗣 ${L('I gave my clue', '힌트 줬어요')}</button>${second ? `<button class="btn ghost" data-score>⏭ ${L('No second clue: score now', '두 번째 힌트 없이 점수')}</button>` : ''}${guideButton()}`;
    }
    const mine = v.pending.includes(v.me) && (!v.turns || v.pending[0] === v.me);
    if (cue) return `${top}${secret()}${clueList()}<h2>${L('Keep a straight face!', '표정 관리!')}</h2>${picker(false)}`;
    return `${top}${clueList()}${mine ? `<div class="hu-go">${L('YOUR TURN!', '내 차례!')}</div>` : `<h2>${v.pending.includes(v.me) ? `<b class="nm">${esc(who(v.pending[0]).name)}</b> ${L('is placing…', '님이 놓는 중…')}` : L('Marker placed!', '마커를 놓았어요!')}</h2>`}${picker(mine)}`;
  }

  function show() {
    const now = `${v.turn}|${v.phase}`;
    if (now !== stage) { stage = now; sel = centre = -1; typed = ''; }
    if (v.guesses?.some(q => q.cell === sel)) sel = -1;
    const html = phone();
    if (html === key) return;
    key = html;
    const at = scrollY, focused = document.activeElement?.id === 'hu-clue';
    app().innerHTML = `<header><span class="brand">HUES &amp; CLUES</span><span class="nm">${esc(who(v.me).name)}</span></header><main class="join">${html}</main>`;
    scrollTo(0, at);
    if (focused) document.getElementById('hu-clue')?.focus();
    const canvas = app().querySelector('.hu-map canvas');
    if (canvas) { const x = canvas.getContext('2d'); COLOURS.forEach((c, i) => { x.fillStyle = c; x.fillRect(colOf(i) * 12, rowOf(i) * 12, 12, 12); }); }
    const hold = app().querySelector('[data-hold]');
    if (hold) {
      hold.onpointerdown = e => { e.preventDefault(); hold.setPointerCapture(e.pointerId); app().querySelector('.hu-secret').classList.add('show'); };
      hold.onpointerup = hold.onpointercancel = hold.onlostpointercapture = hide;
      hold.oncontextmenu = e => e.preventDefault();
    }
    const fix = app().querySelector('[data-face]');
    if (!fix) Face.close();
    else fix.onclick = () => Face.editor(app().querySelector('.sp-person > span'), me.face, face => {
      me.face = face; store.set('hues-player', me);
      send({ type: 'hello', pid: me.pid, name: me.name, face });
    });
    // Buzz when the phone needs you.
    const need = (v.phase === 'pick' || v.phase === 'clue2') && v.cue === v.me ? now : v.pending?.includes(v.me) && (!v.turns || v.pending[0] === v.me) ? now + 'go' : '';
    if (need && need !== buzzed) navigator.vibrate?.(150);
    buzzed = need;
  }
  function phoneClick(e) {
    if (!v || e.target.closest('#hu-guide')) return;
    const map = e.target.closest('[data-map]');
    const myTurn = v.pending?.includes(v.me) && (!v.turns || v.pending[0] === v.me);
    if (map && myTurn) {
      const b = map.getBoundingClientRect(), clamp = (n, max) => Math.max(0, Math.min(max - 1, Math.floor(n)));
      centre = clamp((e.clientY - b.top) / b.height * ROWS, ROWS) * COLS + clamp((e.clientX - b.left) / b.width * COLS, COLS);
      sel = v.guesses.some(q => q.cell === centre) ? -1 : centre;
      return show();
    }
    const el = e.target.closest('[data-cell],[data-place],[data-choose],[data-clue],[data-score],[data-next]');
    if (!el || el.disabled) return;
    const d = el.dataset;
    if ('cell' in d) { sel = +d.cell; show(); }
    else if ('place' in d && sel >= 0) send({ type: 'place', cell: sel });
    else if ('choose' in d) send({ type: 'choose', cell: +d.choose });
    else if ('clue' in d) {
      const problem = broken(typed.trim(), v.phase === 'clue2', v.clues[0]);
      if (problem) return alert(say(...problem));
      send({ type: 'clue', text: typed.trim() });
    }
    else if ('score' in d) send({ type: 'score' });
    else if ('next' in d) send({ type: 'next' });
  }
  function landing(el) {
    const draw = () => { const s = el(); if (s) s.innerHTML = scene(0, '🎨'); };
    loadArt(draw); draw();
  }
  return { host, join, landing, hasSaved: () => !!store.get(KEY) };
})();
