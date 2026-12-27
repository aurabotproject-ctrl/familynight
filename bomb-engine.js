/* Bomb Squad rules: makes the bombs and judges every move. No screen code here.
   The puzzle rules follow the Keep Talking and Nobody Explodes manual (version 1). */
(function (root) {
  const rnd = n => Math.floor(Math.random() * n);
  const any = a => a[rnd(a.length)];
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const range = n => [...Array(n).keys()];

  const TYPES = ['wires', 'button', 'keypad', 'simon', 'memory', 'venn', 'maze'];
  const LEVELS = { easy: { count: 3 }, normal: { count: 4 }, hard: { count: 5 } };

  /* ---------- the bomb case ---------- */
  const INDICATORS = ['SND', 'CLR', 'CAR', 'IND', 'FRQ', 'SIG', 'NSA', 'MSA', 'TRN', 'BOB', 'FRK'];
  const PORTS = ['DVI-D', 'Parallel', 'PS/2', 'RJ-45', 'Serial', 'Stereo RCA'];
  function casing() {
    const letters = 'ABCDEFGHJKLMNPQRSTUVWXZ', digits = '0123456789';
    // Half the serial numbers have a vowel, so both Simon tables get used.
    const vowel = Math.random() < .5;
    const consonants = letters.replace(/[AEIOU]/g, '');
    const s = [any(consonants), any(consonants + digits), any(digits), any(consonants), any(consonants), any(digits)];
    if (vowel) s[any([0, 3, 4])] = any('AEU');
    return {
      serial: s.join(''),
      batteries: shuffle(['AA', 'AA', 'AA', 'D', 'D']).slice(0, rnd(5)),
      indicators: shuffle(INDICATORS).slice(0, rnd(3)).map(label => ({ label, lit: Math.random() < .6 })),
      ports: shuffle(PORTS).slice(0, rnd(3))
    };
  }
  const lastDigit = c => +c.serial[c.serial.length - 1];
  const hasVowel = c => /[AEIOU]/.test(c.serial);
  const lit = (c, label) => c.indicators.some(i => i.lit && i.label === label);

  /* ---------- wires ---------- */
  const WIRE_COLORS = ['red', 'white', 'blue', 'black', 'yellow'];
  function wireAnswer(w, c) {
    const n = k => w.filter(x => x === k).length, last = w.length - 1, odd = lastDigit(c) % 2 === 1;
    if (w.length === 3) return !n('red') ? 1 : w[last] === 'white' ? last : n('blue') > 1 ? w.lastIndexOf('blue') : last;
    if (w.length === 4) return n('red') > 1 && odd ? w.lastIndexOf('red') : w[last] === 'yellow' && !n('red') ? 0 : n('blue') === 1 ? 0 : n('yellow') > 1 ? last : 1;
    if (w.length === 5) return w[last] === 'black' && odd ? 3 : n('red') === 1 && n('yellow') > 1 ? 0 : !n('black') ? 1 : 0;
    return !n('yellow') && odd ? 2 : n('yellow') === 1 && n('white') > 1 ? 3 : !n('red') ? last : 3;
  }

  /* ---------- the button ---------- */
  const BUTTON_COLORS = ['blue', 'white', 'yellow', 'red', 'black'], LABELS = ['Abort', 'Detonate', 'Hold', 'Press'], STRIPS = ['blue', 'white', 'yellow', 'red'];
  function buttonTaps(m, c) {
    const bat = c.batteries.length;
    if (m.color === 'blue' && m.label === 'Abort') return false;
    if (bat > 1 && m.label === 'Detonate') return true;
    if (m.color === 'white' && lit(c, 'CAR')) return false;
    if (bat > 2 && lit(c, 'FRK')) return true;
    if (m.color === 'yellow') return false;
    if (m.color === 'red' && m.label === 'Hold') return true;
    return false;
  }
  const releaseDigit = strip => ({ blue: 4, white: 1, yellow: 5 })[strip] || 1;

  /* ---------- keypads ---------- */
  const COLUMNS = [
    ['Ϙ', 'Ѧ', 'λ', 'Ϟ', 'Ѭ', '☆', 'Ͽ'],
    ['Ѯ', 'Ϙ', 'Ͽ', 'Ҩ', '★', '☆', '¿'],
    ['©', 'Ѱ', 'Ҩ', 'Җ', 'Ӭ', 'λ', '★'],
    ['Ω', '¶', 'Ѣ', 'Ѭ', 'Җ', '¿', '☺'],
    ['♫', '☺', 'Ѣ', 'Ͼ', '¶', 'Ѯ', 'ζ'],
    ['Ω', 'Ӭ', '≠', 'æ', 'Ѱ', '§', '♫']
  ];
  const columnsWith = four => COLUMNS.filter(col => four.every(s => col.includes(s)));
  function keypad() {
    for (;;) {
      const col = any(COLUMNS), four = shuffle(col).slice(0, 4);
      if (columnsWith(four).length === 1) return { keys: four, order: col.filter(s => four.includes(s)), done: [] };
    }
  }

  /* ---------- Simon says ---------- */
  const SIMON_COLORS = ['red', 'blue', 'green', 'yellow'];
  // Read as: flash red, blue, green, yellow -> press this. Rows are 0, 1 and 2 strikes.
  const SIMON = {
    vowel: [['blue', 'red', 'yellow', 'green'], ['yellow', 'green', 'blue', 'red'], ['green', 'red', 'yellow', 'blue']],
    none: [['blue', 'yellow', 'green', 'red'], ['red', 'blue', 'yellow', 'green'], ['yellow', 'green', 'blue', 'red']]
  };
  const simonAnswer = (flash, c, strikes) => SIMON[hasVowel(c) ? 'vowel' : 'none'][Math.min(2, strikes)][SIMON_COLORS.indexOf(flash)];

  /* ---------- memory ---------- */
  const memoryStage = () => ({ show: 1 + rnd(4), labels: shuffle([1, 2, 3, 4]) });
  /* What to press: the position, 0 to 3. past = what was pressed in earlier stages. */
  function memoryAnswer(stage, show, labels, past) {
    const label = x => labels.indexOf(x), pos = s => past[s - 1].pos, same = s => label(past[s - 1].label);
    const table = [
      [() => 1, () => 1, () => 2, () => 3],
      [() => label(4), () => pos(1), () => 0, () => pos(1)],
      [() => same(2), () => same(1), () => 2, () => label(4)],
      [() => pos(1), () => 0, () => pos(2), () => pos(2)],
      [() => same(1), () => same(2), () => same(4), () => same(3)]
    ];
    return table[stage][show - 1]();
  }

  /* ---------- complicated wires ---------- */
  // C cut, D don't, S serial ends even, P has a parallel port, B two or more batteries.
  // Index = red*8 + blue*4 + star*2 + led.
  const VENN = ['C', 'D', 'C', 'B', 'S', 'P', 'D', 'P', 'S', 'B', 'C', 'B', 'S', 'S', 'P', 'D'];
  const vennIndex = w => (w.red ? 8 : 0) + (w.blue ? 4 : 0) + (w.star ? 2 : 0) + (w.led ? 1 : 0);
  function vennCut(w, c) {
    const k = VENN[vennIndex(w)];
    return k === 'C' || (k === 'S' && lastDigit(c) % 2 === 0) || (k === 'P' && c.ports.includes('Parallel')) || (k === 'B' && c.batteries.length >= 2);
  }

  /* ---------- mazes ---------- */
  const N = 6;
  // Two ring markers name each maze. [column, row], counted from the top left.
  const RINGS = [[[0, 1], [5, 2]], [[4, 1], [1, 3]], [[3, 3], [5, 3]], [[0, 0], [0, 3]], [[4, 2], [3, 5]], [[4, 0], [2, 4]], [[1, 0], [1, 5]], [[3, 0], [2, 3]], [[2, 1], [0, 4]]];
  const DIRS = { up: [0, -1, 1], right: [1, 0, 2], down: [0, 1, 4], left: [-1, 0, 8] };
  const BACK = { up: 'down', down: 'up', left: 'right', right: 'left' };
  /* The same nine mazes on every device: a fixed seed drives the carving. Each cell holds its open sides. */
  function carve(seed) {
    let s = seed;
    const next = n => (s = (s * 48271) % 2147483647) % n;
    const open = Array(N * N).fill(0), seen = new Set([0]), stack = [0];
    while (stack.length) {
      const at = stack[stack.length - 1], x = at % N, y = (at / N) | 0;
      const ways = Object.entries(DIRS).filter(([, [dx, dy]]) => x + dx >= 0 && x + dx < N && y + dy >= 0 && y + dy < N && !seen.has(at + dx + dy * N));
      if (!ways.length) { stack.pop(); continue; }
      const [name, [dx, dy, bit]] = ways[next(ways.length)], to = at + dx + dy * N;
      open[at] |= bit; open[to] |= DIRS[BACK[name]][2];
      seen.add(to); stack.push(to);
    }
    return open;
  }
  const MAZES = RINGS.map((rings, i) => ({ rings, open: carve(9173 + i * 7919) }));
  function mazeStep(maze, at, dir) {
    const [dx, dy, bit] = DIRS[dir];
    return MAZES[maze].open[at] & bit ? at + dx + dy * N : null;
  }
  /* Shortest route, used by the tests and to pick a start far from the goal. */
  function mazePath(maze, from, to) {
    const queue = [[from, []]], seen = new Set([from]);
    while (queue.length) {
      const [at, path] = queue.shift();
      if (at === to) return path;
      for (const d in DIRS) { const n = mazeStep(maze, at, d); if (n !== null && !seen.has(n)) { seen.add(n); queue.push([n, [...path, d]]); } }
    }
    return [];
  }

  /* ---------- building a bomb ---------- */
  function module(type, c, level) {
    const easy = level === 'easy', hard = level === 'hard';
    const m = { type, solved: false };
    if (type === 'wires') {
      const n = easy ? 3 + rnd(2) : hard ? 4 + rnd(3) : 3 + rnd(3);
      Object.assign(m, { wires: range(n).map(() => any(WIRE_COLORS)), cut: [] });
    }
    if (type === 'button') Object.assign(m, { color: any(BUTTON_COLORS), label: any(LABELS), strip: any(STRIPS) });
    if (type === 'keypad') Object.assign(m, keypad());
    if (type === 'simon') Object.assign(m, { seq: range(easy ? 3 : hard ? 5 : 4).map(() => any(SIMON_COLORS)), stage: 1, step: 0 });
    if (type === 'memory') Object.assign(m, { stages: easy ? 3 : 5, stage: 0, past: [], ...memoryStage() });
    if (type === 'venn') {
      const n = easy ? 4 : hard ? 6 : 5;
      do m.wires = range(n).map(() => ({ red: Math.random() < .4, blue: Math.random() < .4, star: Math.random() < .4, led: Math.random() < .4 }));
      while (!m.wires.some(w => vennCut(w, c)));
      m.cut = [];
    }
    if (type === 'maze') {
      const maze = rnd(MAZES.length), want = easy ? 4 : hard ? 9 : 6;
      let at, goal;
      do { at = rnd(N * N); goal = rnd(N * N); } while (mazePath(maze, at, goal).length < want);
      Object.assign(m, { maze, at, goal });
    }
    return m;
  }
  /* The list of puzzle kinds. Both teams in a pair of turns get the same list. */
  function pickTypes(level, on, want = LEVELS[level].count) {
    const kinds = TYPES.filter(t => on.includes(t)), list = [];
    while (list.length < want) list.push(...shuffle(kinds).slice(0, want - list.length));
    return list;
  }
  function makeBomb(types, level) {
    const c = casing();
    return { case: c, modules: types.map(t => module(t, c, level)) };
  }

  /* ---------- the climb, for a squad of 2 or 3 ---------- */
  const LADDER = [['easy', 2], ['easy', 3], ['normal', 3], ['normal', 4], ['hard', 4], ['hard', 5]];
  /* What level n is like. secs is the timer at the start; past the top of the ladder it shrinks by 30s a level. */
  function climb(n, secs) {
    const [level, count] = LADDER[Math.min(n, LADDER.length) - 1], over = Math.max(0, n - LADDER.length);
    return { level, count: over >= 3 ? 6 : count, secs: Math.max(120, secs - 30 * over) };
  }

  /* ---------- judging a move ----------
     Changes the module and answers 'solved', 'strike', 'ok' or null (move ignored). */
  function play(bomb, i, move, strikes) {
    const m = bomb.modules[i], c = bomb.case;
    if (!m || m.solved || !move) return null;
    const solved = () => { m.solved = true; return 'solved'; };
    if (m.type === 'wires') {
      const k = move.i;
      if (!(k >= 0 && k < m.wires.length) || m.cut.includes(k)) return null;
      m.cut.push(k);
      return k === wireAnswer(m.wires, c) ? solved() : 'strike';
    }
    if (m.type === 'button') {
      if (move.tap) return buttonTaps(m, c) ? solved() : 'strike';
      if (typeof move.clock !== 'string') return null;
      if (buttonTaps(m, c)) return 'strike';
      return move.clock.includes(String(releaseDigit(m.strip))) ? solved() : 'strike';
    }
    if (m.type === 'keypad') {
      if (!m.keys.includes(move.k) || m.done.includes(move.k)) return null;
      if (m.order[m.done.length] !== move.k) return 'strike';
      m.done.push(move.k);
      return m.done.length === 4 ? solved() : 'ok';
    }
    if (m.type === 'simon') {
      if (!SIMON_COLORS.includes(move.c)) return null;
      if (move.c !== simonAnswer(m.seq[m.step], c, strikes)) { m.step = 0; return 'strike'; }
      if (++m.step < m.stage) return 'ok';
      m.step = 0;
      return ++m.stage > m.seq.length ? solved() : 'ok';
    }
    if (m.type === 'memory') {
      // The stage number stops a double tap from being judged against the next screen.
      if (!(move.p >= 0 && move.p < 4) || move.s !== m.stage) return null;
      if (move.p !== memoryAnswer(m.stage, m.show, m.labels, m.past)) { Object.assign(m, { stage: 0, past: [] }, memoryStage()); return 'strike'; }
      m.past.push({ pos: move.p, label: m.labels[move.p] });
      if (++m.stage >= m.stages) return solved();
      Object.assign(m, memoryStage());
      return 'ok';
    }
    if (m.type === 'venn') {
      const k = move.i;
      if (!(k >= 0 && k < m.wires.length) || m.cut.includes(k)) return null;
      m.cut.push(k);
      const good = vennCut(m.wires[k], c);
      if (m.wires.every((w, j) => !vennCut(w, c) || m.cut.includes(j))) { m.solved = true; return good ? 'solved' : 'strike'; }
      return good ? 'ok' : 'strike';
    }
    if (m.type === 'maze') {
      if (!DIRS[move.d]) return null;
      const to = mazeStep(m.maze, m.at, move.d);
      if (to === null) return 'strike';
      m.at = to;
      return to === m.goal ? solved() : 'ok';
    }
    return null;
  }

  const api = { TYPES, LEVELS, INDICATORS, PORTS, WIRE_COLORS, COLUMNS, SIMON, SIMON_COLORS, VENN, MAZES, N, DIRS, makeBomb, pickTypes, climb, play, wireAnswer, buttonTaps, releaseDigit, columnsWith, simonAnswer, memoryAnswer, vennCut, mazePath, mazeStep, hasVowel };
  root.BombEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
