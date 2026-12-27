/* Block Rush rules, with no screen code, so they can be tested on their own.
   Two boards. Each dropper has their own falling piece; falling pieces pass through each other.
   A full row stays where it is until the team's pusher types its colours, which shoves it
   to the bottom of the other team's board. */
(function (root) {
  const H = 20, LOCK = 500, SPAWN = 400, MAX_RESETS = 10, MISS = 1000;
  /* [start gap, fastest gap] in ms per row; the gap shrinks by 50 every 30 seconds. */
  const SPEEDS = { chill: [1100, 400], normal: [850, 260], fast: [600, 170] };
  const SHAPES = {
    I: ['1111'], O: ['11', '11'], T: ['010', '111'], S: ['011', '110'], Z: ['110', '011'], J: ['100', '111'], L: ['001', '111']
  };
  const turn = m => [...m[0]].map((_, x) => m.map((row, y) => m[m.length - 1 - y][x]).join(''));
  const ROT = Object.fromEntries(Object.entries(SHAPES).map(([k, m]) => {
    const list = [m]; while (list.length < 4) list.push(turn(list[list.length - 1]));
    return [k, list.map(r => r.flatMap((row, y) => [...row].flatMap((c, x) => c === '1' ? [[x, y]] : [])))];
  }));

  const random = n => root.crypto.getRandomValues(new Uint32Array(1))[0] % n;
  const cells = (p, r = p.r, x = p.x, y = p.y) => ROT[p.t][r].map(([cx, cy]) => [x + cx, y + cy]);
  const fits = (S, T, p, r = p.r, x = p.x, y = p.y) => cells(p, r, x, y).every(([cx, cy]) => cx >= 0 && cx < S.W && cy >= 0 && cy < H && T.board[cy * S.W + cx] === null);
  const fullRows = (S, T) => [...Array(H).keys()].filter(y => T.board.slice(y * S.W, (y + 1) * S.W).every(c => c !== null));
  const widthFor = sizes => 8 + 2 * Math.max(1, Math.min(3, Math.max(...sizes) - 1));

  function bagPiece(P, rnd) {
    if (!P.bag.length) {
      P.bag = Object.keys(SHAPES);
      for (let i = P.bag.length - 1; i > 0; i--) { const j = rnd(i + 1); [P.bag[i], P.bag[j]] = [P.bag[j], P.bag[i]]; }
    }
    return P.bag.pop();
  }

  /* list: [{ id, team: 0|1, role: 'drop'|'push', color }] */
  function start(list, opts = {}, rnd = random) {
    const W = widthFor([0, 1].map(t => list.filter(p => p.team === t).length));
    const S = { W, H, time: 0, speed: SPEEDS[opts.speed] ? opts.speed : 'normal', over: false, winner: null, players: {}, events: [],
      teams: [0, 1].map(() => ({ board: Array(W * H).fill(null), sel: H - 1, version: 0, typed: [], lockedUntil: 0, pushed: 0, out: false, full: [] })) };
    for (const p of list) {
      const P = S.players[p.id] = { team: p.team, role: p.role, color: p.color, bag: [], piece: null, next: null, wait: 0 };
      if (P.role === 'drop') P.next = bagPiece(P, rnd);
    }
    return S;
  }

  const gap = S => { const [a, b] = SPEEDS[S.speed]; return Math.max(b, a - Math.floor(S.time / 30000) * 50); };
  const droppers = (S, t) => Object.values(S.players).filter(P => P.team === t && P.role === 'drop');
  const event = (S, type, team, extra) => S.events.push({ type, team, ...extra });

  function spawn(S, t, P, i, n, rnd) {
    const T = S.teams[t], type = P.next, width = SHAPES[type][0].length;
    P.next = bagPiece(P, rnd);
    const p = { t: type, r: 0, x: Math.max(0, Math.min(S.W - width, Math.floor(S.W * (i + .5) / n - width / 2))), y: 0, fall: 0, lock: 0, resets: 0 };
    // A blocked doorway: try the other columns before giving up.
    if (!fits(S, T, p)) {
      const free = [...Array(S.W - width + 1).keys()].sort((a, b) => Math.abs(a - p.x) - Math.abs(b - p.x)).find(x => fits(S, T, p, 0, x, 0));
      if (free === undefined) { T.out = true; return; }
      p.x = free;
    }
    P.piece = p;
  }

  /* Stick landed pieces to the stack. Squares already filled keep their colour (first come, first served);
     squares claimed by two pieces in the same instant get one of those colours at random. Any piece still
     in the air that was passing through the new squares sticks too. */
  function land(S, t, landing, rnd) {
    const T = S.teams[t], before = T.full.length;
    T.version++;
    let batch = landing;
    while (batch.length) {
      const claims = new Map();
      for (const P of batch) {
        for (const [x, y] of cells(P.piece)) {
          const k = y * S.W + x;
          if (T.board[k] === null) claims.set(k, [...(claims.get(k) || []), P.color]);
        }
        P.piece = null; P.wait = SPAWN;
      }
      for (const [k, colors] of claims) T.board[k] = colors[colors.length > 1 ? rnd(colors.length) : 0];
      batch = droppers(S, t).filter(P => P.piece && !fits(S, T, P.piece));
    }
    event(S, 'land', t);
    T.full = fullRows(S, T);
    if (T.full.length > before) event(S, 'row', t, { count: T.full.length - before });
  }

  /* After the stack moves, lift falling pieces clear of it. */
  function lift(S, t) {
    const T = S.teams[t];
    for (const P of droppers(S, t)) {
      const p = P.piece;
      if (!p) continue;
      let y = p.y;
      while (y >= 0 && !fits(S, T, p, p.r, p.x, y)) y--;
      if (y < 0) { P.piece = null; P.wait = SPAWN; } else p.y = y;
    }
  }

  function step(S, dt, rnd = random) {
    if (S.over) return;
    S.time += dt;
    const g = gap(S);
    for (const t of [0, 1]) {
      const T = S.teams[t], list = droppers(S, t), landing = [];
      list.forEach((P, i) => {
        if (T.out) return;
        if (!P.piece) { P.wait -= dt; if (P.wait <= 0) spawn(S, t, P, i, list.length, rnd); return; }
        const p = P.piece;
        if (fits(S, T, p, p.r, p.x, p.y + 1)) {
          p.lock = 0; p.fall += dt;
          while (p.fall >= g && fits(S, T, p, p.r, p.x, p.y + 1)) { p.fall -= g; p.y++; }
        } else {
          p.lock += dt;
          if (p.lock >= LOCK) landing.push(P);
        }
      });
      if (landing.length) land(S, t, landing, rnd);
    }
    finish(S);
  }

  function finish(S) {
    const out = S.teams.map(T => T.out);
    if (S.over || !(out[0] || out[1])) return;
    S.over = true; S.winner = out[0] && out[1] ? -1 : out[0] ? 1 : 0;
    event(S, 'over', S.winner);
  }

  /* A dropper's button: 'l', 'r', 'rot', 'soft' or 'drop'. */
  function move(S, id, a) {
    const P = S.players[id];
    if (S.over || !P || P.role !== 'drop' || !P.piece) return false;
    const T = S.teams[P.team], p = P.piece;
    if (p.dropped) return false;
    const nudge = () => { if (p.lock > 0 && p.resets < MAX_RESETS) { p.lock = 0; p.resets++; } };
    if (a === 'l' || a === 'r') {
      const x = p.x + (a === 'l' ? -1 : 1);
      if (!fits(S, T, p, p.r, x, p.y)) return false;
      p.x = x; nudge();
    } else if (a === 'rot') {
      const r = (p.r + 1) % 4;
      for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [-2, 0], [2, 0]]) {
        if (fits(S, T, p, r, p.x + dx, p.y + dy)) { p.r = r; p.x += dx; p.y += dy; nudge(); return true; }
      }
      return false;
    } else if (a === 'soft') {
      if (!fits(S, T, p, p.r, p.x, p.y + 1)) return false;
      p.y++; p.fall = 0;
    } else if (a === 'drop') {
      while (fits(S, T, p, p.r, p.x, p.y + 1)) p.y++;
      // Lands on the next step, so two drops at the same moment really do land together.
      p.lock = LOCK; p.dropped = true;
    } else return false;
    return true;
  }

  const teamOfPusher = (S, id) => { const P = S.players[id]; return !S.over && P && P.role === 'push' ? P.team : -1; };
  function select(S, id, d) {
    const t = teamOfPusher(S, id);
    if (t < 0) return false;
    const T = S.teams[t], sel = Math.max(0, Math.min(H - 1, T.sel + (d > 0 ? 1 : -1)));
    if (sel === T.sel) return false;
    T.sel = sel; T.typed = [];
    return true;
  }

  /* The pusher taps the row's colours from left to right. */
  function key(S, id, color, rnd = random) {
    const t = teamOfPusher(S, id);
    if (t < 0) return false;
    const T = S.teams[t];
    if (!T.full.includes(T.sel) || S.time < T.lockedUntil) return false;
    if (T.board[T.sel * S.W + T.typed.length] !== color) {
      T.typed = []; T.lockedUntil = S.time + MISS; event(S, 'miss', t);
      return true;
    }
    T.typed.push(color);
    if (T.typed.length === S.W) push(S, t, T.sel, rnd);
    return true;
  }

  function push(S, t, y, rnd) {
    const W = S.W, T = S.teams[t], U = S.teams[1 - t];
    const row = T.board.splice(y * W, W);
    T.board.unshift(...Array(W).fill(null));
    T.typed = []; T.pushed++; T.version++; T.full = fullRows(S, T);
    lift(S, t);
    // It arrives at the bottom of the other board with one square missing.
    row[rnd(W)] = null;
    if (U.board.slice(0, W).some(c => c !== null)) U.out = true;
    U.board.splice(0, W); U.board.push(...row);
    U.sel = Math.max(0, U.sel - 1); U.version++; U.full = fullRows(S, U);
    lift(S, 1 - t);
    event(S, 'push', t);
    finish(S);
  }

  function rename(S, from, to) {
    if (S.players[from]) { S.players[to] = S.players[from]; delete S.players[from]; }
  }

  /* Test bots only: the next sensible button for this player. */
  function hint(S, id) {
    const P = S.players[id];
    if (!P || S.over) return null;
    const T = S.teams[P.team];
    if (P.role === 'push') {
      if (!T.full.length) return null;
      const target = T.full.includes(T.sel) ? T.sel : [...T.full].sort((a, b) => Math.abs(a - T.sel) - Math.abs(b - T.sel))[0];
      return target < T.sel ? 'up' : target > T.sel ? 'down' : 'k' + T.board[T.sel * S.W + T.typed.length];
    }
    const p = P.piece;
    if (!p || p.dropped) return null;
    // Think again whenever the stack has changed under this piece.
    if (!p.aim || p.seen !== T.version) {
      p.seen = T.version; p.aim = null;
      let best = -Infinity;
      for (let r = 0; r < 4; r++) for (let x = 0; x < S.W; x++) {
        if (!fits(S, T, p, r, x, p.y)) continue;
        let y = p.y; while (fits(S, T, p, r, x, y + 1)) y++;
        const board = [...T.board]; cells(p, r, x, y).forEach(([cx, cy]) => board[cy * S.W + cx] = 0);
        // Judge the stack as it will look once the pusher has cleared the full rows.
        const rows = [...Array(H).keys()].map(row => board.slice(row * S.W, (row + 1) * S.W));
        const left = rows.filter(row => row.some(c => c === null));
        let score = .76 * (H - left.length - T.full.length), last = null;
        for (let c = 0; c < S.W; c++) {
          let top = left.findIndex(row => row[c] !== null); if (top < 0) top = left.length;
          const height = left.length - top;
          for (let row = top + 1; row < left.length; row++) if (left[row][c] === null) score -= .75;
          score -= .51 * height;
          if (last !== null) score -= .18 * Math.abs(height - last);
          last = height;
        }
        if (score > best) { best = score; p.aim = { r, x }; }
      }
    }
    if (!p.aim) return 'drop';
    if (p.r !== p.aim.r) return 'rot';
    if (p.x !== p.aim.x) {
      const a = p.x > p.aim.x ? 'l' : 'r';
      return fits(S, T, p, p.r, p.x + (a === 'l' ? -1 : 1), p.y) ? a : 'drop';
    }
    return 'drop';
  }

  root.BlockEngine = { H, SPEEDS, SHAPES, ROT, start, step, move, select, key, rename, hint, cells, fits, fullRows, widthFor };
})(typeof window === 'undefined' ? globalThis : window);
