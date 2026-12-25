/* Coyote Chaos: a rhythm and memory party game. Unofficial family version inspired by Coyote (Exploding Kittens). */
window.Coyote = (function () {
  const { app, esc, store, rand, confetti, flash, ambience, burst } = UI;
  const E = CoyoteEngine, C = CoyoteCards;
  const pid_ = c => 'family-coyote-v1-' + c, KEY = 'coyote-host', MIN = 3, MAX = 10;
  const L = (en, ko) => `<span class="ht-en">${en}</span><span class="ht-ko">${ko}</span>`;
  const T = pair => L(esc(pair[0]), esc(pair[1]));
  const isKo = () => document.documentElement.lang === 'ko';
  const ask = (en, ko) => confirm(isKo() ? ko : en);
  const LOOKS = ['🐺', '🌵', '🦙', '🦝', '🐔', '🦎', '👽', '🐷'];

  /* ---------- pictures ---------- */
  const art = {};
  let assets = false;
  function loadArt(redraw) {
    Sprites.onLoad(redraw);
    if (assets) return;
    assets = true;
    Sprites.add('coyote', 'images/coyote/lobby');
    ['party', 'genz', 'kfun', 'tricks', 'moments'].forEach(k => Sprites.first('images/coyote/' + k).then(f => { if (f) { art[k] = f.url; redraw(); } }));
  }
  function picture(card) {
    const sheet = card.blank ? '' : card.type === 'action' ? card.pack : 'tricks';
    if (!art[sheet]) return `<span class="cy-pic stand"><em>${esc(card.icon)}</em></span>`;
    return `<span class="cy-pic" style="background-image:url(${art[sheet]});background-position:${(card.cell % 4) * 100 / 3}% ${Math.floor(card.cell / 4) * 100 / 3}%"></span>`;
  }
  const scene = (half, icon) => art.moments ? `<i class="cy-scene" style="background-image:url(${art.moments});background-position:0 ${half * 100}%"></i>` : `<i class="cy-scene stand">${icon}</i>`;
  const look = p => Sprites.figure('coyote', p.body % 8, p.face, LOOKS[p.body % 8], p.body * 47);
  const person = (p, attrs = '', extra = '') => `<button class="sp-person" ${attrs || 'disabled'}>${look(p)}<b class="nm">${esc(p.name)}</b>${extra}</button>`;

  /* A card: picture, what to shout, what to do, and any tricks stuck on it. */
  function card(c, o = {}) {
    const d = E.info(c), colour = d.type === 'action' || d.target === 'colour' ? C.COLOURS[d.colour][2] : d.type === 'attack' ? '#c31f3d' : '#3b2a1a';
    const badges = (o.effects || []).map(x => { const e = E.info(x); return `<i class="${e.type}" title="${esc(e.how[0])}">${esc(e.icon)}<span>${T(e.name)}</span></i>`; }).join('');
    const tag = o.act ? 'button' : 'div';
    return `<${tag} class="cy-card ${d.type} ${o.cls || ''}" style="--c:${colour}" ${o.act || ''}>${picture(d)}<b>${T(d.name)}</b>${o.how ? `<small>${T(d.how)}</small>` : ''}${badges ? `<span class="cy-badges">${badges}</span>` : ''}</${tag}>`;
  }

  /* ---------- rules and card list (TV and phones) ---------- */
  function guide(which) {
    let box = document.getElementById('cy-guide');
    if (!box) { box = document.createElement('div'); box.id = 'cy-guide'; document.body.appendChild(box); box.onclick = e => { if (e.target === box || e.target.closest('[data-close]')) box.remove(); }; }
    const rules = [
      ['👢👢👏', 'Stomp, stomp, then the next player does the next card: say the word and do the move. Then stomp, stomp again.', '쿵, 쿵! 그다음 차례인 사람이 다음 카드를 해요. 말하고 동작하기. 그리고 다시 쿵, 쿵!'],
      ['➡️', 'Cards go in order, one player each. Watch the TV to see whose turn it is.', '카드는 순서대로, 한 사람이 한 장씩. TV에서 차례를 확인해요.'],
      ['💥', 'Wrong move, wrong word, too slow, off the beat or talking out of turn is a mistake. The same line is played again.', '틀린 동작, 틀린 말, 느리거나 박자를 놓치거나 남의 차례에 말하면 실수! 같은 줄을 다시 해요.'],
      ['🃏', 'Get through the whole line and the next player draws 3 cards and adds 1.', '줄 끝까지 성공하면 다음 사람이 카드 3장 중 1장을 골라 추가해요.'],
      ['🐺', 'Coyote cards change the rules for everyone.', '코요테 카드는 모두의 규칙을 바꿔요.'],
      ['🎯', 'Attack cards stick to one player, or to one card.', '공격 카드는 한 사람이나 카드 한 장에 붙어요.'],
      ['❌❌❌', 'Three strikes and you are out. Last one standing wins. In team play, 3 shared strikes lose.', '실수 3번이면 탈락. 마지막까지 남으면 승리! 협동 모드는 팀 실수 3번이면 패배.'],
      ['🤝', 'Team play: finish a line with 9 actions and 3 tricks to win (Expert: 20 and 5).', '협동: 동작 9장과 특수 카드 3장이 있는 줄을 성공하면 승리 (고급: 20장과 5장).']
    ];
    const group = (title, list) => `<h3>${title}</h3><div class="cy-line">${list.map(c => card({ id: c.id, colour: 'blue' }, { how: true })).join('')}</div>`;
    box.innerHTML = `<div class="cy-sheet"><button class="btn ghost" data-close>✕ ${L('Close', '닫기')}</button>${which === 'rules'
      ? `<h2>${L('Rules', '규칙')}</h2>${rules.map(([i, en, ko]) => `<p><em>${i}</em><span>${L(en, ko)}</span></p>`).join('')}`
      : `<h2>${L('All the cards', '모든 카드')}</h2>${group(L('Party moves', '파티 동작'), C.PARTY)}${group(L('Gen Z moves', 'MZ 동작'), C.GENZ)}${group(L('K-fun moves', 'K-재미 동작'), C.KFUN)}${group(L('Coyote cards', '코요테 카드'), C.COYOTE)}${group(L('Attack cards', '공격 카드'), C.ATTACK)}`}</div>`;
  }
  const guideButtons = () => `<div class="cy-row"><button class="btn ghost small" data-guide="rules">📜 ${L('Rules', '규칙')}</button><button class="btn ghost small" data-guide="cards">🃏 ${L('Cards', '카드')}</button></div>`;
  document.addEventListener('click', e => { const b = e.target.closest('[data-guide]'); if (b) guide(b.dataset.guide); });

  /* ---------- the beat: stomp, stomp, clap ---------- */
  let audio, noise, pumping = null, nextAt = 0, beat = 0;
  let pending = [];
  const wake = () => { try { audio = audio || new AudioContext(); audio.resume(); } catch { } };
  function hiss(t, secs, freq, vol, type = 'bandpass') {
    if (!noise) {
      noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
      const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = audio.createBufferSource(), f = audio.createBiquadFilter(), v = audio.createGain();
    s.buffer = noise; f.type = type; f.frequency.value = freq; f.Q.value = .8;
    v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + secs);
    s.connect(f).connect(v).connect(audio.destination); s.start(t, Math.random() * .5); s.stop(t + secs);
  }
  function stomp(t) {
    const o = audio.createOscillator(), v = audio.createGain();
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + .16);
    v.gain.setValueAtTime(1, t); v.gain.exponentialRampToValueAtTime(.001, t + .28);
    o.connect(v).connect(audio.destination); o.start(t); o.stop(t + .3);
    hiss(t, .09, 260, .6, 'lowpass');
  }
  const clap = t => [0, .012, .026].forEach((d, i) => hiss(t + d, i === 2 ? .2 : .03, 1500, .75));
  /* One bar is four beats: stomp, stomp, CLAP (do your card), rest. Sounds are booked slightly ahead so they stay steady. */
  function startBeat() {
    stopBeat(); wake();
    if (!audio) return;
    beat = 0; nextAt = audio.currentTime + .15;
    pumping = setInterval(() => {
      while (nextAt < audio.currentTime + .12) {
        const b = beat % 4, bar = Math.floor(beat / 4), t = nextAt;
        if (b < 2) stomp(t); else if (b === 2) clap(t);
        pending.push(setTimeout(() => onBeat(bar, b), Math.max(0, (t - audio.currentTime) * 1000)));
        nextAt += 60 / g.opts.bpm; beat++;
      }
    }, 25);
  }
  function stopBeat() { clearInterval(pumping); pumping = null; pending.forEach(clearTimeout); pending = []; }

  /* ---------- Host (TV) ---------- */
  const BAR = '<!--beat-->';
  let g, peer, status = 'Connecting…', last = '', lastBar = '';
  const conns = new Map();
  const by = id => g.players.find(p => p.pid === id);
  const online = () => g.players.filter(p => conns.has(p.pid));
  const inGame = () => g.order.map(by).filter(Boolean);
  const playing = () => ['ready', 'play', 'judge', 'oops', 'pick', 'over'].includes(g.phase);

  function host(resume) {
    g = (resume && store.get(KEY)) || { code: rand(5, 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'), players: [], phase: 'lobby', order: [], opts: {} };
    g.opts = { mode: 'compete', expert: false, packs: ['party', 'genz', 'kfun'], blanks: false, bpm: 70, beat: true, faster: true, ...g.opts };
    // A reloaded page cannot carry on mid-beat, so the line starts again.
    if (['play', 'judge', 'oops'].includes(g.phase)) g.phase = 'ready';
    document.addEventListener('click', hostClick);
    document.addEventListener('pointerdown', wake);
    document.addEventListener('input', slide);
    document.addEventListener('keydown', e => { if (g.phase === 'play' && !g.opts.beat && (e.key === ' ' || e.key === 'ArrowRight') && !e.target.closest('button,input')) { e.preventDefault(); advance(); } });
    wake(); loadArt(() => { last = ''; render(); });
    open(); update(true);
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
    g.order = g.order.map(swap); g.first = swap(g.first);
    if (g.fails) g.fails = g.fails.map(swap);
    if (g.winners) g.winners = g.winners.map(swap);
    if (g.strikes && from in g.strikes) { g.strikes[to] = g.strikes[from]; delete g.strikes[from]; }
    (g.attacks || []).forEach(a => { if (a.pid === from) a.pid = to; });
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
          const used = k => g.players.filter(x => x.body === k).length;
          const body = [...Array(8).keys()].sort((a, b) => used(a) - used(b) || a - b)[0];
          g.players.push(p = { pid: id, name, body, wins: 0 });
        }
      }
      p.face = String(m.face || '').slice(0, 80000);
      c.pid = id; c.sentRoster = ''; conns.set(id, c); return update(true);
    }
    const p = by(c.pid);
    if (!p || conns.get(p.pid) !== c || !playing() || !g.order.includes(p.pid)) return;
    const living = E.alive(g).includes(p.pid);
    if (m.type === 'start' && g.phase === 'ready' && g.first === p.pid) begin();
    if (m.type === 'oops' && living && ['play', 'judge'].includes(g.phase)) oops([p.pid]);
    else if (m.type === 'oops' && living && g.phase === 'oops' && !g.guilty.includes(p.pid)) { g.guilty.push(p.pid); update(); }
    if (m.type === 'place' && g.phase === 'pick' && g.first === p.pid && E.place(g, m.u, m.where || {}, m.blank)) added();
  }

  function deal() {
    const list = online().map(p => p.pid);
    if (list.length < MIN || !g.opts.packs.length) return;
    E.start(g, list); g.added = null; wake();
    flash('Coyote Chaos!', isKo() ? '카드를 외워요' : 'Learn the line', 'day'); update();
  }

  /* ---------- playing the line ---------- */
  let seq = [], step = -1;
  const speed = () => g.opts.bpm;
  function begin() {
    seq = E.sequence(g); step = -1; g.phase = 'play'; g.added = null;
    update();
    if (g.opts.beat) startBeat();
  }
  /* Bar 0 is the count-in. After that each bar belongs to one card. */
  function onBeat(bar, b) {
    if (g.phase !== 'play') return;
    if (b === 0) {
      const want = bar - 1;
      if (want >= seq.length) return finish();
      if (want >= 0 && want !== step) { step = want; update(); }
    }
    const el = document.querySelector('.cy-beat');
    if (el) el.dataset.b = b;
  }
  function advance() { if (step + 1 >= seq.length) return finish(); step++; update(); }
  function finish() { stopBeat(); g.phase = 'judge'; update(); }
  function oops(pids) { stopBeat(); g.guilty = pids; g.phase = 'oops'; flash('OOPS!', '', 'blood'); buzz(); update(); }
  function buzz() {
    wake(); if (!audio) return;
    const t = audio.currentTime, o = audio.createOscillator(), v = audio.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(220, t); o.frequency.linearRampToValueAtTime(90, t + .7);
    v.gain.setValueAtTime(.25, t); v.gain.exponentialRampToValueAtTime(.001, t + .8);
    o.connect(v).connect(audio.destination); o.start(t); o.stop(t + .8);
  }
  function strike() {
    E.fail(g, g.guilty || []); g.guilty = [];
    if (g.phase === 'over') return over();
    flash('Again!', isKo() ? '같은 줄 다시' : 'Same line, from the top', 'night'); update();
  }
  function nailed() {
    E.success(g);
    if (g.phase === 'over') return over();
    if (g.opts.faster) g.opts.bpm = Math.min(130, g.opts.bpm + 3);
    flash('Nailed it!', '', 'save'); burst(['🐺', '✨', '🎉']); update();
  }
  function added() {
    const d = E.info(g.added);
    flash(d.name[isKo() ? 1 : 0], isKo() ? '새 카드!' : 'New card!', d.type === 'attack' ? 'blood' : 'day'); update();
  }
  function over() {
    g.winners.forEach(id => { const p = by(id); if (p) p.wins++; });
    confetti(); burst(['🏆', '🐺', '⭐'], 40); update();
  }

  /* ---------- sending to phones ---------- */
  function view(p) {
    const base = { phase: g.phase, me: p.pid, mode: g.opts.mode };
    if (!playing() || !g.order.includes(p.pid)) return { ...base, waiting: true };
    const living = E.alive(g);
    return {
      ...base, round: g.round, first: g.first, line: g.line, mods: g.mods, attacks: g.attacks, added: g.added,
      strikes: g.strikes, team: g.team, living, winners: g.winners,
      step: g.phase === 'play' ? step : -1, seq: ['play', 'ready'].includes(g.phase) ? E.sequence(g) : [],
      drawn: g.phase === 'pick' && g.first === p.pid ? g.drawn : [], guilty: g.phase === 'oops' ? g.guilty : []
    };
  }
  /* Faces are big, so the player list only goes out when it changes, not on every beat. */
  function update(people) {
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
  const seg = (key, list, val) => `<div class="seg">${list.map(([v, label]) => `<button data-cy="opt" data-k="${key}" data-v="${v}" class="${String(val) === String(v) ? 'on' : ''}">${label}</button>`).join('')}</div>`;
  const beatBox = () => BAR;
  const barHtml = () => `<div class="cy-beatbar">
    <button class="btn ${g.opts.beat ? '' : 'ghost'} small" data-cy="beat">🥁 ${g.opts.beat ? L('Beat ON', '박자 켜짐') : L('Beat OFF', '박자 꺼짐')}</button>
    <label><span>${L('Slow', '느리게')}</span><input type="range" id="bpm" min="45" max="130" value="${speed()}" aria-label="Beat speed"><span>${L('Fast', '빠르게')}</span></label>
    <b><span id="bpm-n">${speed()}</span> BPM</b>
    ${g.phase === 'play' ? '' : `<button class="btn ghost small" data-cy="test">${pumping ? '⏹' : '▶'} ${L('Try the beat', '박자 듣기')}</button>`}</div>`;
  const marks = pid => g.opts.mode === 'coop' ? '' : `<small class="cy-strikes">${[0, 1, 2].map(i => i < (g.strikes[pid] || 0) ? '❌' : '⚪').join('')}</small>`;
  function seats(current, act) {
    const living = E.alive(g);
    return `<div class="sp-people cy-seats">${inGame().map(p => {
      const out = !living.includes(p.pid);
      const stuck = g.attacks.filter(a => a.pid === p.pid).map(a => E.info(a).icon).join('');
      const cls = [current === p.pid ? 'now' : '', out ? 'out' : '', (g.phase === 'oops' && g.guilty.includes(p.pid)) ? 'guilty' : ''].join(' ');
      return `<span class="${cls}">${person(p, act && !out ? `data-cy="${act}" data-v="${esc(p.pid)}"` : '', marks(p.pid) + (stuck ? `<small class="cy-stuck">${esc(stuck)}</small>` : ''))}</span>`;
    }).join('')}</div>`;
  }
  const modStrip = () => g.mods.length || g.attacks.length ? `<div class="cy-mods">${[...g.mods, ...g.attacks].map(m => {
    const d = E.info(m), who = m.pid && by(m.pid);
    return `<i class="${d.type}">${esc(d.icon)} <b>${T(d.name)}</b>${who ? ` → <span class="nm">${esc(who.name)}</span>` : ''} <small>${T(d.how)}</small></i>`;
  }).join('')}</div>` : '';
  const lineUp = (current = 0) => `<div class="cy-line">${g.line.map(c => card(c, { effects: E.effects(g, c), cls: c.u === current ? 'now' : g.added?.u === c.u ? 'new' : '' })).join('')}</div>`;

  function screen() {
    const o = g.opts;
    if (g.phase === 'lobby') {
      const url = `${location.origin}${location.pathname}?game=coyote&join=${g.code}`, q = qrcode(0, 'M'), n = online().length;
      q.addData(url); q.make();
      const pack = (k, label) => `<button data-cy="pack" data-v="${k}" class="${o.packs.includes(k) ? 'on' : ''}">${label}</button>`;
      return `<div class="lobby"><section class="panel center">${scene(0, '🐺')}<h2>${L('Scan to join', 'QR을 찍고 참가하세요')}</h2><div class="qr">${q.createSvgTag({ cellSize: 6, margin: 12, scalable: true })}</div><div class="code">${g.code}</div><a class="url" href="${url}" target="_blank">${url}</a></section>
        <section class="panel"><h2>${L('Players', '참가자')} (${g.players.length})</h2><div class="sp-people">${g.players.map(p => person(p, `data-cy="kick" data-v="${esc(p.pid)}" title="Tap to remove"`, p.wins ? `<small>★ ${p.wins}</small>` : '')).join('')}</div>
        <h3>${L('How to win', '게임 방식')}</h3>${seg('mode', [['compete', L('Last one standing', '서바이벌')], ['coop', L('Team play', '협동')]], o.mode)}
        ${o.mode === 'coop' ? seg('expert', [[false, L('Normal', '보통')], [true, L('Expert', '고급')]], o.expert) : ''}
        <h3>${L('Card packs', '카드 팩')}</h3><div class="seg cy-packs">${pack('party', '🐔 ' + L('Party', '파티'))}${pack('genz', '💅 ' + L('Gen Z', 'MZ'))}${pack('kfun', '🫰 ' + L('K-fun', 'K-재미'))}</div>
        <h3>${L('Blank cards (write your own)', '빈 카드 (직접 만들기)')}</h3>${seg('blanks', [[false, L('Off', '끄기')], [true, L('On', '켜기')]], o.blanks)}
        <h3>${L('Get faster each clean round', '성공할 때마다 빨라지기')}</h3>${seg('faster', [[true, L('On', '켜기')], [false, L('Off', '끄기')]], o.faster)}
        ${beatBox()}
        <button class="btn big" data-cy="start" ${n < MIN || !o.packs.length ? 'disabled' : ''}>${n < MIN ? L(`Need ${MIN - n} more`, `${MIN - n}명 더 필요해요`) : !o.packs.length ? L('Pick a card pack', '카드 팩을 고르세요') : L('Start the game', '게임 시작')}</button>
        ${guideButtons()}</section></div>`;
    }
    const first = by(g.first), name = p => `<b class="nm">${esc(p ? p.name : '?')}</b>`;
    const team = g.opts.mode === 'coop' ? `<p class="cy-team">${L('Team strikes', '팀 실수')}: ${[0, 1, 2].map(i => i < g.team ? '❌' : '⚪').join('')} · ${L('Goal', '목표')}: 🎬 ${g.line.length}/${o.expert ? 20 : 9} + 🐺 ${g.mods.length + g.attacks.length}/${o.expert ? 5 : 3}</p>` : '';
    if (g.phase === 'ready') {
      const fresh = g.added && E.info(g.added);
      return `<h2>${L('Round', '라운드')} ${g.round}</h2>${fresh ? `<div class="cy-new">${card(g.added, { how: true })}</div>` : ''}${team}
        <p class="note">${name(first)} ${L('goes first. Look at the line, then start!', '님부터! 줄을 외우고 시작하세요.')}</p><button class="btn big" data-cy="begin">▶ ${L('Start the round', '라운드 시작')}</button>${modStrip()}${lineUp()}${beatBox()}${seats(g.first)}${guideButtons()}`;
    }
    if (g.phase === 'play') {
      const s = seq[step], c = s && g.line.find(x => x.u === s.u), who = s && by(s.pid), nx = seq[step + 1], nextWho = step < 0 ? by(seq[0].pid) : nx && by(nx.pid);
      return `<div class="cy-play"><div class="cy-stage"><div class="cy-beat" data-b=""><i>👢</i><i>👢</i><i>👏</i><i></i></div>
        ${c ? `<h1>${s.everyone ? L('EVERYBODY!', '다 같이!') : name(who)}</h1><div class="cy-hero">${card(c, { effects: E.effects(g, c, s.pid), how: true })}</div>`
          : `<h1>${L('Get ready…', '준비…')}</h1><div class="cy-hero count">${name(nextWho)} ${L('goes first', '님 먼저')}</div>`}
        ${step >= 0 && nextWho ? `<p class="note">${L('Next', '다음')}: ${name(nextWho)}</p>` : ''}
        <div class="cy-row">${g.opts.beat ? '' : `<button class="btn big" data-cy="advance">${L('Next card', '다음 카드')} ▶</button>`}<button class="btn big cy-oops" data-cy="oops">💥 ${L('OOPS!', '틀렸다!')}</button></div></div>
        <div class="cy-board">${seats(s?.pid, 'blame')}${lineUp(s?.u)}</div></div>${beatBox()}`;
    }
    if (g.phase === 'judge') {
      return `<h1>${L('Did everyone get it?', '모두 성공했나요?')}</h1><div class="cy-row"><button class="btn big cy-yes" data-cy="nailed">✅ ${L('Nailed it!', '성공!')}</button><button class="btn big cy-oops" data-cy="oops">💥 ${L('Someone messed up', '누가 틀렸어요')}</button></div>${lineUp()}${seats('', 'blame')}`;
    }
    if (g.phase === 'oops') {
      return `<h1>${L('Who messed up?', '누가 틀렸나요?')}</h1><p class="note">${L('Tap everyone who made a mistake.', '실수한 사람을 모두 누르세요.')}</p>${seats('', 'blame')}
        <div class="cy-row"><button class="btn big cy-oops" data-cy="strike" ${g.guilty.length ? '' : 'disabled'}>❌ ${L('Give strikes and replay', '실수 처리하고 다시')}</button><button class="btn big ghost" data-cy="nobody">${L('Nobody: replay', '없음: 다시 하기')}</button></div>`;
    }
    if (g.phase === 'pick') {
      return `<h1>${L('Nailed it!', '성공!')}</h1><p class="note">${name(first)} ${L('is choosing a new card on their phone…', '님이 휴대폰에서 새 카드를 고르는 중…')}</p>${modStrip()}${lineUp()}${seats(g.first)}
        <button class="link" data-cy="auto">${L('Phone not working? Pick for them', '휴대폰이 안 되나요? 대신 고르기')}</button>`;
    }
    const won = g.winners.map(by).filter(Boolean);
    return `<h1 class="headline">${!won.length ? L('The coyote wins!', '코요테의 승리!') : won.length > 1 ? L('Winners!', '우승자들!') : L('Winner!', '우승!')}</h1>${scene(1, won.length ? '🏆' : '🐺')}
      <div class="sp-people cy-winners">${won.map(p => person(p)).join('')}</div>${seats('')}<p class="note">${L('Longest line', '줄 길이')}: ${g.line.length}</p>
      <button class="btn big" data-cy="again">${L('Play again', '다시 하기')}</button><button class="btn ghost" data-cy="lobby">${L('Change settings', '설정 바꾸기')}</button>`;
  }

  function render() {
    if (!g) return;
    document.body.classList.add('host', 'coyote');
    ambience('dusk');
    const html = `<header><span class="brand">COYOTE CHAOS</span><span>${L('Room', '방')} ${g.code}</span><span><button class="link" data-cy="full">⛶</button><button class="link" data-cy="quit">${g.phase === 'lobby' ? L('All games', '게임 목록') : L('End game', '게임 끝내기')}</button></span></header>${status ? `<div class="warn">${esc(status)}</div>` : ''}${screen()}`;
    if (!document.getElementById('cy-a')) { app().innerHTML = '<div id="cy-a"></div><div id="cy-bar"></div><div id="cy-b"></div>'; last = lastBar = ''; }
    let [top, bottom = ''] = html.split(BAR);
    const $ = id => document.getElementById(id);
    /* The beat slider lives in its own box, so a new card on the beat never pulls it out from under a finger. */
    const bar = html.includes(BAR) ? barHtml() : '', stamp = bar.replace(/value="\d+"|<span id="bpm-n">\d+/g, '');
    if (stamp !== lastBar) { lastBar = stamp; $('cy-bar').innerHTML = bar; }
    else if (bar) { $('bpm-n').textContent = g.opts.bpm; if (document.activeElement !== $('bpm')) $('bpm').value = g.opts.bpm; }
    if (top + BAR + bottom === last) return;
    last = top + BAR + bottom;
    $('cy-a').innerHTML = top; $('cy-b').innerHTML = bottom;
  }
  /* Dragging the slider must not redraw the page under the finger. */
  function slide(e) {
    if (e.target.id !== 'bpm') return;
    g.opts.bpm = +e.target.value;
    document.getElementById('bpm-n').textContent = g.opts.bpm;
    store.set(KEY, g);
  }
  let testing = false;
  function testBeat(on) {
    testing = on;
    if (!on) return stopBeat();
    startBeat();
  }
  function autoPick() {
    const c = g.drawn.find(x => E.info(x).type === 'action' && x.id !== 'blank') || g.drawn[0];
    const d = E.info(c), where = d.type === 'action' ? { slot: g.line.length } : { on: g.line[0].u };
    if (E.place(g, c.u, where, { text: 'WOO!' })) added();
  }
  function hostClick(e) {
    const el = e.target.closest('[data-cy]');
    if (!el || el.disabled) return;
    const { cy, v, k } = el.dataset;
    if (testing && cy !== 'test' && cy !== 'full') testBeat(false);
    switch (cy) {
      case 'full': document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); return;
      case 'opt': g.opts[k] = v === 'true' ? true : v === 'false' ? false : v; break;
      case 'pack': g.opts.packs = g.opts.packs.includes(v) ? g.opts.packs.filter(x => x !== v) : [...g.opts.packs, v]; break;
      case 'beat': g.opts.beat = !g.opts.beat; if (g.phase === 'play') { if (g.opts.beat) { seq = E.sequence(g); step = -1; startBeat(); } else stopBeat(); } break;
      case 'test': testBeat(!testing); last = ''; return render();
      case 'kick': if (!ask(`Remove ${by(v).name}?`, `${by(v).name}님을 내보낼까요?`)) return; conns.get(v)?.send({ type: 'refused', why: 'The host removed you.' }); conns.delete(v); g.players = g.players.filter(p => p.pid !== v); return update(true);
      case 'start': case 'again': if (cy === 'again' && online().length < MIN) { g.phase = 'lobby'; break; } return deal();
      case 'begin': return begin();
      case 'advance': return advance();
      case 'oops': return oops([]);
      case 'blame':
        if (g.phase !== 'oops') return oops([v]);
        g.guilty = g.guilty.includes(v) ? g.guilty.filter(x => x !== v) : [...g.guilty, v]; break;
      case 'strike': return strike();
      case 'nobody': g.phase = 'ready'; break;
      case 'nailed': return nailed();
      case 'auto': return autoPick();
      case 'lobby': g.phase = 'lobby'; break;
      case 'quit': if (g.phase === 'lobby') { location.href = location.pathname; return; } if (!ask('End this game and return to the lobby?', '게임을 끝내고 대기실로 갈까요?')) return; stopBeat(); g.phase = 'lobby'; break;
    }
    update();
  }

  /* ---------- Player (phone) ---------- */
  let code, me, link, conn, v, people = [], retry, refused = false, key = '', chosen = 0, turn = '';
  const draft = { text: '', how: '' };
  function join(room) {
    code = room.toUpperCase().replace(/[^A-Z0-9]/g, '');
    me = store.get('coyote-player') || { pid: rand(20, 'abcdefghijklmnopqrstuvwxyz0123456789'), name: '', face: '' };
    // A face taken for another game in the collection can be reused.
    if (!me.face) { const other = store.get('spy-player') || store.get('fake-player') || store.get('boom-player') || store.get('poker-player'); if (other) Object.assign(me, { name: other.name, face: other.face }); }
    document.body.classList.add('phone', 'coyote');
    loadArt(() => { key = ''; if (v) show(); });
    form();
    document.addEventListener('visibilitychange', () => { if (!document.hidden && v && !(conn && conn.open)) connect(); });
    document.addEventListener('input', e => { if (e.target.id === 'cy-text') draft.text = e.target.value; if (e.target.id === 'cy-how') draft.how = e.target.value; });
    document.addEventListener('click', phoneClick);
  }
  function form(problem = '') {
    key = '';
    app().innerHTML = `<main class="join"><h2>Coyote Chaos · ${esc(code)}</h2>${problem ? `<div class="warn">${esc(problem)}</div>` : ''}
      <p class="note">${L('Put your face in the circle. Drag to move, pinch to resize.', '원 안에 얼굴을 맞추세요. 끌어서 옮기고 두 손가락으로 크기를 바꿔요.')}</p><canvas id="cam" width="240" height="240"></canvas>
      <input id="zoom" type="range" min="1" max="4" step="0.05" value="1" aria-label="Zoom">
      <label class="btn ghost">📸 ${L('Take photo', '사진 찍기')}<input id="file" type="file" accept="image/*" capture="user" hidden></label>
      <form id="f"><input id="name" maxlength="14" placeholder="${isKo() ? '이름' : 'Your name'}" required value="${esc(me.name)}"><button class="btn big">${L('Join game', '게임 참가')}</button></form></main>`;
    const $ = id => document.getElementById(id), pic = Face.picker($('cam'), $('zoom'), $('file'), me.face);
    $('f').onsubmit = e => {
      e.preventDefault();
      if (!pic.ready()) return alert(isKo() ? '먼저 사진을 찍으세요!' : 'Take a photo first!');
      me.name = $('name').value.trim(); me.face = pic.save(); store.set('coyote-player', me);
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

  /* The line on a phone, optionally with places to tap. */
  function phoneLine(mode) {
    const hi = v.step >= 0 ? v.seq[v.step]?.u : 0;
    const slot = i => `<button class="cy-slot" data-slot="${i}">＋ ${L('Put it here', '여기에 넣기')}</button>`;
    return `<div class="cy-line">${mode === 'slot' ? slot(0) : ''}${v.line.map((c, i) => card(c, { effects: E.effects(v, c), cls: c.u === hi ? 'now' : v.added?.u === c.u ? 'new' : '', act: mode === 'target' ? `data-on="${c.u}"` : '' }) + (mode === 'slot' ? slot(i + 1) : '')).join('')}</div>`;
  }
  const tricks = () => [...v.mods, ...v.attacks].map(m => { const d = E.info(m); return `<i class="${d.type}">${esc(d.icon)} <b>${T(d.name)}</b>${m.pid ? ` → <span class="nm">${esc(who(m.pid).name)}</span>` : ''} <small>${T(d.how)}</small></i>`; }).join('');

  function picking() {
    const c = v.drawn.find(x => x.u === chosen);
    if (!c) return `<h2>${L('Pick 1 new card', '새 카드 1장 고르기')}</h2><div class="cy-hand">${v.drawn.map(x => card(x, { how: true, act: `data-take="${x.u}"` })).join('')}</div>${phoneLine()}`;
    const d = E.info(c);
    let now;
    if (c.id === 'blank') now = `<p class="note">${L('Write your own card, then tap where it goes.', '카드를 직접 쓰고, 넣을 곳을 누르세요.')}</p><input id="cy-text" maxlength="18" placeholder="${isKo() ? '외칠 말' : 'Word to shout'}" value="${esc(draft.text)}"><input id="cy-how" maxlength="60" placeholder="${isKo() ? '동작 설명' : 'The move'}" value="${esc(draft.how)}">${phoneLine('slot')}`;
    else if (d.type === 'action') now = `<p class="note">${L('Where in the line? Tap a spot.', '줄의 어디에 넣을까요? 자리를 누르세요.')}</p>${phoneLine('slot')}`;
    else if (d.type === 'attack') now = `<p class="note">${L('Who or what gets it? Tap a player or a card.', '누구에게 붙일까요? 사람이나 카드를 누르세요.')}</p><div class="sp-people">${v.living.map(id => person(who(id), `data-pid="${esc(id)}"`)).join('')}</div>${phoneLine('target')}`;
    else if (d.target === 'card') now = `<p class="note">${L('Tap the card to put it on.', '붙일 카드를 누르세요.')}</p>${phoneLine('target')}`;
    else now = `<button class="btn big" data-play>🐺 ${L('Play it!', '사용하기!')}</button>${phoneLine()}`;
    return `${card(c, { how: true })}<button class="link" data-take="0">← ${L('Choose a different card', '다른 카드 고르기')}</button>${now}`;
  }

  function phone() {
    const p = who(v.me);
    if (v.waiting) return `${person(p)}${Face.button}<h2>${L('You’re in!', '참가 완료!')}</h2><p class="note">${L('Watch the TV and wait for the next game.', 'TV를 보며 다음 게임을 기다리세요.')}</p>${guideButtons()}`;
    const out = !v.living.includes(v.me), mine = v.first === v.me;
    const lives = v.mode === 'coop' ? `${L('Team', '팀')} ${[0, 1, 2].map(i => i < v.team ? '❌' : '⚪').join('')}` : [0, 1, 2].map(i => i < (v.strikes[v.me] || 0) ? '❌' : '⚪').join('');
    const top = `<div class="cy-me">${look(p)}<b class="nm">${esc(p.name)}</b><span>${lives}</span></div>${out ? `<p class="warn">${L('You are out! Watch for mistakes and cheer.', '탈락! 실수를 잡아내고 응원해요.')}</p>` : ''}`;
    const strip = v.mods.length || v.attacks.length ? `<div class="cy-mods">${tricks()}</div>` : '';
    if (v.phase === 'over') return `${top}<h1>${v.winners.includes(v.me) ? L('🏆 You won!', '🏆 이겼어요!') : v.winners.length ? L('Game over', '게임 끝') : L('The coyote wins!', '코요테의 승리!')}</h1><div class="sp-people">${v.winners.map(id => person(who(id))).join('')}</div>${guideButtons()}`;
    if (v.phase === 'pick') return top + (mine && v.drawn.length ? picking() : `<h2><span class="nm">${esc(who(v.first).name)}</span> ${L('is choosing a card…', '님이 카드를 고르는 중…')}</h2>${strip}${phoneLine()}${guideButtons()}`);
    if (v.phase === 'oops') return `${top}<h1>${L('OOPS!', '틀렸다!')}</h1>${out ? '' : v.guilty.includes(v.me) ? `<p class="note">${L('Owned up. Watch the TV.', '자백 완료. TV를 보세요.')}</p>` : `<button class="btn ghost" data-oops>🙋 ${L('It was me too', '저도 틀렸어요')}</button>`}${phoneLine()}`;
    if (v.phase === 'judge') return `${top}<h2>${L('Did everyone get it?', '모두 성공했나요?')}</h2>${out ? '' : `<button class="btn ghost" data-oops>🙋 ${L('I messed up', '제가 틀렸어요')}</button>`}${phoneLine()}`;
    if (v.phase === 'ready') {
      const turns = v.seq.filter(s => s.pid === v.me || s.everyone).map(s => v.seq.indexOf(s) + 1);
      return `${top}${v.added ? `<p class="note">${L('New card!', '새 카드!')}</p>${card(v.added, { how: true })}` : ''}
        ${mine ? `<button class="btn big" data-start>▶ ${L('You go first: start!', '내가 먼저: 시작!')}</button>` : `<p class="note"><span class="nm">${esc(who(v.first).name)}</span> ${L('goes first.', '님부터 시작해요.')}</p>`}
        ${turns.length ? `<p class="note">${L('Your cards', '내 카드')}: <b>#${turns.join(', #')}</b></p>` : ''}${strip}${phoneLine()}${guideButtons()}`;
    }
    const s = v.seq[v.step], c = s && v.line.find(x => x.u === s.u), now = s && (s.pid === v.me || s.everyone) && !out;
    const nx = v.seq[v.step + 1], soon = !now && !out && nx && (nx.pid === v.me || nx.everyone);
    return `${top}<div class="cy-turn ${now ? 'now' : soon ? 'soon' : ''}">${now ? L('YOUR TURN!', '내 차례!') : soon ? L('You’re next…', '다음이 나!') : s ? `<span class="nm">${esc(who(s.pid).name)}</span>` : L('Get ready…', '준비…')}</div>
      ${c ? card(c, { effects: E.effects(v, c, s.pid), how: true, cls: 'big' }) : ''}
      ${out ? '' : `<button class="btn ghost" data-oops>🙋 ${L('I messed up', '제가 틀렸어요')}</button>`}${phoneLine()}`;
  }

  function show() {
    const html = phone();
    if (html === key) return;
    key = html;
    const at = scrollY;
    app().innerHTML = `<header><span class="brand">COYOTE</span><span class="nm">${esc(who(v.me).name)}</span></header><main class="join">${html}</main>`;
    scrollTo(0, at);
    if (v.phase !== 'pick') chosen = 0;
    const fix = app().querySelector('[data-face]');
    if (!fix) Face.close();
    else fix.onclick = () => Face.editor(app().querySelector('.sp-person > span'), me.face, face => {
      me.face = face; store.set('coyote-player', me);
      send({ type: 'hello', pid: me.pid, name: me.name, face });
    });
    // Buzz when it becomes your turn.
    const s = v.seq?.[v.step], now = v.phase === 'play' && s && (s.pid === v.me || s.everyone) ? 'go' + v.step : v.phase === 'pick' && v.first === v.me ? 'pick' + v.round : '';
    if (now && now !== turn) navigator.vibrate?.(150);
    turn = now;
  }
  function place(where) {
    const c = v.drawn.find(x => x.u === chosen);
    if (!c) return;
    if (c.id === 'blank' && !draft.text.trim()) return alert(isKo() ? '외칠 말을 먼저 쓰세요.' : 'Write the word to shout first.');
    send({ type: 'place', u: chosen, where, blank: c.id === 'blank' ? { ...draft } : undefined });
    chosen = 0; draft.text = draft.how = '';
  }
  function phoneClick(e) {
    if (!v) return;
    const el = e.target.closest('[data-take],[data-slot],[data-on],[data-pid],[data-play],[data-start],[data-oops]');
    if (!el || el.closest('#cy-guide')) return;
    const d = el.dataset;
    if ('take' in d) { chosen = +d.take; show(); scrollTo(0, 0); }
    else if ('slot' in d) place({ slot: +d.slot });
    else if ('on' in d) place({ on: +d.on });
    else if ('pid' in d) place({ pid: d.pid });
    else if ('play' in d) place({});
    else if ('start' in d) send({ type: 'start' });
    else if ('oops' in d) send({ type: 'oops' });
  }
  function landing(el) {
    const draw = () => { const s = el(); if (s) s.innerHTML = scene(0, '🐺'); };
    loadArt(draw); draw();
  }
  return { host, join, landing, hasSaved: () => !!store.get(KEY) };
})();
