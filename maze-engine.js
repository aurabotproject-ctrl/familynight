/* Coded Maze rules. No screens in here: maze.js draws them.
   Every function takes the game state S (plain data, so it can be saved) and the time now in ms. */
(function (root) {
  const W = 20, N = W * W, BAG = 5, BUMP = 5000, PICKUP_LIFE = 20000, LIGHT_TIME = 45000;
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];           // 0 up, 1 right, 2 down, 3 left
  const LETTERS = 'abcdefghijklmnopqrst';
  const rot = i => N - 1 - i;                              // the same spot in the other team's half
  const X = i => i % W, Y = i => Math.floor(i / W);
  const coord = i => LETTERS[X(i)] + (Y(i) + 1);
  const cellOf = text => { const m = /^([a-t])\.?(\d{1,2})$/.exec(text); return m && +m[2] >= 1 && +m[2] <= W ? (+m[2] - 1) * W + LETTERS.indexOf(m[1]) : null; };
  const next = (i, d) => { const x = X(i) + DX[d], y = Y(i) + DY[d]; return x < 0 || y < 0 || x >= W || y >= W ? -1 : y * W + x; };
  const dirTo = (a, b) => [0, 1, 2, 3].find(d => next(a, d) === b);
  const near = (a, b) => Math.max(Math.abs(X(a) - X(b)), Math.abs(Y(a) - Y(b)));

  /* ---------- the things in the maze ---------- */
  const TRAPS = {
    web: { icon: '🕸️', ko: '거미줄', en: 'Sticky Web', den: 'Only 1 square at a time for your next 5 moves.', dko: '다음 5번은 한 번에 1칸만!' },
    spikes: { icon: '🌵', ko: '가시', en: 'Ouchy Cactus', den: 'Ouch! Frozen for 12 seconds.', dko: '따가워! 12초 동안 꼼짝 못 해요.' },
    portal: { icon: '🌀', ko: '포탈', en: 'Boomerang Portal', den: 'Whoosh! Back to the very start.', dko: '슝! 출발점으로 돌아가요.' },
    ghost: { icon: '👻', ko: '유령', en: 'Ghost Dust', den: 'Your traveller is invisible on the TV for 60 seconds.', dko: '60초 동안 TV에서 내 말이 안 보여요.' },
    banana: { icon: '🍌', ko: '바나나', en: 'Banana Peel', den: 'Slip 3 squares backwards and land facing who-knows-where.', dko: '뒤로 3칸 미끄러지고 방향이 뒤죽박죽!' },
    mirror: { icon: '🪞', ko: '거울', en: 'Mirror Goo', den: 'Forward is back and left is right for 30 seconds.', dko: '30초 동안 앞↔뒤, 왼쪽↔오른쪽이 바뀌어요.' },
    disco: { icon: '🪩', ko: '디스코', en: 'Disco Fever', den: 'You spin to a random direction after each of your next 3 moves.', dko: '다음 3번은 움직일 때마다 빙글 돌아요.' },
    chicken: { icon: '🐔', ko: '닭', en: 'Chicken Curse', den: 'Type cluck before each of your next 3 moves.', dko: '다음 3번은 움직이기 전에 “꼬끼오”를 입력!' },
    raccoon: { icon: '🦝', ko: '너구리', en: 'Raccoon Bandit', den: 'A raccoon steals something from your backpack for the other team.', dko: '너구리가 가방 속 물건 하나를 훔쳐 상대에게 줘요.' },
    ufo: { icon: '🛸', ko: '유에프오', en: 'UFO Beam', den: 'Beamed back to somewhere you have already been.', dko: '지나온 곳 어딘가로 납치돼요.' },
    ink: { icon: '🦑', ko: '먹물', en: 'Squid Ink', den: 'Ink covers the screen around your traveller for 30 seconds.', dko: '30초 동안 내 말 주변이 새까매져요.' }
  };
  const OBSTACLES = {
    duck: { icon: '🦆', ko: '오리', en: 'Angry Duck' }, rock: { icon: '🪨', ko: '바위', en: 'Big Rock' },
    teddy: { icon: '🧸', ko: '곰인형', en: 'Giant Teddy' }, jelly: { icon: '🍮', ko: '젤리', en: 'Wobbly Jelly' },
    box: { icon: '📦', ko: '상자', en: 'Mystery Box' }
  };
  const COLOURS = {
    red: { ko: '빨강', hex: '#ff4d5e', box: '🟥' }, blue: { ko: '파랑', hex: '#3d8bff', box: '🟦' },
    green: { ko: '초록', hex: '#35d07f', box: '🟩' }, yellow: { ko: '노랑', hex: '#ffd23f', box: '🟨' },
    purple: { ko: '보라', hex: '#b56bff', box: '🟪' }
  };
  const TEAMS = [
    { id: 'pixel', en: 'Team Pixel', ko: '픽셀 팀', hex: '#37e6ff' },
    { id: 'glitch', en: 'Team Glitch', ko: '글리치 팀', hex: '#ff9a3d' }
  ];

  /* ---------- making a maze ---------- */
  const pick = (a, r) => a[Math.floor(r() * a.length)];
  const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1));[a[i], a[j]] = [a[j], a[i]]; } return a; };
  const link = (open, a, b) => { open[a] |= 1 << dirTo(a, b); open[b] |= 1 << dirTo(b, a); };
  const linked = (open, a, d) => !!(open[a] & 1 << d);

  /* Grows one team's half while mirroring every step for the other, then joins the two halves.
     Carving prefers to carry straight on, so there are long corridors for forward.5. */
  function carve(start, r) {
    const open = new Array(N).fill(0), side = new Array(N).fill(-1);
    side[start] = 0; side[rot(start)] = 1;
    const live = [{ c: start, d: 1 }];
    while (live.length) {
      const at = r() < .72 ? live.length - 1 : Math.floor(r() * live.length), { c, d } = live[at];
      const free = [0, 1, 2, 3].filter(k => { const n = next(c, k); return n >= 0 && side[n] < 0; });
      if (!free.length) { live.splice(at, 1); continue; }
      const k = free.includes(d) && r() < .68 ? d : pick(free, r), n = next(c, k);
      side[n] = 0; side[rot(n)] = 1;
      link(open, c, n); link(open, rot(c), rot(n));
      live.push({ c: n, d: k });
    }
    const bridges = [];
    for (let i = 0; i < N; i++) for (let d = 0; d < 4; d++) { const n = next(i, d); if (side[i] === 0 && n >= 0 && side[n] === 1) bridges.push([i, n]); }
    // Two joins make two ways across the middle. Pick the pair that splits furthest from home,
    // so there is a long stretch with no way round, which is where the doors go.
    const toStart = new Map();
    const trail = c => { if (!toStart.has(c)) toStart.set(c, path(open, start, c)); return toStart.get(c); };
    const scored = bridges.map(([a, b]) => {
      const one = trail(a), two = trail(rot(b));
      let own = 0; while (own < one.length && one[own] === two[own]) own++;
      return { a, b, own };
    }).sort((x, y) => y.own - x.own);
    const { a, b, own } = pick(scored.slice(0, 8), r);
    link(open, a, b); link(open, rot(a), rot(b));
    return { open, own };
  }

  /* Shortest way from one cell to another, through any doors. `shut` is a set of blocked edges. */
  function path(open, from, to, shut) {
    const prev = new Array(N).fill(-2), q = [from]; prev[from] = -1;
    for (let h = 0; h < q.length; h++) {
      const c = q[h];
      if (c === to) { const out = []; for (let k = c; k >= 0; k = prev[k]) out.unshift(k); return out; }
      for (let d = 0; d < 4; d++) {
        if (!linked(open, c, d)) continue;
        const n = next(c, d);
        if (prev[n] === -2 && !shut?.has(edge(c, n))) { prev[n] = c; q.push(n); }
      }
    }
    return null;
  }
  const edge = (a, b) => a < b ? a + '-' + b : b + '-' + a;
  function flood(open, from, shut) {
    const dist = new Array(N).fill(-1), q = [from]; dist[from] = 0;
    for (let h = 0; h < q.length; h++) for (let d = 0; d < 4; d++) {
      if (!linked(open, q[h], d)) continue;
      const n = next(q[h], d);
      if (dist[n] < 0 && !shut?.has(edge(q[h], n))) { dist[n] = dist[q[h]] + 1; q.push(n); }
    }
    return dist;
  }

  const KINDS = ['plain', 'key', 'switch', 'code', 'key'];
  const LOCK_COLOURS = ['red', 'blue', 'yellow', 'green'];
  function tryBuild(opts, r) {
    const start = (2 + Math.floor(r() * (W - 4))) * W, starts = [start, rot(start)];
    const { open, own } = carve(start, r);
    const route = path(open, starts[0], starts[1]);
    const [lo, hi] = opts.length === 'quick' ? [34, 62] : [58, 100];
    if (route.length < lo || route.length > hi) return null;
    // Doors go on the stretch of team 0's half that everyone must walk (team 1 gets the mirror images).
    const kinds = opts.length === 'quick' ? KINDS.slice(0, 4) : KINDS;
    const gap = own / (kinds.length + 1);
    if (gap < 2.6) return null;
    const doors = [];
    kinds.forEach((kind, k) => {
      const at = Math.round(gap * (k + 1)) - 1;
      doors.push({ kind, a: route[at], b: route[at + 1], k }, { kind, a: rot(route[at]), b: rot(route[at + 1]), k });
    });
    // Numbers are handed out in a muddle, so door1 need not be the first door you meet.
    const numbers = shuffle(doors.map((_, i) => i + 1), r);
    const colours = shuffle([...LOCK_COLOURS], r); let c = 0;
    doors.forEach((d, i) => Object.assign(d, { n: numbers[i], open: false, unlocked: [false, false], colour: d.kind === 'key' ? colours[c++] : null }));
    if (c > LOCK_COLOURS.length) return null;

    const shut = new Set(doors.map(d => edge(d.a, d.b)));
    const used = new Set([...starts, ...doors.flatMap(d => [d.a, d.b])]);
    const onRoute = new Set([...route, ...route.map(rot)]);
    const degree = i => [0, 1, 2, 3].filter(d => linked(open, i, d)).length;
    /* A good hiding place: a dead end reachable from `from` without passing any door. */
    const hide = from => {
      const dist = flood(open, from, shut);
      const spots = [...Array(N).keys()].filter(i => dist[i] > 0 && !used.has(i) && !used.has(rot(i)));
      const ends = spots.filter(i => degree(i) === 1 && !onRoute.has(i) && dist[i] >= 3 && dist[i] <= 16);
      const spot = ends.length ? pick(ends, r) : pick(spots.filter(i => dist[i] <= 16), r);
      if (spot !== undefined) { used.add(spot); used.add(rot(spot)); }
      return spot;
    };
    const keys = [];
    for (const d of doors.filter((d, i) => d.kind === 'key' && i % 2 === 0)) {
      const twin = doors.find(x => x !== d && x.k === d.k);
      for (const from of [d.a, d.b]) {
        const cell = hide(from);
        if (cell === undefined) return null;
        keys.push({ cell, colour: d.colour, got: [false, false] }, { cell: rot(cell), colour: twin.colour, got: [false, false] });
      }
    }
    // Obstacles sit right on the route, away from doors.
    const obstacles = [], kindsO = shuffle(Object.keys(OBSTACLES), r);
    const clear = shuffle(route.slice(3, own - 1).filter(i => !used.has(i) && !doors.some(d => near(i, d.a) < 1 || near(i, d.b) < 1)), r);
    for (let k = 0; k < (opts.length === 'quick' ? 1 : 2); k++) {
      const cell = clear.find(i => !used.has(i) && !obstacles.some(o => near(o.cell, i) < 3));
      if (cell === undefined) return null;
      used.add(cell); used.add(rot(cell));
      obstacles.push({ cell, kind: kindsO[k], team: -1 }, { cell: rot(cell), kind: kindsO[k], team: -1 });
    }
    // Dark rooms: numbered blocks over the route.
    const lights = [];
    if (opts.dark) {
      const spots = shuffle(route.slice(4, own - 2), r), boxes = [];
      const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
      const mirror = z => ({ x: W - z.x - z.w, y: W - z.y - z.h, w: z.w, h: z.h });
      const holds = (z, i) => X(i) >= z.x && X(i) < z.x + z.w && Y(i) >= z.y && Y(i) < z.y + z.h;
      for (const i of spots) {
        if (boxes.length >= (opts.length === 'quick' ? 2 : 4)) break;
        const z = { x: Math.max(0, Math.min(W - 5, X(i) - 2)), y: Math.max(0, Math.min(W - 4, Y(i) - 1)), w: 5, h: 4 };
        const m = mirror(z);
        if ([z, m].some(a => boxes.some(b => overlaps(a, b)) || starts.some(s => holds(a, s))) || overlaps(z, m)) continue;
        boxes.push(z, m);
      }
      const nums = shuffle(boxes.map((_, i) => i + 1), r);
      boxes.forEach((z, i) => lights.push({ ...z, n: nums[i], until: 0 }));
    }
    return { open, starts, route, doors, keys, obstacles, lights };
  }

  /* opts: { length: 'quick'|'full', dark, sneaky, easy, ownLocks } */
  function newGame(opts = {}, now = 0, r = Math.random) {
    opts = { length: 'full', dark: true, sneaky: false, easy: false, ownLocks: false, ...opts };
    let m = null;
    for (let i = 0; i < 4000 && !m; i++) m = tryBuild(opts, r);
    if (!m) throw new Error('No maze');
    const team = t => {
      const pos = m.starts[t];
      const seen = new Array(N).fill(0); seen[pos] = 1;
      return { pos, face: t === 0 ? 1 : 3, bag: [], seen, frozenUntil: 0, ghostUntil: 0, mirrorUntil: 0, inkUntil: 0, web: 0, disco: 0, chicken: 0, clucked: false, shutAt: 0, scanUntil: 0, scanAt: 0, bumps: 0, sprung: 0, typed: 0, cracked: 0 };
    };
    return {
      opts, open: m.open, starts: m.starts, doors: m.doors, keys: m.keys, obstacles: m.obstacles, lights: m.lights,
      traps: [], pickups: [], teams: [team(0), team(1)], pending: {}, locked: {}, winner: null, began: now, ended: 0,
      nextSpawn: now + 6000, serial: 0, events: []
    };
  }

  /* ---------- small helpers ---------- */
  const goal = (S, t) => S.starts[1 - t];
  const doorAt = (S, a, b) => S.doors.find(d => d.a === a && d.b === b || d.a === b && d.b === a);
  const unlocked = (S, d, t) => d.kind === 'plain' || (S.opts.ownLocks ? d.unlocked[t] : d.unlocked[0] || d.unlocked[1]);
  const obstacleAt = (S, i) => S.obstacles.find(o => o.cell === i);
  const trapAt = (S, i) => S.traps.filter(o => o.cell === i);
  const taken = (S, i) => S.starts.includes(i) || obstacleAt(S, i) || S.traps.some(o => o.cell === i) || S.pickups.some(o => o.cell === i)
    || S.keys.some(k => k.cell === i && !(k.got[0] && k.got[1]));
  const room = T => T.bag.length < BAG;
  function event(S, type, data) { S.events.push({ n: ++S.serial, type, ...data }); if (S.events.length > 12) S.events.shift(); }
  const colourName = c => [c, COLOURS[c].ko];
  const itemName = it => it.t === 'trap' ? [`${TRAPS[it.k].icon} ${it.k}`, `${TRAPS[it.k].icon} ${TRAPS[it.k].ko}`]
    : it.t === 'key' ? [`🔑 ${it.c} key`, `🔑 ${COLOURS[it.c].ko} 열쇠`]
      : [`${OBSTACLES[it.k].icon} ${it.k}`, `${OBSTACLES[it.k].icon} ${OBSTACLES[it.k].ko}`];

  /* Something leaving a backpack by force: keys reappear where they were found. */
  function giveUp(S, t, slot) {
    const [it] = S.teams[t].bag.splice(slot, 1);
    if (it.t === 'key' && S.keys[it.id]) S.keys[it.id].got[t] = false;
    return it;
  }

  /* ---------- puzzles ---------- */
  function puzzle(kind, easy, r) {
    if (kind === 'switch') {
      const c = shuffle(['red', 'blue', 'green', 'yellow', 'purple'], r);
      const boxes = a => a.map(x => COLOURS[x].box).join(' ');
      if (!easy && r() < .45) {
        const seq = [0, 1, 2, 3, 4].map(() => c[Math.floor(r() * 3)]);
        return { cmd: 'switch', answer: seq.join(','), flash: 4500, show: boxes(seq), en: 'MEMORY LOCK! Remember these colours, then type them back:', ko: '기억 자물쇠! 색을 외웠다가 똑같이 입력하세요:' };
      }
      const unit = easy ? pick([[c[0], c[1]], [c[0], c[1], c[2]]], r) : pick([[c[0], c[0], c[1]], [c[0], c[1], c[2]], [c[0], c[1], c[1], c[2]], [c[0], c[1], c[0], c[2]]], r);
      const run = Array.from({ length: unit.length * 2 + 3 }, (_, i) => unit[i % unit.length]);
      const shown = run.slice(0, -3);
      return { cmd: 'switch', answer: run.slice(-3).join(','), show: boxes(shown) + ' ❓❓❓', en: 'PATTERN LOCK! Type the next 3 colours:', ko: '패턴 자물쇠! 다음에 올 색 3개를 입력하세요:' };
    }
    const n = (a, b) => a + Math.floor(r() * (b - a + 1));
    let show, answer;
    const type = pick(easy ? ['add', 'step', 'count'] : ['times', 'double', 'step', 'binary', 'grow'], r);
    if (type === 'add') { const a = n(2, 12), b = n(2, 9); show = `${a} + ${b} = ?`; answer = a + b; }
    else if (type === 'count') { const k = n(4, 9), e = pick(['🐸', '🍕', '⭐', '🐙'], r); show = e.repeat(k) + ' = ?'; answer = k; }
    else if (type === 'step') { const a = n(1, 9), s = n(2, easy ? 5 : 9); show = [0, 1, 2, 3].map(i => a + s * i).join(', ') + ', ?'; answer = a + s * 4; }
    else if (type === 'times') { const a = n(3, 9), b = n(3, 9), c = n(1, 9); show = `${a} × ${b} − ${c} = ?`; answer = a * b - c; }
    else if (type === 'double') { const a = n(2, 5); show = [1, 2, 4, 8].map(k => a * k).join(', ') + ', ?'; answer = a * 16; }
    else if (type === 'grow') { const a = n(1, 6); show = [a, a + 1, a + 3, a + 6, a + 10].join(', ') + ', ?'; answer = a + 15; }
    else { const v = n(3, 15); show = `8 4 2 1\n${[8, 4, 2, 1].map(b => v & b ? 1 : 0).join(' ')} = ?`; answer = v; }
    const bin = type === 'binary';
    return { cmd: 'code', answer: String(answer), show, en: bin ? 'BINARY LOCK! Add up the numbers that have a 1 under them:' : 'NUMBER LOCK! Work it out:', ko: bin ? '이진수 자물쇠! 1이 있는 칸의 숫자를 모두 더하세요:' : '숫자 자물쇠! 답을 구하세요:' };
  }

  /* ---------- reading what was typed ---------- */
  const COLOUR_WORDS = { r: 'red', red: 'red', 빨강: 'red', 빨간: 'red', 빨: 'red', b: 'blue', blue: 'blue', 파랑: 'blue', 파란: 'blue', 파: 'blue', g: 'green', green: 'green', 초록: 'green', 초: 'green', y: 'yellow', yellow: 'yellow', 노랑: 'yellow', 노란: 'yellow', 노: 'yellow', p: 'purple', purple: 'purple', 보라: 'purple', 보: 'purple' };
  const VERBS = {
    forward: 'forward', fwd: 'forward', f: 'forward', 앞: 'forward', 앞으로: 'forward', back: 'back', backward: 'back', 뒤: 'back', 뒤로: 'back',
    left: 'left', 왼쪽: 'left', right: 'right', 오른쪽: 'right', turn: 'turn', 돌기: 'turn',
    grab: 'grab', pickup: 'grab', pick: 'grab', 줍기: 'grab', drop: 'drop', place: 'drop', 놓기: 'drop',
    unlock: 'unlock', 잠금해제: 'unlock', open: 'open', 열기: 'open', shut: 'shut', close: 'shut', 닫기: 'shut',
    turnon: 'light', light: 'light', on: 'light', 불: 'light', 불켜기: 'light', scan: 'scan', 스캔: 'scan',
    switch: 'switch', 스위치: 'switch', code: 'code', 암호: 'code', solve: 'solve', 정답: 'solve',
    defuse: 'defuse', disarm: 'defuse', 해제: 'defuse', toss: 'toss', bin: 'toss', 버리기: 'toss',
    cluck: 'cluck', 꼬끼오: 'cluck', help: 'help', 도움: 'help', 도움말: 'help'
  };
  const trapWord = w => TRAPS[w] ? w : Object.keys(TRAPS).find(k => TRAPS[k].ko === w) || null;
  const obstacleWord = w => OBSTACLES[w] ? w : Object.keys(OBSTACLES).find(k => OBSTACLES[k].ko === w) || null;
  function parse(text) {
    let s = String(text).toLowerCase().trim().replace(/。/g, '.').replace(/\s*([.,])\s*/g, '$1').replace(/\s+/g, '.').replace(/[.,!]+$/, '');
    if (!s) return null;
    // forward3 -> forward.3, but leave coordinates such as g5 alone
    s = s.replace(/^([a-z가-힣]{2,})(\d+)$/, '$1.$2');
    const parts = s.split('.'), head = parts[0], rest = parts.slice(1).join('.');
    const trap = trapWord(head);
    if (trap) return { verb: 'trap', trap, arg: rest };
    // A bare answer to a puzzle: 42, or red,green,red
    if (/^\d+$/.test(s) || s.split(',').every(w => COLOUR_WORDS[w])) return { verb: 'answer', arg: s };
    const verb = VERBS[head];
    if (!verb) return { verb: 'unknown', arg: s };
    if (verb === 'turn' && /^(light|불)/.test(rest)) return { verb: 'light', arg: rest };
    return { verb, arg: rest };
  }
  const numberIn = arg => { const m = /(\d+)$/.exec(arg); return m ? +m[1] : null; };

  /* ---------- doing what was typed ---------- */
  const DRIVER = ['forward', 'back', 'left', 'right', 'turn', 'grab', 'drop', 'unlock', 'cluck'];
  const CODER = ['open', 'shut', 'light', 'scan', 'switch', 'code', 'solve', 'answer', 'trap', 'defuse'];
  /* who: { id, team, driver, solo }. Returns lines for that player: [{ en, ko, tone, flash, show }] */
  function command(S, who, text, now, r = Math.random) {
    const out = [], say = (en, ko, tone = '', extra) => out.push({ en, ko, tone, ...extra });
    const bad = (en, ko) => (say(en, ko, 'bad'), { lines: out, ok: false });
    const done = () => ({ lines: out, ok: true });
    const c = parse(text), t = who.team, T = S.teams[t];
    if (!c) return { lines: out, ok: false };
    if (S.winner !== null) return bad('The race is over.', '경주가 끝났어요.');
    T.typed++;
    if (c.verb === 'unknown') return bad(`SYNTAX ERROR: “${c.arg}”. Type help.`, `문법 오류: “${c.arg}”. “도움”을 입력하세요.`);
    if (c.verb === 'help') { say('Open the CHEAT SHEET button for every code.', '치트시트 버튼에서 모든 코드를 볼 수 있어요.'); return done(); }
    if (!who.solo && who.driver && CODER.includes(c.verb)) return bad('ACCESS DENIED. That is a job for your coders!', '접근 거부. 그건 코더 팀원이 할 일이에요!');
    if (!who.solo && !who.driver && DRIVER.includes(c.verb)) return bad('ACCESS DENIED. Only your driver can do that!', '접근 거부. 운전자만 할 수 있어요!');

    const wait = S.locked[who.id] - now;
    if (['switch', 'code', 'solve', 'answer', 'scan', 'defuse'].includes(c.verb) && wait > 0) return bad(`Keyboard jammed for ${Math.ceil(wait / 1000)}s.`, `${Math.ceil(wait / 1000)}초 동안 키보드가 먹통이에요.`);
    if (DRIVER.includes(c.verb) && c.verb !== 'cluck' && T.frozenUntil > now) return bad(`FROZEN! ${Math.ceil((T.frozenUntil - now) / 1000)}s left.`, `꼼짝 마! ${Math.ceil((T.frozenUntil - now) / 1000)}초 남음.`);

    switch (c.verb) {
      case 'cluck':
        if (!T.chicken) { say('BAWK? Nobody cursed you. Yet.', '꼬끼오? 아직 저주에 안 걸렸어요.'); return done(); }
        T.clucked = true; say('BAWK BAWK! Now move.', '꼬꼬댁! 이제 움직여요.', 'good'); return done();
      case 'left': case 'right': case 'turn': {
        let way = c.verb === 'turn' ? (VERBS[c.arg] || c.arg) : c.verb;
        if (way === 'around' || way === 'back' || way === '뒤') way = 'around';
        if (!['left', 'right', 'around'].includes(way)) return bad('Try turn.left, turn.right or turn.around.', 'turn.left, turn.right, turn.around 중에 입력하세요.');
        if (T.mirrorUntil > now) way = { left: 'right', right: 'left' }[way] || way;
        T.face = (T.face + { left: 3, right: 1, around: 2 }[way]) % 4;
        say(`> turned ${way}`, `> ${{ left: '왼쪽', right: '오른쪽', around: '뒤' }[way]}으로 돌았어요`, 'good');
        return done();
      }
      case 'forward': case 'back': {
        let steps = c.arg === '' ? 1 : /^\d+$/.test(c.arg) ? +c.arg : 0;
        if (steps < 1 || steps > W) return bad(`How far? Try ${c.verb}.3`, `몇 칸? ${c.verb}.3 처럼 입력하세요.`);
        if (T.chicken && !T.clucked) return bad('🐔 You are a chicken! Type cluck first.', '🐔 닭이 됐어요! 먼저 “꼬끼오”를 입력하세요.');
        if (T.chicken) { T.chicken--; T.clucked = false; }
        let back = c.verb === 'back';
        if (T.mirrorUntil > now) back = !back;
        if (T.web) { T.web--; if (steps > 1) say('🕸️ Sticky! Only 1 square.', '🕸️ 끈적끈적! 1칸만.', 'bad'); steps = 1; }
        const dir = back ? (T.face + 2) % 4 : T.face;
        drive(S, t, dir, steps, now, say, r);
        if (T.disco && S.winner === null) { T.disco--; T.face = Math.floor(r() * 4); say('🪩 You spin round!', '🪩 빙글빙글!', 'bad'); }
        return done();
      }
      case 'grab': {
        const n = next(T.pos, T.face), o = n >= 0 && linked(S.open, T.pos, T.face) && obstacleAt(S, n);
        const d = n >= 0 && doorAt(S, T.pos, n);
        if (!o || d && !d.open) return bad('Nothing to grab right in front of you.', '바로 앞에 주울 것이 없어요.');
        if (!room(T)) return bad('Backpack full (5). Use toss.1 to make room.', '가방이 꽉 찼어요(5개). toss.1 로 비우세요.');
        S.obstacles.splice(S.obstacles.indexOf(o), 1); T.bag.push({ t: 'obs', k: o.kind });
        say(`Got the ${OBSTACLES[o.kind].en}! It's in your backpack.`, `${OBSTACLES[o.kind].ko} 획득! 가방에 넣었어요.`, 'good');
        event(S, 'grab', { team: t, cell: n }); return done();
      }
      case 'drop': {
        const kind = c.arg ? obstacleWord(c.arg) : null;
        const slot = T.bag.findIndex((it, i) => it.t === 'obs' && (!c.arg || it.k === kind || i + 1 === numberIn(c.arg)));
        if (slot < 0) return bad('No obstacle like that in your backpack.', '가방에 그런 장애물이 없어요.');
        const b = (T.face + 2) % 4, n = next(T.pos, b), d = n >= 0 && doorAt(S, T.pos, n);
        if (n < 0 || !linked(S.open, T.pos, b) || d && !d.open || taken(S, n) || S.teams.some(x => x.pos === n)) return bad('The space behind you is not clear.', '뒤쪽 칸이 비어 있지 않아요.');
        const [it] = T.bag.splice(slot, 1);
        S.obstacles.push({ cell: n, kind: it.k, team: t });
        say(`${OBSTACLES[it.k].en} dropped at ${coord(n)}. Sorry, other team!`, `${coord(n)}에 ${OBSTACLES[it.k].ko} 설치. 미안, 상대 팀!`, 'good');
        event(S, 'drop', { team: t, cell: n, kind: it.k }); return done();
      }
      case 'unlock': {
        const want = numberIn(c.arg);
        const here = S.doors.filter(d => d.kind === 'key' && (d.a === T.pos || d.b === T.pos) && !unlocked(S, d, t) && (!want || d.n === want));
        if (!here.length) return bad('Stand right next to a locked colour door first.', '잠긴 색깔 문 바로 옆에 서야 해요.');
        for (const d of here) {
          const slot = T.bag.findIndex(it => it.t === 'key' && it.c === d.colour);
          if (slot < 0) continue;
          T.bag.splice(slot, 1); d.unlocked[t] = true; T.cracked++;
          say(`CLICK! door${d.n} is unlocked. A coder can type open.door${d.n}`, `철컥! door${d.n} 잠금 해제. 코더가 open.door${d.n} 입력!`, 'good');
          event(S, 'unlock', { team: t, door: d.n }); return done();
        }
        return bad(`You need the ${here[0].colour} key for door${here[0].n}.`, `door${here[0].n}에는 ${COLOURS[here[0].colour].ko} 열쇠가 필요해요.`);
      }
      case 'open': case 'shut': {
        const d = S.doors.find(x => x.n === numberIn(c.arg));
        if (!d) return bad(`Which door? Try ${c.verb}.door3`, `어느 문? ${c.verb}.door3 처럼 입력하세요.`);
        if (c.verb === 'open') {
          if (d.open) return bad(`door${d.n} is already open.`, `door${d.n}은 이미 열려 있어요.`);
          if (!unlocked(S, d, t)) {
            if (d.kind === 'key') return bad(`door${d.n} is LOCKED. Your driver needs the ${d.colour} key and must type unlock.door next to it.`, `door${d.n} 잠김. 운전자가 ${COLOURS[d.colour].ko} 열쇠를 들고 문 옆에서 unlock.door 입력!`);
            return bad(`door${d.n} is LOCKED. Type scan.door${d.n} to crack it.`, `door${d.n} 잠김. scan.door${d.n} 으로 해킹하세요.`);
          }
          d.open = true; say(`door${d.n} is OPEN.`, `door${d.n} 열림.`, 'good');
        } else {
          if (!d.open) return bad(`door${d.n} is already shut.`, `door${d.n}은 이미 닫혀 있어요.`);
          if (T.shutAt > now) return bad(`Door motor cooling down: ${Math.ceil((T.shutAt - now) / 1000)}s.`, `문 모터 식히는 중: ${Math.ceil((T.shutAt - now) / 1000)}초.`);
          d.open = false; T.shutAt = now + 20000; say(`SLAM! door${d.n} is shut.`, `쾅! door${d.n} 닫힘.`, 'good');
        }
        event(S, c.verb, { team: t, door: d.n }); return done();
      }
      case 'light': {
        const z = S.lights.find(x => x.n === numberIn(c.arg));
        if (!z) return bad(S.lights.length ? 'Which light? Try turn.light3' : 'No dark rooms in this maze.', S.lights.length ? '어느 전등? turn.light3 처럼 입력하세요.' : '이 미로에는 어두운 방이 없어요.');
        z.until = now + LIGHT_TIME; say(`light${z.n} ON for ${LIGHT_TIME / 1000} seconds.`, `light${z.n} ${LIGHT_TIME / 1000}초 동안 켜짐.`, 'good');
        event(S, 'light', { team: t, light: z.n }); return done();
      }
      case 'scan': {
        if (/^(trap|함정)/.test(c.arg)) {
          if (!S.opts.sneaky) return bad('Every trap is already on the TV.', '모든 함정이 TV에 보여요.');
          if (T.scanAt > now) return bad(`Scanner recharging: ${Math.ceil((T.scanAt - now) / 1000)}s.`, `스캐너 충전 중: ${Math.ceil((T.scanAt - now) / 1000)}초.`);
          T.scanAt = now + 20000; T.scanUntil = now + 8000;
          const found = S.traps.filter(x => x.team !== t && near(x.cell, T.pos) <= 4);
          if (!found.length) say('Scan clean. No traps within 4 squares.', '4칸 안에 함정 없음.', 'good');
          else found.forEach(x => say(`⚠ TRAP at ${coord(x.cell)}. defuse.${coord(x.cell)}`, `⚠ ${coord(x.cell)}에 함정. defuse.${coord(x.cell)}`, 'bad'));
          return done();
        }
        const d = S.doors.find(x => x.n === numberIn(c.arg));
        if (!d) return bad('Scan what? Try scan.door3', '무엇을 스캔? scan.door3 처럼 입력하세요.');
        if (unlocked(S, d, t)) return bad(`door${d.n} is not locked. Just open.door${d.n}`, `door${d.n}은 잠겨 있지 않아요. open.door${d.n}`);
        if (d.kind === 'key') return bad(`door${d.n} has a ${d.colour} keyhole. Find the ${d.colour} key!`, `door${d.n}은 ${COLOURS[d.colour].ko} 열쇠 구멍. ${COLOURS[d.colour].ko} 열쇠를 찾으세요!`);
        d.puz = d.puz || [null, null];
        const p = d.puz[t] = d.puz[t] && !d.puz[t].flash ? d.puz[t] : puzzle(d.kind, S.opts.easy, r);
        S.pending[who.id] = { door: d.n };
        show(say, p, `door${d.n}`);
        return done();
      }
      case 'defuse': {
        const cell = cellOf(c.arg);
        if (cell === null) return bad('Which square? Try defuse.g5', '어느 칸? defuse.g5 처럼 입력하세요.');
        const trap = trapAt(S, cell).find(x => x.team !== t);
        if (!trap) return bad(`No enemy trap on ${c.arg}.`, `${c.arg}에는 상대 함정이 없어요.`);
        const p = puzzle(r() < .5 ? 'switch' : 'code', S.opts.easy, r);
        S.pending[who.id] = { cell, puz: p };
        show(say, p, `${TRAPS[trap.k].icon} ${coord(cell)}`);
        return done();
      }
      case 'switch': case 'code': case 'solve': case 'answer': {
        const job = S.pending[who.id];
        if (!job) return bad('Nothing to solve. First scan.door3 or defuse.g5', '풀 문제가 없어요. 먼저 scan.door3 또는 defuse.g5');
        const door = job.door && S.doors.find(d => d.n === job.door);
        if (door && unlocked(S, door, t)) { delete S.pending[who.id]; return bad(`door${door.n} is already unlocked.`, `door${door.n}은 이미 열 수 있어요.`); }
        if (!door && !trapAt(S, job.cell).some(x => x.team !== t)) { delete S.pending[who.id]; return bad('That trap is gone already.', '그 함정은 이미 없어요.'); }
        const p = door ? door.puz[t] : job.puz;
        const given = c.arg.split(',').map(w => COLOUR_WORDS[w] || w).join(',');
        if (given !== p.answer) {
          S.locked[who.id] = now + 4000; delete S.pending[who.id];
          if (door) door.puz[t] = null;
          return bad('✖ WRONG. Keyboard jammed 4s. Scan again for a new lock.', '✖ 틀렸어요. 4초간 먹통. 다시 스캔하면 새 문제!');
        }
        delete S.pending[who.id];
        if (door) {
          door.unlocked[t] = true; T.cracked++;
          say(`✔ CRACKED! door${door.n} unlocked. Now open.door${door.n}`, `✔ 해킹 성공! door${door.n} 잠금 해제. 이제 open.door${door.n}`, 'good');
          event(S, 'unlock', { team: t, door: door.n });
        } else {
          S.traps = S.traps.filter(x => !(x.cell === job.cell && x.team !== t));
          say(`✔ Trap on ${coord(job.cell)} deleted.`, `✔ ${coord(job.cell)}의 함정 삭제 완료.`, 'good');
          event(S, 'defuse', { team: t, cell: job.cell });
        }
        return done();
      }
      case 'trap': {
        const slot = T.bag.findIndex(it => it.t === 'trap' && it.k === c.trap);
        if (slot < 0) return bad(`No ${c.trap} trap in your backpack.`, `가방에 ${TRAPS[c.trap].ko} 함정이 없어요.`);
        const cell = cellOf(c.arg);
        if (cell === null) return bad(`Where? Try ${c.trap}.g5 (letter a–t, number 1–20)`, `어디에? ${c.trap}.g5 처럼 (문자 a–t, 숫자 1–20)`);
        if (near(cell, S.teams[1 - t].pos) < 2) return bad('Too close to the other traveller!', '상대 말과 너무 가까워요!');
        if (taken(S, cell)) return bad(`${coord(cell)} is not free.`, `${coord(cell)}은 비어 있지 않아요.`);
        T.bag.splice(slot, 1); S.traps.push({ cell, k: c.trap, team: t, at: now });
        say(`${TRAPS[c.trap].icon} ${TRAPS[c.trap].en} armed at ${coord(cell)}. Hehehe.`, `${TRAPS[c.trap].icon} ${coord(cell)}에 ${TRAPS[c.trap].ko} 함정 설치. 히히.`, 'good');
        event(S, 'place', { team: t, cell, kind: c.trap }); return done();
      }
      case 'toss': {
        const slot = (numberIn(c.arg) || 0) - 1;
        if (!T.bag[slot]) return bad('Which slot? Try toss.1', '몇 번 칸? toss.1 처럼 입력하세요.');
        const name = itemName(giveUp(S, t, slot));
        say(`Threw away ${name[0]}.`, `${name[1]} 버림.`); return done();
      }
    }
    return bad('SYNTAX ERROR. Type help.', '문법 오류. “도움”을 입력하세요.');
  }
  function show(say, p, label) {
    say(`[${label}] ${p.en}`, `[${label}] ${p.ko}`, 'puz');
    say(p.show, p.show, 'puz big', p.flash ? { flash: p.flash } : undefined);
    const eg = p.cmd === 'switch' ? 'switch.red,green,red' : 'code.42';
    say(`Answer like ${eg}`, `답 입력: ${eg}`, 'dim');
  }

  /* Walking, one square at a time, until done, bumped or trapped. */
  function drive(S, t, dir, steps, now, say, r) {
    const T = S.teams[t];
    let walked = 0;
    for (; walked < steps; walked++) {
      const n = next(T.pos, dir), d = n >= 0 && doorAt(S, T.pos, n), o = n >= 0 && obstacleAt(S, n);
      const why = n < 0 || !linked(S.open, T.pos, dir) ? ['a wall', '벽']
        : d && !d.open ? [`door${d.n}`, `door${d.n}`]
          : o && o.team !== t ? [`the ${OBSTACLES[o.kind].en}`, OBSTACLES[o.kind].ko] : null;
      if (why) {
        const extra = steps - walked, ms = extra * BUMP;
        T.frozenUntil = now + ms; T.bumps++;
        say(`💥 BONK into ${why[0]}! ${extra} extra, wait ${ms / 1000}s.`, `💥 ${why[1]}에 쿵! ${extra}칸 초과, ${ms / 1000}초 대기.`, 'bad');
        event(S, 'bump', { team: t, cell: T.pos, secs: ms / 1000 });
        return;
      }
      T.pos = n; T.seen[n] = 1;
      collect(S, t, say);
      if (n === goal(S, t)) {
        S.winner = t; S.ended = now;
        say('🏁 YOU ESCAPED THE MAZE!!', '🏁 미로 탈출 성공!!', 'good');
        event(S, 'win', { team: t }); return;
      }
      const trap = trapAt(S, n).find(x => x.team !== t);
      if (trap) return spring(S, t, trap, dir, now, say, r);
    }
    say(`> moved ${walked}`, `> ${walked}칸 이동`, 'good');
  }

  function collect(S, t, say) {
    const T = S.teams[t];
    S.keys.forEach((k, id) => {
      if (k.cell !== T.pos || k.got[t] || T.bag.some(it => it.t === 'key' && it.c === k.colour)) return;
      if (!S.doors.some(d => d.colour === k.colour && !unlocked(S, d, t))) return;
      if (!room(T)) return say(`A ${k.colour} key! But your backpack is full. toss something.`, `${COLOURS[k.colour].ko} 열쇠! 그런데 가방이 꽉 찼어요. toss 하세요.`, 'bad');
      k.got[t] = true; T.bag.push({ t: 'key', c: k.colour, id });
      say(`🔑 Picked up the ${k.colour} key!`, `🔑 ${COLOURS[k.colour].ko} 열쇠 획득!`, 'good');
      event(S, 'key', { team: t, colour: k.colour });
    });
    const at = S.pickups.findIndex(p => p.cell === T.pos);
    if (at >= 0 && room(T)) {
      const [p] = S.pickups.splice(at, 1);
      T.bag.push({ t: 'trap', k: p.k });
      say(`🎒 Got a ${p.k} trap! Coders: ${p.k}.g5`, `🎒 ${TRAPS[p.k].ko} 함정 획득! 코더: ${p.k}.g5`, 'good');
      event(S, 'pickup', { team: t, kind: p.k });
    }
  }

  function spring(S, t, trap, dir, now, say, r) {
    const T = S.teams[t], k = trap.k, info = TRAPS[k];
    S.traps.splice(S.traps.indexOf(trap), 1);
    T.sprung++;
    say(`${info.icon} TRAPPED! ${info.en}: ${info.den}`, `${info.icon} 함정! ${info.ko}: ${info.dko}`, 'bad');
    const cell = T.pos;
    if (k === 'web') T.web = 5;
    if (k === 'spikes') T.frozenUntil = now + 12000;
    if (k === 'portal') { T.pos = S.starts[t]; T.face = t === 0 ? 1 : 3; }
    if (k === 'ghost') T.ghostUntil = now + 60000;
    if (k === 'mirror') T.mirrorUntil = now + 30000;
    if (k === 'disco') T.disco = 3;
    if (k === 'chicken') { T.chicken = 3; T.clucked = false; }
    if (k === 'ink') T.inkUntil = now + 30000;
    if (k === 'banana') {
      const back = (dir + 2) % 4;
      for (let i = 0; i < 3; i++) {
        const n = next(T.pos, back), d = n >= 0 && doorAt(S, T.pos, n);
        if (n < 0 || !linked(S.open, T.pos, back) || d && !d.open || obstacleAt(S, n)) break;
        T.pos = n;
      }
      T.face = Math.floor(r() * 4);
    }
    if (k === 'raccoon') {
      if (!T.bag.length) say('…but your backpack was empty. Silly raccoon.', '…그런데 가방이 비었네요. 바보 너구리.', 'good');
      else {
        const it = giveUp(S, t, Math.floor(r() * T.bag.length)), other = S.teams[1 - t], name = itemName(it);
        // Keys stay where they were found; only other things change hands.
        if (it.t !== 'key' && room(other)) other.bag.push(it);
        say(`The raccoon took your ${name[0]}!`, `너구리가 ${name[1]}을(를) 가져갔어요!`, 'bad');
      }
    }
    if (k === 'ufo') {
      const home = flood(S.open, goal(S, t));
      const been = T.seen.map((v, i) => v && home[i] > home[T.pos] && !obstacleAt(S, i) ? i : -1).filter(i => i >= 0);
      T.pos = been.length ? pick(been, r) : S.starts[t];
    }
    event(S, 'trap', { team: t, cell, kind: k, by: trap.team });
  }

  /* ---------- the clock: trap pickups appear and vanish ---------- */
  function tick(S, now, r = Math.random) {
    if (S.winner !== null) return false;
    let changed = false;
    const kept = S.pickups.filter(p => p.until > now);
    if (kept.length !== S.pickups.length) { S.pickups = kept; changed = true; }
    if (now >= S.nextSpawn) {
      S.nextSpawn = now + 9000;
      // One near each traveller, the same kind for both, so it is fair.
      const k = pick(Object.keys(TRAPS), r);
      const shut = new Set(S.doors.filter(d => !d.open).map(d => edge(d.a, d.b)));
      for (const T of S.teams) {
        const dist = flood(S.open, T.pos, shut);
        const free = i => !taken(S, i) && !S.teams.some(x => near(x.pos, i) === 0);
        let spots = [...Array(N).keys()].filter(i => dist[i] >= 2 && dist[i] <= 9 && free(i));
        if (!spots.length) spots = [...Array(N).keys()].filter(i => dist[i] >= 1 && free(i));
        if (spots.length) { S.pickups.push({ cell: pick(spots, r), k, until: now + PICKUP_LIFE }); changed = true; }
      }
      if (changed) event(S, 'spawn', { kind: k });
    }
    return changed;
  }

  const api = { W, BAG, BUMP, PICKUP_LIFE, LIGHT_TIME, LETTERS, TRAPS, OBSTACLES, COLOURS, TEAMS, newGame, command, tick, parse, puzzle, path, flood, edge, next, linked, coord, cellOf, rot, goal, unlocked, doorAt, near };
  if (typeof module !== 'undefined') module.exports = api; else root.MazeEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
