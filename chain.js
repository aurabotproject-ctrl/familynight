/* Chain Reaction: a team colour-memory game where nobody knows which step they will be asked for. */
window.Chain = (function () {
  const { app, esc, store, rand, confetti, flash, ambience, burst } = UI;
  const E = ChainEngine;
  const pid_ = c => 'family-chain-v1-' + c, KEY = 'chain-host', MIN = 4, MAX = 12;
  const L = (en, ko) => `<span class="ht-en">${en}</span><span class="ht-ko">${ko}</span>`;
  const isKo = () => document.documentElement.lang === 'ko';
  const say = (en, ko) => isKo() ? ko : en;
  const random = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
  const COLOR = [['RED', '빨강', '▲'], ['BLUE', '파랑', '●'], ['GREEN', '초록', '■'], ['YELLOW', '노랑', '★']];
  const TEAMS = [{ en: 'Team Spark', ko: '번개 팀', icon: '⚡', cls: 'spark' }, { en: 'Team Comet', ko: '혜성 팀', icon: '☄️', cls: 'comet' }];
  const team = i => `<span class="cr-team ${TEAMS[i].cls}">${TEAMS[i].icon} ${L(TEAMS[i].en, TEAMS[i].ko)}</span>`;
  const TWIST = {
    echo: ['Echo', '메아리', 'Remember the colours in order.', '색깔을 순서대로 기억하세요.'],
    shuffle: ['Shuffle', '뒤섞기', 'The buttons on your phone will move around!', '휴대폰의 버튼 위치가 바뀌어요!'],
    liar: ['Liar', '거짓말쟁이', 'Remember the INK colour, not the word.', '글자 뜻이 아니라 글자 색을 기억하세요.'],
    mirror: ['Mirror', '거울', 'You will be asked for it backwards: last colour first!', '거꾸로 물어봐요: 마지막 색부터!'],
    ghost: ['Ghost', '유령', 'One step is sound only. Listen!', '한 번은 소리만 나요. 잘 들으세요!'],
    trap: ['Trap', '함정', 'White flash: skip the next colour!', '하얀 불빛: 다음 색은 빼세요!'],
    disguise: ['Disguise', '변장', 'Remember the SHAPE. Its colour is a disguise.', '모양을 기억하세요. 색깔은 속임수!'],
    blackout: ['Blackout', '정전', 'Remember colour AND shape. You could be asked for either.', '색과 모양을 모두 기억하세요. 둘 중 하나를 물어봐요.']
  };
  const CARD = {
    speed: ['⏩', 'Speed Up', '빨리 감기', 'Their pattern plays much faster.', '상대 팀의 패턴이 훨씬 빨라져요.'],
    victim: ['🎯', 'Pick the Victim', '지목하기', 'You choose who gets their last link.', '상대 팀의 마지막 고리를 누가 맞힐지 골라요.'],
    fog: ['🌫️', 'Fog', '안개', 'One step of their pattern is blurred.', '상대 패턴의 한 번이 흐릿해져요.'],
    decoy: ['👻', 'Decoy', '미끼', 'An extra striped flash they must ignore.', '줄무늬 가짜 불빛이 끼어들어요.'],
    shield: ['🛡️', 'Shield', '방패', 'Blocks the next card played on your team. Works by itself.', '우리 팀에게 쓴 다음 카드를 막아요. 자동으로 작동해요.']
  };
  const mark = c => `<i class="cr-chip sh">${COLOR[c][2]}</i>`;
  const chip = (c, big = '') => `<i class="cr-chip c${c} ${big}">${COLOR[c][2]}<small>${L(COLOR[c][0], COLOR[c][1])}</small></i>`;
  /* The player's chosen character, with their face in it. */
  const body = (p, cls = '') => `<span class="cr-char ${cls}">${Characters.figure(p?.ch, p?.face)}</span>`;
  const person = (p, attrs = '', extra = '') => `<button class="cr-person" ${attrs || 'disabled'}>${body(p)}<b class="nm">${esc(p.name)}</b>${extra}</button>`;
  const hearts = (n, max = E.LIVES) => `<span class="cr-lives">${'❤️'.repeat(Math.max(0, n))}${'🖤'.repeat(Math.max(0, max - n))}</span>`;

  /* ---------- pictures (all optional: an emoji or plain colour shows until they arrive) ---------- */
  const art = {};
  function loadArt(redraw, names) {
    names.forEach(k => { if (art[k]) return; Sprites.first('images/chain/' + k).then(f => { if (f) { art[k] = f.url; redraw(); } }); });
  }
  const PHONE_ART = ['mascot', 'moments', 'cards', 'levels', 'disguise'];
  /* One square or oblong cut from a sheet of `cols` x `rows`. */
  const cut = (key, i, cols, rows, cls, icon) => art[key]
    ? `<i class="${cls}" style="background-image:url(${art[key]});background-size:${cols * 100}% ${rows * 100}%;background-position:${cols > 1 ? i % cols * 100 / (cols - 1) : 0}% ${Math.floor(i / cols) * 100 / (rows - 1)}%"></i>`
    : `<i class="${cls} stand">${icon}</i>`;
  /* Sparky's moods: waiting, nervous, celebrating, blown apart. */
  const mascot = (mood, cls = '') => cut('mascot', mood, 2, 2, `cr-mascot ${cls}`, ['🤖', '😰', '🥳', '😵'][mood]);
  /* moments is two scenes: the trophy on top, the snapped chain below. */
  const moment = half => cut('moments', half, 1, 2, 'cr-moment', half ? '💥' : '🏆');
  const cardArt = kind => cut('cards', Object.keys(CARD).indexOf(kind), 3, 2, 'cr-cardart', CARD[kind][0]);
  const badge = twist => twist === 'disguise' ? (art.disguise ? `<i class="cr-badge" style="background-image:url(${art.disguise});background-size:cover;background-position:center"></i>` : '<i class="cr-badge stand">🥸</i>') : cut('levels', E.TWISTS.indexOf(twist), 4, 2, 'cr-badge', { echo: '📣', shuffle: '🔀', liar: '🖌️', mirror: '🪞', ghost: '👻', trap: '🪤', blackout: '🌑' }[twist]);
  const cover = () => art.cover ? `<img class="cr-cover" src="${art.cover}" alt="Chain Reaction">` : '<i class="chain-tile cr-hero">🔗</i>';

  /* ---------- Host (TV) ---------- */
  let g, peer, status = 'Connecting…', last = '', timer, cur = null, spin = '', ac;
  const conns = new Map();
  const by = id => g.players.find(p => p.pid === id);
  const online = () => g.players.filter(p => conns.has(p.pid));
  const members = t => g.players.filter(p => p.team === t);
  const teams = () => [0, 1].map(t => online().filter(p => p.team === t).map(p => p.pid));
  const after = (ms, fn) => { clearTimeout(timer); timer = setTimeout(fn, ms); };

  /* ---------- sounds (TV only) ---------- */
  function unlockSound() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch { } }
  function tone(freq, dur, type = 'sine', when = 0, vol = .25, to) {
    if (!ac || g?.opts.quiet) return;
    const o = ac.createOscillator(), a = ac.createGain(), t = ac.currentTime + when;
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(a).connect(ac.destination); o.start(t); o.stop(t + dur);
  }
  const SOUND = {
    colour: (c, len) => tone([262, 330, 392, 523][c], len, 'triangle', 0, .35),
    spin: () => tone(900, .04, 'square', 0, .07),
    chosen: () => { tone(440, .12, 'square', 0, .15); tone(880, .25, 'square', .1, .15); },
    /* lub-dub */
    heart: () => { tone(70, .14, 'sine', 0, .8, 45); tone(60, .18, 'sine', .2, .6, 40); },
    hit: n => { tone(520 + n * 55, .12, 'triangle'); tone(780 + n * 80, .2, 'triangle', .09); },
    snap: () => { tone(400, .6, 'sawtooth', 0, .3, 45); tone(90, .5, 'square', .05, .25, 35); },
    clear: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .25, 'triangle', i * .12, .3))
  };
  /* The heartbeat gets faster as the chain grows. It runs while a face is chosen and while we wait. */
  let beatTimer, hum;
  /* A low drone that climbs with the chain. level runs 0 to 1; null stops it. */
  function drone(level) {
    if (!ac) return;
    const t = ac.currentTime;
    if (level == null || g.opts.quiet) {
      if (hum) { hum.amp.gain.cancelScheduledValues(t); hum.amp.gain.setTargetAtTime(0, t, .03); hum.os.forEach(o => o.stop(t + .25)); hum = null; }
      return;
    }
    if (!hum) {
      const amp = ac.createGain(), low = ac.createBiquadFilter();
      amp.gain.value = 0; low.type = 'lowpass'; low.connect(amp).connect(ac.destination);
      hum = { amp, low, os: [0, 1].map(() => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.connect(low); o.start(); return o; }) };
    }
    hum.os.forEach((o, i) => o.frequency.setTargetAtTime(55 * 2 ** level * (i ? 1.012 : 1), t, .4));
    hum.low.frequency.setTargetAtTime(150 + 550 * level, t, .4);
    hum.amp.gain.setTargetAtTime(.05 + .09 * level, t, .4);
  }
  const lastLink = () => g.m.turn.at === g.m.turn.seq.length - 1;
  /* A short effect on top of the screen; the class is removed when it has played. */
  function effect(cls, wait) {
    setTimeout(() => { if (g.phase !== 'done') return; document.body.classList.add(cls); setTimeout(() => document.body.classList.remove(cls), 1900); }, wait);
  }
  function beat(on) {
    clearTimeout(beatTimer);
    document.body.classList.toggle('cr-tense', !!on);
    if (!on) return;
    const pace = lastLink() ? 1500 : 1100 - 650 * (g.m.turn.at / g.m.turn.seq.length);
    const thump = () => { SOUND.heart(); beatTimer = setTimeout(thump, pace); };
    thump();
  }
  const halt = () => { clearTimeout(timer); beat(false); drone(null); document.body.classList.remove('cr-slow', 'cr-fx-snap', 'cr-fx-clear'); cur = null; spin = ''; };

  function host(resume) {
    g = (resume && store.get(KEY)) || { code: rand(5, 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'), players: [], phase: 'lobby', opts: {}, m: null, wins: [0, 0] };
    g.opts = { base: 3, wait: 10, quiet: false, lives: 3, ...g.opts };
    // Rooms saved before characters could be chosen.
    g.players.forEach(p => { if (!Characters.valid(p.ch)) p.ch = Characters.random(); });
    Sprites.onLoad(render);
    loadArt(render, ['bg', ...PHONE_ART]);
    // A turn can't be picked up half way: start it again with a fresh pattern, and no life lost.
    const redo = ['ready', 'show', 'spin', 'ask', 'lock'].includes(g.phase) && !g.m.turn?.result;
    if (!redo && ['lock', 'spin'].includes(g.phase)) g.phase = 'done';
    document.addEventListener('pointerdown', unlockSound);
    document.addEventListener('click', hostClick);
    open();
    if (redo) {
      const t = g.m.turn;
      // Take back this turn's links and hand back any sabotage card played on it.
      if (t) { g.m.score[t.side] -= t.at; if (t.before) g.m.stats = JSON.parse(t.before); if (t.card?.blocked) g.m.hands[t.side].push({ id: 'back-s-' + g.m.level, kind: 'shield', from: g.m.level }); if (t.card) g.m.hands[t.card.by].push({ id: 'back-' + g.m.level + '-' + t.card.by, kind: t.card.kind, from: g.m.level }); }
      g.m.turn = null; g.phase = 'ready'; g.redo = true; }
    update();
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
    const t = g.m?.turn;
    if (!t) return;
    t.order = t.order.map(x => x === from ? to : x);
    if (t.card?.victim === from) t.card.victim = to;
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
        else g.players.push(p = { pid: id, name, team: members(0).length <= members(1).length ? 0 : 1 });
      }
      p.face = String(m.face || '').slice(0, 80000);
      // Characters are locked once the game starts.
      if (Characters.valid(m.ch) && (g.phase === 'lobby' || !Characters.valid(p.ch))) p.ch = m.ch;
      if (!Characters.valid(p.ch)) p.ch = Characters.random();
      c.pid = id; c.sentRoster = ''; conns.set(id, c); return update();
    }
    const p = by(c.pid);
    if (!p || conns.get(p.pid) !== c || !g.m?.turn) return;
    const t = g.m.turn;
    if (m.type === 'play' && g.phase === 'ready' && p.team === t.side) return showPattern();
    if (m.type === 'card' && g.phase === 'ready') { if (E.playCard(g.m, p.team, m.id, m.victim, teams())) update(); return; }
    // The link number stops a late tap from answering the next link.
    if (m.type === 'colour' && g.phase === 'ask' && p.pid === t.order[t.at] && m.at === t.at && [0, 1, 2, 3].includes(m.c)) return lock(m.c);
    if (m.type === 'next' && g.phase === 'done') return next();
  }

  /* ---------- the match ---------- */
  function start() {
    const here = teams();
    if (here[0].length < 2 || here[1].length < 2) return update();
    halt();
    g.m = E.newMatch(g.opts.base, random() < .5 ? 0 : 1, g.opts.lives);
    ready();
  }
  function ready() {
    halt(); g.phase = 'ready'; g.redo = false;
    const t = E.side(g.m);
    flash(say(`Level ${g.m.level}`, `${g.m.level}단계`), say(`${TEAMS[t].en}: ${TWIST[E.twist(g.m.level, muted())][0]}`, `${TEAMS[t].ko}: ${TWIST[E.twist(g.m.level, muted())][1]}`), 'day');
    document.querySelector('.flash h1')?.insertAdjacentHTML('beforebegin', badge(E.twist(g.m.level, muted())));
    update();
  }
  const muted = () => g.opts.quiet || ac?.state !== 'running';
  /* The pattern is made when the team is ready, then played once. */
  function newTurn() {
    const here = teams(), t = E.side(g.m);
    if (!here[t].length) return false;
    // An absent team still has to be counted for the pattern length.
    E.newTurn(g.m, [0, 1].map(i => here[i].length ? here[i] : members(i).map(p => p.pid)), random, muted());
    return true;
  }
  function showPattern() {
    const t = g.m.turn;
    if (g.phase !== 'ready' || !t) return;
    // Draw the askers again now, so anyone who joined or came back since is included.
    const here = teams()[t.side];
    if (!here.length) return;
    t.order = E.askers(here, t.seq.length, random);
    if (t.card?.victim && here.includes(t.card.victim)) t.order[t.order.length - 1] = t.card.victim;
    g.phase = 'show'; cur = null;
    const fast = t.card?.kind === 'speed' && !t.card.blocked, list = E.playback(t, random);
    // Longer patterns play a little quicker.
    const on = fast ? 300 : Math.max(420, 750 - g.m.level * 40), gap = fast ? 110 : 250;
    if (t.card) {
      const k = t.card.blocked ? 'shield' : t.card.kind;
      flash(say(CARD[k][1] + '!', CARD[k][2] + '!'), t.card.blocked ? say(`${CARD[t.card.kind][1]} blocked`, `${CARD[t.card.kind][2]} 카드를 막았어요`) : say(`Sabotage from ${TEAMS[t.card.by].en}`, `${TEAMS[t.card.by].ko}의 방해 카드`), t.card.blocked ? 'save' : 'blood');
      document.querySelector('.flash h1')?.insertAdjacentHTML('beforebegin', cardArt(k));
    }
    update();
    let i = 0;
    const flashOne = () => {
      if (i >= list.length) return after(600, spotlight);
      cur = list[i];
      // No colour tone where it would give the answer away.
      if (cur.white) tone(1500, .25, 'square', 0, .12);
      else if (t.twist === 'disguise' || t.twist === 'blackout') tone(600, .1, 'square', 0, .12);
      else SOUND.colour(cur.c, on / 1000);
      render();
      after(on, () => { cur = null; render(); i++; after(gap, flashOne); });
    };
    after(t.card ? 2300 : 900, flashOne);
  }
  /* Faces whirl past, slower and slower, and land on the player for the next link. */
  function spotlight() {
    const t = g.m.turn;
    g.phase = 'spin';
    // Somebody who dropped out is replaced, so the game never gets stuck.
    if (!conns.has(t.order[t.at])) { const here = teams()[t.side]; if (here.length) t.order[t.at] = here[Math.floor(random() * here.length)]; }
    const pool = teams()[t.side].length ? teams()[t.side] : [t.order[t.at]];
    const finale = t.at === t.seq.length - 1;
    let n = 0, i = Math.floor(random() * pool.length);
    const total = finale ? 20 : 11;
    spin = pool[i % pool.length];
    document.body.classList.toggle('cr-slow', finale);
    drone(t.at / Math.max(1, t.seq.length - 1));
    beat(true); update();
    const whirl = () => {
      if (++n >= total) { spin = t.order[t.at]; return ask(); }
      spin = pool[++i % pool.length]; SOUND.spin(); render();
      after(70 + (n / total) ** 3 * (finale ? 420 : 260), whirl);
    };
    after(100, whirl);
  }
  function ask() {
    g.phase = 'ask'; g.from = 0; g.asked = Date.now(); g.ends = g.opts.wait ? Date.now() + g.opts.wait * 1000 : 0;
    SOUND.chosen(); update();
    if (g.ends) after(g.opts.wait * 1000, () => lock(-1));
  }
  /* The answer is in, but nobody finds out yet. */
  function lock(c) {
    if (g.phase !== 'ask') return;
    const t = g.m.turn;
    g.phase = 'lock'; g.picked = c; g.took = Date.now() - g.asked; update();
    if (!lastLink()) return after(2000, () => reveal(c));
    // Last link: the heart slows, then one second of nothing at all.
    after(2800, () => { beat(false); drone(null); after(1000, () => reveal(c)); });
  }
  function reveal(c) {
    beat(false);
    const t = g.m.turn, result = E.answer(g.m, c, random, g.took);
    document.body.classList.remove('cr-slow');
    if (result === 'hit') {
      SOUND.hit(t.at); g.phase = 'spin'; spin = ''; update();
      return after(1100, spotlight);
    }
    g.phase = 'done'; drone(null);
    effect(`cr-fx-${result}`, 1900);
    if (result === 'clear') { SOUND.clear(); confetti(); flash(say('CHAIN COMPLETE!', '연결 성공!'), say('A sabotage card for you', '방해 카드를 얻었어요'), 'save'); }
    else { SOUND.snap(); burst(['💥', '⛓️', '🔥'], 24); flash(say('SNAP!', '끊어졌다!'), say('One life lost', '목숨 하나 잃음'), 'blood'); }
    update();
  }
  function next() {
    if (g.phase !== 'done') return;
    if (!E.advance(g.m)) return ready();
    halt(); g.phase = 'over'; g.wins[g.m.winner]++;
    SOUND.clear(); confetti(); burst(['🏆', '⚡', '☄️'], 40); update();
  }

  /* ---------- sending to phones ---------- */
  function view(p) {
    const base = { phase: g.phase, me: p.pid, team: p.team };
    if (g.phase === 'lobby') return { ...base, waiting: true };
    const m = g.m, t = m.turn, asked = t && ['ask', 'lock'].includes(g.phase) ? t.order[t.at] : '';
    const mine = asked === p.pid;
    // The pattern itself never leaves the TV.
    return {
      ...base, level: m.level, side: t ? t.side : E.side(m), twist: t ? t.twist : E.twist(m.level, muted()), lives: m.lives, max: m.max, winner: m.winner,
      asked, at: t?.at ?? 0, of: t?.seq.length ?? 0, ask: mine ? E.step(t) : 0, q: mine ? t.asks?.[t.at] : undefined, locked: g.phase === 'lock',
      left: mine && g.phase === 'ask' && g.ends ? Math.max(0, g.ends - Date.now()) : 0, result: g.phase === 'done' ? t.result : '',
      // The card stays face down until the pattern starts.
      played: !!t?.card, cards: g.phase === 'ready' && t ? E.usable(m, p.team).map(({ id, kind }) => ({ id, kind })) : [],
      held: m.hands[p.team].map(c => c.kind),
      targets: t && p.team !== t.side ? teams()[t.side] : []
    };
  }
  function update() {
    if (g.phase === 'ready' && !g.m.turn) newTurn();
    store.set(KEY, g);
    const roster = g.players.map(({ pid, name, face, team, ch }) => ({ pid, name, face, team, ch }));
    const stamp = roster.map(p => p.pid + p.name + p.team + p.ch + (p.face || '').length + (p.face || '').slice(-24)).join();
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
  const scoreboard = () => `<div class="cr-scores">${[0, 1].map(t => `<div class="${TEAMS[t].cls} ${g.phase !== 'over' && E.side(g.m) === t ? 'turn' : ''}">${team(t)}${hearts(g.m.lives[t], g.m.max)}<small>🔗 ${g.m.score[t]} ${g.m.hands[t].length ? '· ' + '🃏'.repeat(g.m.hands[t].length) : ''}</small></div>`).join('')}</div>`;
  const pads = () => `<div class="cr-pads">${[0, 1, 2, 3].map(c => `<div class="cr-pad c${c} ${cur && !cur.mute && cur.c === c ? 'lit' : ''}">${COLOR[c][2]}</div>`).join('')}</div>`;
  const liar = () => `<div class="cr-liar">${cur?.word == null ? '<b>…</b>' : `<b class="t${cur.c}">${L(COLOR[cur.word][0], COLOR[cur.word][1])}</b>`}</div>`;
  const shape = () => `<div class="cr-shape">${cur && !cur.white ? `<b class="t${cur.ink ?? cur.c}">${COLOR[cur.shape ?? cur.c][2]}</b>` : ''}</div>`;
  function playing(t) {
    const view = t.words ? liar() : ['disguise', 'blackout'].includes(t.twist) ? shape() : pads();
    return `<div class="cr-play ${['white', 'fog', 'decoy', 'mute'].filter(k => cur?.[k]).join(' ')}">${view}</div>`;
  }
  const AWARD = { nerves: ['🧊', 'Steel Nerves', '강심장', 'most right answers', '정답 최다'], snapper: ['✂️', 'Snapper', '끊기 대장', 'most chains broken', '사슬 끊기 최다'], lightning: ['⚡', 'Lightning', '번개손', 'fastest answers', '가장 빠른 대답'] };
  function awards() {
    const won = E.awards(g.m);
    return `<div class="cr-awards">${Object.entries(AWARD).map(([k, a]) => {
      const list = won[k].map(by).filter(Boolean);
      return list.length ? `<div><b>${a[0]} ${L(a[1], a[2])}</b>${body(list[0])}<strong class="nm">${list.map(p => esc(p.name)).join(', ')}</strong><small>${L(a[3], a[4])}</small></div>` : '';
    }).join('')}</div>`;
  }
  function chain(showAll) {
    const t = g.m.turn;
    return `<div class="cr-chain">${t.seq.map((_, i) => {
      // Link i holds pattern step i, except on Mirror levels.
      const want = t.seq[t.twist === 'mirror' ? t.seq.length - 1 - i : i];
      const num = t.twist === 'mirror' ? t.seq.length - i : i + 1;
      const sh = t.asks?.[i] === 'shape', cls = sh ? 'sh' : 'c' + want, icon = COLOR[sh ? t.shapes[i] : want][2];
      if (i < t.at) return `<i class="cr-link on ${cls}" style="--i:${i}">${icon}</i>`;
      if (showAll) return `<i class="cr-link miss ${cls} ${i === t.at ? 'broke' : ''}" style="--i:${i}">${icon}</i>`;
      return `<i class="cr-link ${i === t.at && ['spin', 'ask', 'lock'].includes(g.phase) ? 'now' : ''}">${num}</i>`;
    }).join('')}</div>`;
  }

  const question = (q, n) => q === 'shape' ? L(`Shape number ${n}?`, `${n}번째 모양은?`) : L(`Colour number ${n}?`, `${n}번째 색은?`);
  function lobby() {
    const url = `${location.origin}${location.pathname}?game=chain&join=${g.code}`, q = qrcode(0, 'M');
    q.addData(url); q.make();
    const count = [0, 1].map(t => online().filter(p => p.team === t).length);
    const ready = count[0] >= 2 && count[1] >= 2;
    const card = p => person(p, `data-cr="swap" data-v="${esc(p.pid)}"`, `<small data-cr="kick" data-v="${esc(p.pid)}">✕${conns.has(p.pid) ? '' : ' 📵'}</small>`);
    const seg = (key, list) => `<div class="seg cr-seg">${list.map(([v, label]) => `<button data-cr="opt" data-k="${key}" data-v="${v}" class="${g.opts[key] === v ? 'on' : ''}">${label}</button>`).join('')}</div>`;
    return `<div class="lobby"><section class="panel center"><h2>${L('Scan to join', 'QR을 찍고 참가하세요')}</h2><div class="qr">${q.createSvgTag({ cellSize: 6, margin: 12, scalable: true })}</div><div class="code">${g.code}</div><a class="url" href="${url}" target="_blank">${url}</a></section>
      <section class="panel"><h2>${L('Players', '참가자')} (${g.players.length})</h2><p class="note">${L('Tap a player to change team.', '팀을 바꾸려면 사람을 누르세요.')}</p>
        ${[0, 1].map(t => `<div class="cr-col ${TEAMS[t].cls}"><h3>${team(t)}</h3><div class="cr-people">${members(t).map(card).join('')}</div></div>`).join('')}
        <button class="btn big" data-cr="start" ${ready ? '' : 'disabled'}>${ready ? L('Start the game', '게임 시작') : L('Each team needs 2+', '팀마다 2명 이상')}</button></section>
      <section class="panel"><h3>${L('First pattern', '첫 패턴 길이')}</h3>${seg('base', [[3, L('3 (easy)', '3 (쉬움)')], [4, '4'], [5, L('5 (hard)', '5 (어려움)')]])}
        <p class="note">${L('One longer every level. Big teams start long enough for everyone to have a turn (up to 6).', '단계마다 하나씩 길어져요. 인원이 많으면 모두 한 번씩 하도록 길게 시작해요 (최대 6).')}</p>
        <h3>${L('Time to answer', '대답 시간')}</h3>${seg('wait', [[6, L('6 s', '6초')], [10, L('10 s', '10초')], [15, L('15 s', '15초')], [0, L('No limit', '제한 없음')]])}
        <h3>${L('Game length', '게임 길이')}</h3>${seg('lives', [[2, L('Short (2 lives)', '짧게 (목숨 2)')], [3, L('Normal (3 lives)', '보통 (목숨 3)')]])}
        <p class="note">${g.opts.lives === 2 ? L('About 8 minutes', '약 8분') : L('About 12 minutes', '약 12분')}</p>
        <button class="btn ghost small" data-cr="quiet">${g.opts.quiet ? '🔇 ' + L('Sound off', '소리 끔') : '🔊 ' + L('Sound on', '소리 켬')}</button>${mascot(0, 'lobby-mascot')}</section></div>`;
  }
  function screen() {
    if (g.phase === 'lobby') return lobby();
    const m = g.m;
    if (g.phase === 'over') return `<h1 class="headline">${team(m.winner)} ${L('wins!', '승리!')}</h1>${moment(0)}${scoreboard()}${awards()}<div class="cr-people">${members(m.winner).map(p => person(p)).join('')}</div>
      <button class="btn big" data-cr="start">${L('Play again', '다시 하기')}</button><button class="btn ghost" data-cr="lobby">${L('Back to the lobby', '대기실로')}</button>`;
    const t = m.turn, info = TWIST[t ? t.twist : E.twist(m.level, muted())];
    const top = `${scoreboard()}<p class="cr-level">${badge(t ? t.twist : E.twist(m.level, muted()))} ${L(`Level ${m.level}`, `${m.level}단계`)} · ${L(info[0], info[1])}${t ? ` · 🔗 ${t.seq.length}` : ''}</p>`;
    if (!t) return `${top}<h2>${team(E.side(m))}: ${L('waiting for players to reconnect', '다시 접속하기를 기다려요')}</h2><button class="btn" data-cr="play">${L('Try again', '다시 시도')}</button>`;
    if (g.phase === 'ready') return `${top}<div class="cr-stage">${mascot(0, 'cr-side')}${g.redo ? `<div class="warn">${L('New pattern, no life lost.', '새 패턴이에요. 목숨은 그대로!')}</div>` : ''}<h2>${team(t.side)} ${L('get ready!', '준비!')}</h2><p class="cr-how">${L(info[2], info[3])}</p>
      <div class="cr-people">${members(t.side).map(p => person(p)).join('')}</div>
      <p class="note">${t.card ? '🃏 ' + L('A sabotage card is face down…', '방해 카드가 뒤집혀 있어요…') : m.hands[1 - t.side].some(c => c.from <= m.level) ? L(`${TEAMS[1 - t.side].en}: play a sabotage card now, on your phones`, `${TEAMS[1 - t.side].ko}: 지금 휴대폰에서 방해 카드를 쓰세요`) : L('No talking or pointing once it starts.', '시작하면 말하기와 손가락질 금지!')}</p>
      <button class="btn big" data-cr="play">▶ ${L('Play the pattern', '패턴 보기')}</button></div>`;
    if (g.phase === 'show') return `${top}<div class="cr-stage">${t.card ? `<div class="cr-side left">${cardArt(t.card.kind)}<b>${L(CARD[t.card.kind][1], CARD[t.card.kind][2])}</b></div>` : ''}<h2>${L('Watch carefully…', '잘 보세요…')}</h2>${playing(t)}<p class="cr-how">${L(info[2], info[3])}</p></div>`;
    if (g.phase === 'done') return `${top}<div class="cr-stage">${mascot(t.result === 'clear' ? 2 : 3, 'cr-side')}<h2>${t.result === 'clear' ? L('All links lit!', '모든 고리 성공!') : L('The chain broke!', '사슬이 끊겼어요!')}</h2>${t.result === 'snap' ? moment(1) : ''}${chain(true)}
      ${t.result === 'snap' ? `<p class="cr-how">${name(t.order[t.at])} ${t.wrong < 0 ? L('ran out of time', '시간 초과') : `${L('pressed', '누름:')} ${(t.asks?.[t.at] === 'shape' ? mark : chip)(t.wrong)}`} · ${L('it was', '정답:')} ${(t.asks?.[t.at] === 'shape' ? mark : chip)(E.wanted(t))}</p>` : ''}
      <button class="btn big" data-cr="next">${L('Next', '다음')} ▶</button></div>`;
    const who = by(g.phase === 'spin' ? spin : t.order[t.at]);
    const settled = g.phase !== 'spin';
    return `${top}${chain()}<div class="cr-spot ${settled ? 'settled' : ''}">${mascot(who ? 1 : 2, 'cr-side')}${who ? `${body(who, 'huge')}<h1 class="nm">${esc(who.name)}</h1>` : `<h1>✔ ${L('Link holds!', '연결!')}</h1>`}</div>
      <h2>${g.phase === 'spin' ? (who ? L('Who’s next…?', '다음은 누구…?') : '') : g.phase === 'ask' ? question(t.asks?.[t.at], E.step(t)) : L('Locked in…', '결정!…')}</h2>
      ${g.phase === 'ask' && g.ends ? `<div class="cr-bar"><i style="animation-duration:${g.opts.wait}s;animation-delay:-${g.from}s"></i></div>` : ''}
      ${g.phase === 'ask' ? `<button class="link" data-cr="other">${L('Phone stuck? Pick someone else', '휴대폰 문제? 다른 사람 고르기')}</button>` : ''}`;
  }
  function render() {
    if (!g) return;
    document.body.classList.add('host', 'chain');
    ambience('dusk');
    document.body.classList.toggle('cr-playing', g.phase !== 'lobby');
    const html = `<header><span class="brand">CHAIN REACTION</span><span>${L('Room', '방')} ${g.code}</span><span><button class="link" data-cr="full">⛶</button><button class="link" data-cr="quit">${g.phase === 'lobby' ? L('All games', '게임 목록') : L('End game', '게임 끝내기')}</button></span></header>${status ? `<div class="warn">${esc(status)}</div>` : ''}<main>${screen()}</main>`;
    if (html === last) return;
    last = html; app().innerHTML = html;
  }
  function hostClick(e) {
    const el = e.target.closest('[data-cr]');
    if (!el || el.disabled) return;
    const { cr, v, k } = el.dataset;
    switch (cr) {
      case 'full': document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); return;
      case 'swap': { const p = by(v); if (p) p.team = 1 - p.team; break; }
      case 'kick': if (!confirm(say(`Remove ${by(v).name}?`, `${by(v).name}님을 내보낼까요?`))) return; conns.get(v)?.send({ type: 'refused', why: 'The host removed you.' }); conns.delete(v); g.players = g.players.filter(p => p.pid !== v); break;
      case 'opt': g.opts[k] = +v; break;
      case 'quiet': g.opts.quiet = !g.opts.quiet; break;
      case 'start': return start();
      case 'play': if (g.phase === 'ready' && g.m.turn) return showPattern(); break;
      case 'other': {
        if (g.phase !== 'ask') return;
        const t = g.m.turn, rest = teams()[t.side].filter(id => id !== t.order[t.at]);
        if (!rest.length) return;
        t.order[t.at] = rest[Math.floor(random() * rest.length)];
        return ask();
      }
      case 'next': return next();
      case 'lobby': halt(); g.phase = 'lobby'; break;
      case 'quit': if (g.phase === 'lobby') { location.href = location.pathname; return; } if (!confirm(say('End this game and return to the lobby?', '게임을 끝내고 대기실로 갈까요?'))) return; halt(); g.phase = 'lobby'; break;
    }
    update();
  }

  /* ---------- Player (phone) ---------- */
  let code, me, link, conn, v, people = [], retry, refused = false, key = '', picking = '', buzzed = '', spots = [0, 1, 2, 3], spotsFor = '', sent = '', choosing = null;
  function join(room) {
    code = room.toUpperCase().replace(/[^A-Z0-9]/g, '');
    me = store.get('chain-player') || { pid: rand(20, 'abcdefghijklmnopqrstuvwxyz0123456789'), name: '', face: '' };
    // A face taken for another game in the collection can be reused.
    if (!me.face) { const other = ['cave', 'hues', 'coyote', 'spy', 'fake', 'boom', 'poker'].map(k => store.get(k + '-player')).find(x => x && x.face); if (other) Object.assign(me, { name: other.name, face: other.face }); }
    document.body.classList.add('phone', 'chain');
    // A character picture arrived. (Not while answering: redrawing would restart the countdown bar.)
    Sprites.onLoad(() => { if (choosing) return choosing.redraw(); if (v && !app().querySelector('.cr-bar')) { key = ''; show(); } });
    form();
    loadArt(() => { if (v && !choosing && !app().querySelector('.cr-bar')) { key = ''; show(); } }, PHONE_ART);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && v && !(conn && conn.open)) connect(); });
    document.addEventListener('click', phoneClick);
  }
  function form(problem = '') {
    key = ''; choosing = null;
    app().innerHTML = `<main class="join"><h2>Chain Reaction · ${esc(code)}</h2>${problem ? `<div class="warn">${esc(problem)}</div>` : ''}
      <p class="note">${L('Put your face in the circle. Drag to move, pinch to resize.', '원 안에 얼굴을 맞추세요. 끌어서 옮기고 두 손가락으로 크기를 바꿔요.')}</p><canvas id="cam" width="240" height="240"></canvas>
      <input id="zoom" type="range" min="1" max="4" step="0.05" value="1" aria-label="Zoom">
      <label class="btn ghost">📸 ${L('Take photo', '사진 찍기')}<input id="file" type="file" accept="image/*" capture="user" hidden></label>
      <form id="f"><input id="name" maxlength="14" placeholder="${say('Your name', '이름')}" required value="${esc(me.name)}"><button class="btn big">${L('Next: your character', '다음: 캐릭터 고르기')} ▶</button></form></main>`;
    const $ = id => document.getElementById(id), pic = Face.picker($('cam'), $('zoom'), $('file'), me.face);
    $('f').onsubmit = e => {
      e.preventDefault();
      if (!pic.ready()) return alert(say('Take a photo first!', '먼저 사진을 찍으세요!'));
      me.name = $('name').value.trim(); me.face = pic.save(); store.set('chain-player', me);
      UI.stayAwake();
      choose(L('Join game', '게임 참가'), () => {
        refused = false; app().innerHTML = `<main><p class="note">${L('Connecting… keep the TV screen open.', '연결 중… TV 화면을 켜 두세요.')}</p></main>`; connect();
      });
    };
  }
  /* The character screen, used before joining and from the waiting screen. */
  function choose(ok, then, cancel) {
    choosing = Characters.chooser(app(), {
      face: me.face, ch: me.ch, ok, cancel: cancel && (() => { choosing = null; cancel(); }),
      done: ch => { choosing = null; me.ch = ch; store.set('chain-player', me); then(); }
    });
    window.scrollTo(0, 0);
  }
  const hello = () => ({ type: 'hello', pid: me.pid, name: me.name, face: me.face, ch: me.ch });
  function connect() {
    clearTimeout(retry);
    if (link) { const old = link; link = null; old.destroy(); }
    const p = link = new Peer(window.PEER_OPTIONS);
    const again = () => { if (p === link && !refused) { clearTimeout(retry); retry = setTimeout(connect, 3000); } };
    retry = setTimeout(connect, 12000);
    p.on('open', () => {
      conn = p.connect(pid_(code), { reliable: true });
      conn.on('open', () => { clearTimeout(retry); key = ''; sent = ''; conn.send(hello()); });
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
  const who = id => people.find(p => p.pid === id) || { pid: id, name: '?', face: '' };

  function phone() {
    const p = who(v.me);
    if (v.waiting) return `<span class="cr-mine">${body(p, 'big')}</span>${team(v.team)}<button class="btn ghost" data-change>🎭 ${L('Change character', '캐릭터 바꾸기')}</button>${Face.button}<h2>${L('You’re in!', '참가 완료!')}</h2><p class="note">${L('Watch the TV and wait for the game to start.', 'TV를 보며 게임 시작을 기다리세요.')}</p>`;
    const top = `<div class="cr-me">${body(p, 'mini')}<div><b class="nm">${esc(p.name)}</b>${team(v.team)}</div>${hearts(v.lives[v.team], v.max)}</div>`;
    const info = TWIST[v.twist], ours = v.team === v.side;
    if (v.phase === 'over') return `${top}<h1>${v.winner === v.team ? L('🏆 You won!', '🏆 이겼어요!') : L('You lost this one.', '이번엔 졌어요.')}</h1>${v.winner === v.team ? moment(0) : mascot(3)}${team(v.winner)}`;
    if (v.phase === 'done') return `${top}<h1>${v.result === 'clear' ? L('🔗 Chain complete!', '🔗 연결 성공!') : L('💥 Snap!', '💥 끊어졌다!')}</h1>${mascot(v.result === 'clear' ? 2 : 3)}<button class="btn" data-p="next">${L('Next', '다음')} ▶</button>`;
    if (v.phase === 'ready') {
      const held = v.held.length ? `<p class="note">${L('Your team’s cards', '우리 팀 카드')}: ${v.held.map(cardArt).join(' ')}</p>` : '';
      if (ours) return `${top}<h1>${L('Your turn!', '우리 차례!')}</h1>${badge(v.twist)}<h2>${L(info[0], info[1])}</h2><p class="note">${L(info[2], info[3])}<br>${L('Remember it ALL. You don’t know which one is yours.', '전부 기억하세요. 어떤 걸 물어볼지 몰라요.')}</p><button class="btn big" data-p="play">▶ ${L('We’re ready', '준비 완료')}</button>${held}`;
      if (picking && v.cards.some(c => c.id === picking)) return `${top}<h2>🎯 ${L('Who gets their last link?', '마지막 고리는 누구에게?')}</h2><div class="cr-people">${v.targets.map(id => person(who(id), `data-p="victim" data-v="${esc(id)}"`)).join('')}</div><button class="link" data-p="back">${L('Cancel', '취소')}</button>`;
      const cards = v.cards.map(c => `<button class="cr-card" data-p="card" data-v="${esc(c.id)}" data-k="${c.kind}">${cardArt(c.kind)}<b>${L(CARD[c.kind][1], CARD[c.kind][2])}</b><small>${L(CARD[c.kind][3], CARD[c.kind][4])}</small></button>`).join('');
      return `${top}<h2>${team(v.side)} ${L('is up next', '차례예요')}</h2>${v.played ? `<p class="note">🃏 ${L('Card is down. Keep a straight face!', '카드를 냈어요. 표정 관리!')}</p>` : cards ? `<p class="note">${L('Sabotage them? Talk it over, then tap.', '방해할까요? 상의하고 누르세요.')}</p>${cards}` : held}`;
    }
    if (v.phase === 'show') return `${top}<h1>👀 ${L('Look at the TV!', 'TV를 보세요!')}</h1><p class="note">${L(info[2], info[3])}</p>`;
    if (v.asked === v.me) {
      if (v.locked || sent === `${v.level}|${v.side}|${v.at}`) return `${top}<h1>🔒 ${L('Locked in…', '결정!…')}</h1>`;
      return `${top}<h1>${question(v.q, v.ask)}</h1>${v.left ? `<div class="cr-bar"><i style="animation-duration:${(v.left / 1000).toFixed(2)}s"></i></div>` : ''}
        <div class="cr-pads phone-pads">${spots.map(c => `<button class="cr-pad ${v.q === 'shape' ? 'sh' : 'c' + c}" data-p="colour" data-v="${c}">${COLOR[c][2]}${v.q === 'shape' ? '' : `<small>${L(COLOR[c][0], COLOR[c][1])}</small>`}</button>`).join('')}</div>`;
    }
    if (v.asked) return `${top}${body(who(v.asked), 'big')}<h2><b class="nm">${esc(who(v.asked).name)}</b></h2><p class="note">${ours ? L('No helping!', '도와주기 금지!') : L('Stare at them. Hard.', '뚫어지게 쳐다보세요.')}</p>`;
    return `${top}${mascot(1)}<p class="note">${ours ? L('Who will it be…?', '누가 걸릴까…?') : L('Watch them sweat.', '긴장한 얼굴 구경!')}</p><p class="note">🔗 ${v.at} / ${v.of}</p>`;
  }
  function show() {
    // Shuffle levels move the buttons; every new link gets one new layout.
    const linkId = `${v.level}|${v.side}|${v.at}`;
    if (v.asked === v.me && spotsFor !== linkId) {
      spotsFor = linkId;
      spots = [0, 1, 2, 3];
      if (v.twist === 'shuffle') while (spots.every((c, i) => c === i)) spots.sort(() => random() - .5);
    }
    if (v.phase !== 'ready') picking = '';
    if (v.phase === 'show' || v.phase === 'ready') { sent = ''; spotsFor = ''; }
    // Stay on the character screen until the player is done, unless the game starts.
    if (choosing) { if (v.waiting) return; choosing = null; key = ''; }
    // The countdown bar runs by itself, so don't redraw just because the time changed.
    const same = JSON.stringify({ ...v, left: 0 }) + picking + sent;
    if (same === key) return;
    key = same;
    app().innerHTML = `<header><span class="brand">CHAIN REACTION</span><span class="nm">${esc(who(v.me).name)}</span></header><main class="join">${phone()}</main>`;
    const fix = app().querySelector('[data-face]');
    if (!fix) Face.close();
    const change = app().querySelector('[data-change]');
    if (change) change.onclick = () => {
      // Start from the character the TV is showing.
      me.ch = who(v.me).ch ?? me.ch;
      const back = () => { key = ''; show(); };
      choose(L('Save', '저장'), () => { send(hello()); people = people.map(p => p.pid === me.pid ? { ...p, ch: me.ch } : p); back(); }, back);
    };
    if (fix) fix.onclick = () => Face.editor(app().querySelector('.cr-mine .sf'), me.face, f => {
      me.face = f; store.set('chain-player', me); send(hello());
    });
    if (v.asked === v.me && !v.locked && buzzed !== linkId) { buzzed = linkId; navigator.vibrate?.([300, 100, 300, 100, 500]); }
  }
  function phoneClick(e) {
    if (!v) return;
    const el = e.target.closest('[data-p]');
    if (!el || el.disabled) return;
    const { p, v: val, k } = el.dataset;
    navigator.vibrate?.(40);
    if (p === 'colour') { sent = `${v.level}|${v.side}|${v.at}`; send({ type: 'colour', c: +val, at: v.at }); return show(); }
    if (p === 'card') { if (k !== 'victim') return send({ type: 'card', id: val }); picking = val; return show(); }
    if (p === 'victim') { send({ type: 'card', id: picking, victim: val }); picking = ''; return show(); }
    if (p === 'back') { picking = ''; return show(); }
    send({ type: p });
  }
  function landing(el) {
    const paint = () => { const s = el(); if (s) s.innerHTML = cover(); };
    paint(); loadArt(paint, ['cover']);
  }
  // Used only by the bot test page.
  const wanted = () => g?.m?.turn ? E.wanted(g.m.turn) : -1;
  return { wanted, host, join, landing, hasSaved: () => !!store.get(KEY) };
})();
