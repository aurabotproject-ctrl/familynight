/* Tick.. Tock.. Boom!! rules. No screens in here, so it can be tested on its own.
   A "key" is what a wire counts as when you cut it: 'b1'..'b12' (blue), 'y' (any yellow), 'r' (any red). */
(function (root) {
  const MIN = 2, MAX = 8;

  /* yellow / red: [how many are in the bomb, how many are shown as "maybe"] */
  const MISSIONS = [
    { en: 'Baby’s First Fizz', ko: '첫 번째 불꽃', size: 0, yellow: [0, 0], red: [0, 0], gear: false },
    { en: 'The Mustard Problem', ko: '노란 선 소동', size: 1, yellow: [2, 2], red: [0, 0], gear: false },
    { en: 'Seeing Red', ko: '빨간 선 등장', size: 1, yellow: [2, 2], red: [1, 1], gear: true },
    { en: 'The Whole Toy Box', ko: '선 전부 다!', size: 2, yellow: [2, 2], red: [1, 1], gear: true, two: { yellow: [4, 4] } },
    { en: 'Maybe Mustard', ko: '어느 게 노랑일까', size: 2, yellow: [2, 3], red: [1, 1], gear: true, two: { red: [2, 2] } },
    { en: 'Double Trouble', ko: '두 배로 아찔', size: 2, yellow: [4, 4], red: [1, 2], gear: true },
    { en: 'Who Can You Trust?', ko: '믿을 수 있나요?', size: 2, yellow: [2, 3], red: [2, 3], gear: true },
    { en: 'The Grand Kaboom Exam', ko: '대폭발 졸업 시험', size: 2, yellow: [2, 3], red: [1, 2], gear: true, two: { yellow: [4, 4], red: [1, 3] } }
  ];
  const setup = (m, n) => n === 2 ? { ...m, ...m.two } : m;
  /* Highest blue number. Bigger groups get more numbers so nobody has a tiny hand. */
  const top = (size, n) => size === 2 ? 12 : size === 1 ? (n <= 3 ? 8 : n <= 5 ? 10 : 12) : (n <= 5 ? 6 : 10);

  const GEAR = {
    1: { id: 'diff', icon: '🙅', en: 'Not-Twins Clip', ko: '다름 집게', need: 'own', den: 'Clip “≠” on two neighbouring wires of yours that are different.', dko: '나란히 있는 서로 다른 내 선 2개에 “≠” 표시.' },
    2: { id: 'walkie', icon: '📻', en: 'Walkie-Talkies', ko: '무전기', need: 'swap', den: 'Swap one of your wires with one of a teammate’s. Each chooses which to give.', dko: '내 선 하나와 동료의 선 하나를 맞바꿔요. 줄 선은 각자 골라요.' },
    3: { id: 'triple', icon: '👃', en: 'Triple Sniffer', ko: '트리플 탐지기', need: 'mod', den: 'On your turn, point at 3 wires instead of 1.', dko: '내 차례에 선 3개를 한 번에 가리켜요.' },
    4: { id: 'label', icon: '🏷️', en: 'Label Maker', ko: '라벨기', need: 'own', den: 'Put a free number tag on one of your wires.', dko: '내 선 하나에 공짜로 숫자표 붙이기.' },
    5: { id: 'mega', icon: '🛸', en: 'Mega Sniffer 3000', ko: '메가 탐지기 3000', need: 'mod', den: 'On your turn, point at a teammate’s whole stand.', dko: '내 차례에 동료의 받침대 전체를 가리켜요.' },
    6: { id: 'rewind', icon: '⏪', en: 'Rewind Remote', ko: '되감기 리모컨', need: '', den: 'Turn the detonator dial back 1 step.', dko: '폭발 다이얼을 한 칸 되돌려요.' },
    7: { id: 'recharge', icon: '🔋', en: 'Jellybean Battery', ko: '젤리빈 건전지', need: '', den: 'Recharge up to 2 used Double Sniffers.', dko: '사용한 더블 탐지기를 최대 2개 충전.' },
    8: { id: 'sniff', icon: '🐶', en: 'Sausage the Dog', ko: '탐지견 소시지', need: 'number', den: 'Name a number. The dog barks at everyone still holding it.', dko: '숫자를 말하면 아직 가진 사람을 알려줘요.' },
    9: { id: 'bubble', icon: '🫧', en: 'Bubble Wrap', ko: '뽁뽁이', need: 'mod', den: 'On your turn: a wrong guess is free, even on a red wire.', dko: '내 차례에 틀려도 괜찮아요. 빨간 선이어도!' },
    10: { id: 'two', icon: '🤹', en: 'Either-Or Ray', ko: '이거저거 광선', need: 'mod', den: 'On your turn, name 2 of your numbers. Either one counts.', dko: '내 차례에 내 숫자 2개를 말해요. 하나만 맞아도 성공.' },
    11: { id: 'snack', icon: '🍪', en: 'Snack Break', ko: '간식 시간', need: 'mate', den: 'Choose who takes the turn now.', dko: '지금 누가 할지 골라요.' },
    12: { id: 'same', icon: '👯', en: 'Twin Clip', ko: '쌍둥이 집게', need: 'own', den: 'Clip “=” on two neighbouring wires of yours that match.', dko: '나란히 있는 똑같은 내 선 2개에 “=” 표시.' }
  };
  const gearById = id => Object.values(GEAR).find(x => x.id === id);

  const secureRandom = n => root.crypto.getRandomValues(new Uint32Array(1))[0] % n;
  function shuffle(list, rand) {
    for (let i = list.length - 1; i > 0; i--) { const j = rand(i + 1); [list[i], list[j]] = [list[j], list[i]]; }
    return list;
  }
  const keyOf = t => t.k === 'b' ? 'b' + Math.floor(t.v) : t.k;
  const uncut = p => p.tiles.filter(t => !t.cut);

  /* ids: player ids in seating order. */
  function newMission(ids, { mission = 1, captain = 0, level = 'normal', rand = secureRandom } = {}) {
    const n = ids.length, m = setup(MISSIONS[mission - 1], n), M = top(m.size, n);
    const wires = [], markers = [];
    for (let v = 1; v <= M; v++) for (let c = 0; c < 4; c++) wires.push({ v, k: 'b' });
    for (const [kind, [used, shown], dec] of [['y', m.yellow, .1], ['r', m.red, .5]]) {
      const picked = shuffle([...Array(M - 1).keys()].map(i => i + 1), rand).slice(0, shown);
      for (const base of picked) markers.push({ n: base, k: kind, maybe: used < shown });
      for (const base of picked.slice(0, used)) wires.push({ v: base + dec, k: kind });
    }
    shuffle(wires, rand);
    /* With 2 players everyone has two stands; with 3, only the captain does. */
    const stands = [];
    ids.forEach((_, p) => { const count = n === 2 || (n === 3 && p === captain) ? 2 : 1; for (let s = 0; s < count; s++) stands.push({ p, s, list: [] }); });
    wires.forEach((w, i) => stands[(i + captain) % stands.length].list.push(w));
    const players = ids.map(id => ({ id, tiles: [], links: [], detector: true }));
    for (const st of stands) players[st.p].tiles.push(...st.list.sort((a, b) => a.v - b.v).map(w => ({ ...w, s: st.s, cut: false, tag: null })));

    const gear = m.gear ? shuffle([...Array(M).keys()].map(i => i + 1), rand).slice(0, n).sort((a, b) => a - b).map(num => ({ n: num, ready: false, used: false })) : [];
    const lives = Math.max(2, n + ({ easy: 1, normal: 0, hard: -1 }[level] || 0));
    const S = { mission, M, players, captain, turn: captain, phase: 'tags', tagging: captain, tagged: 0, lives, strikes: 0, markers, gear, ask: null, choose: null, result: null, last: null, seq: 0 };
    skipTagless(S);
    return S;
  }

  /* ---------- the opening number tags ---------- */
  const canTag = p => p.tiles.some(t => t.k === 'b' && !t.cut);
  function skipTagless(S) {
    const n = S.players.length;
    while (S.tagged < n && !canTag(S.players[S.tagging])) { S.tagged++; S.tagging = (S.tagging + 1) % n; }
    if (S.tagged >= n) { S.phase = 'play'; S.turn = S.captain; if (!uncut(S.players[S.turn]).length) nextTurn(S); }
  }
  function placeTag(S, p, i) {
    if (S.phase !== 'tags' || p !== S.tagging) return false;
    const t = S.players[p].tiles[i];
    if (!t || t.k !== 'b') return false;
    t.tag = keyOf(t);
    note(S, { type: 'tag', p, i });
    S.tagged++; S.tagging = (S.tagging + 1) % S.players.length;
    skipTagless(S);
    return true;
  }

  const note = (S, what) => { S.last = { ...what, n: ++S.seq }; };

  /* ---------- turns ---------- */
  function nextTurn(S) {
    const n = S.players.length;
    for (let k = 1; k <= n; k++) { const p = (S.turn + k) % n; if (uncut(S.players[p]).length) { S.turn = p; return; } }
  }
  function cut(S, p, i) { S.players[p].tiles[i].cut = true; }
  function afterCuts(S) {
    const done = counts(S);
    for (const g of S.gear) if (!g.ready && (done['b' + g.n] || 0) >= 2) g.ready = true;
    if (S.players.every(p => !uncut(p).length)) { S.phase = 'over'; S.result = { won: true, why: '' }; }
  }
  /* How many wires of each key have been cut. */
  function counts(S) {
    const out = {};
    for (const p of S.players) for (const t of p.tiles) if (t.cut) out[keyOf(t)] = (out[keyOf(t)] || 0) + 1;
    return out;
  }
  function boom(S, why) { S.phase = 'over'; S.ask = S.choose = null; S.result = { won: false, why }; }

  /* ---------- dual cut ----------
     move: { mine: [own tile index, and a second one with the Either-Or Ray], target, picks: [tile indexes], use: ['double'|'triple'|'mega', 'two', 'bubble'] } */
  const POINT = { double: 2, triple: 3, mega: 99 };
  function gearReady(S, id) { return S.gear.findIndex(g => g.ready && !g.used && GEAR[g.n].id === id); }
  function check(S, p, move) {
    if (S.phase !== 'play' || S.ask || S.choose || p !== S.turn) return null;
    const me = S.players[p], you = S.players[move?.target];
    if (!me || !you || move.target === p) return null;
    const use = [...new Set(move.use || [])];
    for (const u of use) if (u === 'double' ? !me.detector : !['triple', 'mega', 'two', 'bubble'].includes(u) || gearReady(S, u) < 0) return null;
    const pointers = use.filter(u => u in POINT);
    if (pointers.length > 1) return null;
    const mine = (move.mine || []).map(i => me.tiles[i]);
    if (mine.length !== (use.includes('two') ? 2 : 1) || mine.some(t => !t || t.cut || t.k === 'r')) return null;
    const keys = mine.map(keyOf);
    if ((pointers.length || use.includes('two')) && keys.some(k => k[0] !== 'b')) return null;
    if (keys.length === 2 && keys[0] === keys[1]) return null;
    const picks = [...new Set(move.picks || [])];
    if (picks.some(i => !you.tiles[i] || you.tiles[i].cut)) return null;
    if (!picks.length || picks.some(i => you.tiles[i].s !== you.tiles[picks[0]].s)) return null;
    if (pointers[0] === 'mega') {
      if (picks.length !== you.tiles.filter(t => !t.cut && t.s === you.tiles[picks[0]].s).length) return null;
    } else if (picks.length !== Math.min(POINT[pointers[0]] || 1, you.tiles.filter(t => !t.cut && t.s === you.tiles[picks[0]].s).length)) return null;
    return { p, q: move.target, mine: [...move.mine], keys, picks, use };
  }
  /* Step 1: say it out loud (the screens show the question). Step 2: resolve(). */
  function declare(S, p, move) {
    const ask = check(S, p, move);
    if (!ask) return false;
    for (const u of ask.use) {
      if (u === 'double') S.players[p].detector = false;
      else S.gear[gearReady(S, u)].used = true;
    }
    S.ask = ask;
    note(S, { type: 'ask', p, q: ask.q, keys: ask.keys, picks: ask.picks, use: ask.use });
    return true;
  }
  function resolve(S) {
    const a = S.ask;
    if (!a || S.phase !== 'play') return false;
    S.ask = null;
    const you = S.players[a.q];
    const hits = a.picks.filter(i => a.keys.includes(keyOf(you.tiles[i])));
    if (hits.length === 1) success(S, a, hits[0]);
    else if (hits.length > 1) S.choose = { kind: 'cut', ask: a, options: hits };
    else {
      const safe = a.use.includes('bubble');
      const plain = a.picks.filter(i => you.tiles[i].k !== 'r');
      if (!plain.length && !safe) { note(S, { type: 'red', p: a.p, q: a.q, picks: a.picks }); boom(S, 'red'); return true; }
      if (!safe) S.strikes++;
      if (S.strikes >= S.lives) { note(S, { type: 'fail', p: a.p, q: a.q, keys: a.keys, picks: a.picks }); boom(S, 'dial'); return true; }
      if (!plain.length) { note(S, { type: 'fail', p: a.p, q: a.q, keys: a.keys, picks: a.picks, safe: true }); nextTurn(S); return true; }
      const options = plain;
      if (options.length === 1) fail(S, a, options[0]);
      else S.choose = { kind: 'tag', ask: a, options };
    }
    return true;
  }
  function success(S, a, i) {
    const key = keyOf(S.players[a.q].tiles[i]);
    const own = a.mine[a.keys.indexOf(key)];
    cut(S, a.q, i); cut(S, a.p, own);
    note(S, { type: 'cut', p: a.p, q: a.q, i, own, key });
    afterCuts(S);
    if (S.phase === 'play') nextTurn(S);
  }
  function fail(S, a, i) {
    const t = S.players[a.q].tiles[i];
    t.tag = keyOf(t);
    note(S, { type: 'fail', p: a.p, q: a.q, i, keys: a.keys, picks: a.picks, safe: a.use.includes('bubble') });
    nextTurn(S);
  }
  /* The teammate picks, when more than one wire could be cut or tagged. */
  function choose(S, q, i) {
    const c = S.choose;
    if (!c || S.phase !== 'play' || q !== c.ask.q || !c.options.includes(i)) return false;
    S.choose = null;
    if (c.kind === 'swap') swap(S, c.ask, i);
    else if (c.kind === 'cut') success(S, c.ask, i); else fail(S, c.ask, i);
    return true;
  }

  function swap(S, a, j) {
    const me = S.players[a.p], you = S.players[a.q], mine = me.tiles[a.i], theirs = you.tiles[j];
    const clips = [me, you].map(x => x.links.map(l => [x.tiles[l.i], x.tiles[l.i + 1], l.same]));
    [mine.s, theirs.s] = [theirs.s, mine.s];
    me.tiles[a.i] = theirs; you.tiles[j] = mine;
    [me, you].forEach((x, k) => {
      x.tiles.sort((c, d) => c.s - d.s || c.v - d.v);
      // A clip stays only if its two wires are still neighbours.
      x.links = clips[k].map(([c, d, same]) => ({ i: x.tiles.indexOf(c), d, same })).filter(l => l.i >= 0 && x.tiles[l.i + 1] === l.d).map(({ i, same }) => ({ i, same }));
    });
    note(S, { type: 'swap', p: a.p, q: a.q });
  }

  /* ---------- solo cut and showing reds ---------- */
  /* Keys this player may cut alone: they hold every wire of that key still in the bomb. */
  function soloKeys(S, p) {
    const here = {}, all = {};
    for (const t of uncut(S.players[p])) here[keyOf(t)] = (here[keyOf(t)] || 0) + 1;
    for (const x of S.players) for (const t of uncut(x)) all[keyOf(t)] = (all[keyOf(t)] || 0) + 1;
    return Object.keys(here).filter(k => k !== 'r' && here[k] === all[k] && here[k] % 2 === 0);
  }
  const canReds = (S, p) => { const left = uncut(S.players[p]); return left.length > 0 && left.every(t => t.k === 'r'); };
  function solo(S, p, key) {
    if (S.phase !== 'play' || S.ask || S.choose || p !== S.turn || !soloKeys(S, p).includes(key)) return false;
    let count = 0;
    S.players[p].tiles.forEach((t, i) => { if (!t.cut && keyOf(t) === key) { cut(S, p, i); count++; } });
    note(S, { type: 'solo', p, key, count });
    afterCuts(S);
    if (S.phase === 'play') nextTurn(S);
    return true;
  }
  function reds(S, p) {
    if (S.phase !== 'play' || S.ask || S.choose || p !== S.turn || !canReds(S, p)) return false;
    S.players[p].tiles.forEach((t, i) => { if (!t.cut) cut(S, p, i); });
    note(S, { type: 'reds', p });
    afterCuts(S);
    if (S.phase === 'play') nextTurn(S);
    return true;
  }

  /* ---------- gadgets that are used on their own ---------- */
  function useGear(S, p, slot, args = {}) {
    const g = S.gear[slot];
    if (S.phase !== 'play' || S.ask || S.choose || !g || !g.ready || g.used || !S.players[p]) return false;
    const card = GEAR[g.n], me = S.players[p];
    let extra = {};
    if (card.id === 'diff' || card.id === 'same') {
      const a = me.tiles[args.i], b = me.tiles[args.i + 1];
      if (!a || !b || a.s !== b.s || (a.cut && b.cut) || (keyOf(a) === keyOf(b)) !== (card.id === 'same')) return false;
      me.links.push({ i: args.i, same: card.id === 'same' });
      extra = { i: args.i };
    } else if (card.id === 'recharge') {
      const flat = S.players.filter(x => !x.detector);
      if (!flat.length) return false;
      flat.slice(0, 2).forEach(x => x.detector = true);
    } else if (card.id === 'peek' || card.id === 'label') {
      const q = card.id === 'label' ? p : args.q, t = S.players[q]?.tiles[args.i];
      if (!t || t.cut || t.tag || (card.id === 'peek' && q === p)) return false;
      t.tag = keyOf(t);
      extra = { q, i: args.i };
    } else if (card.id === 'rewind') {
      if (!S.strikes) return false;
      S.strikes--;
    } else if (card.id === 'snack') {
      if (!S.players[args.q] || !uncut(S.players[args.q]).length || args.q === S.turn) return false;
      S.turn = args.q;
      extra = { q: args.q };
    } else if (card.id === 'sniff') {
      if (!(args.num >= 1 && args.num <= S.M)) return false;
      extra = { num: args.num, who: S.players.map((x, k) => uncut(x).some(t => keyOf(t) === 'b' + args.num) ? k : -1).filter(k => k >= 0) };
    } else if (card.id === 'walkie') {
      const t = me.tiles[args.i], you = S.players[args.q];
      if (!t || t.cut || !you || args.q === p || !uncut(you).length) return false;
      S.choose = { kind: 'swap', ask: { p, q: args.q, i: args.i }, options: you.tiles.map((x, k) => x.cut ? -1 : k).filter(k => k >= 0) };
      extra = { q: args.q };
    } else return false;   // the others are switched on while making a cut
    g.used = true;
    note(S, { type: 'gear', p, num: g.n, ...extra });
    return true;
  }

  const api = { MIN, MAX, MISSIONS, GEAR, gearById, top, setup, newMission, placeTag, check, declare, resolve, choose, solo, reds, soloKeys, canReds, useGear, counts, keyOf, uncut, gearReady };
  if (typeof module !== 'undefined') module.exports = api;
  root.TickEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
