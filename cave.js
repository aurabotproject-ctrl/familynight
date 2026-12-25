/* Caveman Poets: talk in tiny words. Unofficial family version inspired by Poetry for Neanderthals. */
window.Cave = (function () {
  const { app, esc, store, rand, confetti, flash, ambience, burst } = UI;
  const pid_ = c => 'family-cave-v1-' + c, KEY = 'cave-host', USED = 'cave-used', MIN = 4, MAX = 12;
  const L = (en, ko) => `<span class="ht-en">${en}</span><span class="ht-ko">${ko}</span>`;
  const isKo = () => document.documentElement.lang === 'ko';
  const say = (en, ko) => isKo() ? ko : en;
  const ask = (en, ko) => confirm(say(en, ko));
  const LOOKS = ['🦣', '🐯', '🦖', '🌋', '🦤', '🍖', '🐢', '🔥'];
  const TEAMS = [
    { en: 'Team Glad', ko: '기쁨 팀', icon: '😄', cls: 'glad' },
    { en: 'Team MAD', ko: '화남 팀', icon: '😡', cls: 'mad' }
  ];
  const JUDGE = 2;
  const team = i => `<span class="cv-team ${TEAMS[i].cls}">${TEAMS[i].icon} ${L(TEAMS[i].en, TEAMS[i].ko)}</span>`;
  const random = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;

  /* ---------- pictures ---------- */
  const art = {};
  let assets = false;
  function loadArt(redraw) {
    Sprites.onLoad(redraw);
    if (assets) return;
    assets = true;
    Sprites.add('cave', 'images/cave/lobby');
    ['moments', 'reactions', 'mascot', 'club'].forEach(k => Sprites.first('images/cave/' + k).then(f => { if (f) { art[k] = f.url; redraw(); } }));
  }
  const scene = (half, icon) => art.moments ? `<i class="cv-scene" style="background-image:url(${art.moments});background-position:0 ${half * 100}%"></i>` : `<i class="cv-scene stand">${icon}</i>`;
  /* reactions is 2 x 2: great turn, good turn, bonked, nothing. */
  const reaction = (i, icon) => art.reactions ? `<i class="cv-react" style="background-image:url(${art.reactions});background-position:${i % 2 * 100}% ${Math.floor(i / 2) * 100}%"></i>` : `<i class="cv-react stand">${icon}</i>`;
  const picture = (key, icon) => art[key] ? `<img class="cv-pic" src="${art[key]}" alt="">` : `<i class="cv-pic stand">${icon}</i>`;
  const look = p => Sprites.figure('cave', p.body % 8, p.face, LOOKS[p.body % 8], p.body * 47);
  const person = (p, attrs = '', extra = '') => `<button class="sp-person" ${attrs || 'disabled'}>${look(p)}<b class="nm">${esc(p.name)}</b>${extra}</button>`;

  /* ---------- cards ---------- */
  const parse = text => String(text || '').split('\n').map(l => l.split('|').map(s => s.trim().slice(0, 50))).filter(a => a[0] && a[1])
    .map(([a, b, c, d]) => [a, b, c || a, d || b]);
  function pool() {
    const own = parse(g.opts.custom).map(c => ({ c, id: 'own:' + c[0] + c[1] }));
    const built = Object.entries(CAVE_CARDS).filter(([k]) => !g.opts.off.includes(k)).flatMap(([, p]) => p.cards.map(c => ({ c, id: c[0] })));
    return [...own, ...built];
  }
  /* A card doesn't come back until every card in the chosen packs has been used on this TV. */
  function draw() {
    let all = pool();
    if (!all.length) all = CAVE_CARDS.animals.cards.map(c => ({ c, id: c[0] }));
    let used = new Set(store.get(USED) || []), left = all.filter(x => !used.has(x.id));
    if (!left.length) { all.forEach(x => used.delete(x.id)); left = all; }
    const pick = left[random(left.length)];
    used.add(pick.id); store.set(USED, [...used]);
    g.card = pick.c; g.got = false; g.serial++;
  }
  /* [English word, English phrase, Korean word, Korean phrase] */
  function cardFace(c, got) {
    const row = (pts, en, ko, done) => `<div class="cv-line p${pts} ${done ? 'done' : ''}"><em>${pts}</em><span class="nm">${L(esc(en), esc(ko))}<small>${L(esc(ko), esc(en))}</small></span>${done ? '<i>✔</i>' : ''}</div>`;
    return `<div class="cv-card">${row(1, c[0], c[2], got)}${row(3, c[1], c[3])}</div>`;
  }

  /* ---------- sounds (TV only) ---------- */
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
    bonk: () => { tone(300, .35, 'sine', 0, .6, 50); tone(120, .2, 'square', 0, .2, 60); },
    yes: () => { tone(660, .12); tone(990, .2, 'square', .1); },
    skip: () => tone(330, .2, 'sawtooth', 0, .1, 150),
    tick: () => tone(1200, .05, 'square', 0, .06),
    end: () => { tone(180, .7, 'sawtooth', 0, .3); tone(190, .7, 'sawtooth', 0, .3); },
    go: () => { tone(110, .15, 'sine', 0, .6, 60); tone(110, .15, 'sine', .25, .6, 60); tone(220, .3, 'sine', .5, .5, 110); }
  };
  function unlockSound() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch { } }

  /* ---------- rules (TV and phones) ---------- */
  function guide() {
    let box = document.getElementById('cv-guide');
    if (box) return box.remove();
    box = document.createElement('div'); box.id = 'cv-guide'; document.body.appendChild(box);
    box.onclick = e => { if (e.target === box || e.target.closest('[data-close]')) box.remove(); };
    const rules = [
      ['🗣️', 'The Poet gets a card. Get your team to say the word (1 point) or the phrase (3 points).', '시인은 카드를 받아요. 우리 팀이 단어(1점)나 구절(3점)을 말하게 하세요.'],
      ['☝️', 'Only small words! One syllable each (the TV shows today’s limit).', '짧은 말만! 한 단어는 한 글자씩 (오늘의 제한은 TV에 나와요).'],
      ['✅', 'Got the word? Shout “YES!” Then bank 1 point, or push on for the phrase (3 points in all).', '단어를 맞혔나요? “정답!” 1점을 챙기거나, 구절까지 도전하세요 (모두 3점).'],
      ['🚫', 'Don’t say a card word, part of it or any form of it, until a teammate has said it.', '팀원이 먼저 말하기 전에는 카드의 단어, 그 일부나 변형을 말할 수 없어요.'],
      ['🙅', 'No gestures or acting. No “sounds like” or “rhymes with”. No initials. No other languages.', '손짓, 몸짓 금지. “~랑 비슷한 소리” 금지. 초성, 줄임말 금지. 다른 언어 금지.'],
      ['⏭️', 'Skip: the other team gets 1 point.', '넘기기: 상대 팀이 1점을 받아요.'],
      ['🦴', 'Broke a rule? The Judge yells “NO!” You lose that card and the other team gets 1 point.', '규칙 위반? 심판이 “안 돼!” 그 카드 점수는 없어지고 상대 팀이 1점을 받아요.'],
      ['🧸', 'Bonk gently with something soft, and only if the Poet is happy to be bonked. Saying “NO!” is enough.', '부드러운 것으로 살살, 시인이 좋다고 할 때만 콩! “안 돼!”라고 말만 해도 돼요.'],
      ['⏳', 'When time runs out, a word you already got still counts. The highest score wins.', '시간이 끝나도 이미 맞힌 단어 점수는 남아요. 점수가 높은 팀이 승리!'],
      ['🇰🇷', 'Korean: speak in one-block words (물, 큰, 집, 가). If it’s too hard, pick “2 syllables” in the lobby.', '한국어: 한 글자 말로 (물, 큰, 집, 가). 너무 어려우면 대기실에서 “두 글자”를 고르세요.']
    ];
    box.innerHTML = `<div class="cv-sheet"><button class="btn ghost" data-close>✕ ${L('Close', '닫기')}</button><h2>${L('Rules', '규칙')}</h2>${rules.map(([i, en, ko]) => `<p><em>${i}</em><span>${L(en, ko)}</span></p>`).join('')}</div>`;
  }
  const guideButton = () => `<button class="btn ghost small" data-cv-rules>📜 ${L('Rules', '규칙')}</button>`;
  document.addEventListener('click', e => { if (e.target.closest('[data-cv-rules]')) guide(); });
  const limit = n => n === 2 ? L('Words of up to 2 syllables', '두 글자 말까지') : L('One-syllable words only!', '한 글자 말만!');

  /* ---------- Host (TV) ---------- */
  let g, peer, status = 'Connecting…', last = '', ticker, lastSecond = 0;
  const conns = new Map();
  const by = id => g.players.find(p => p.pid === id);
  const online = () => g.players.filter(p => conns.has(p.pid));
  const PLAYING = ['ready', 'play', 'turnend', 'over'];
  const playing = () => PLAYING.includes(g.phase);
  const members = t => g.players.filter(p => p.team === t);
  const timeLeft = () => g.paused ? g.left : Math.max(0, g.ends - Date.now());

  function host(resume) {
    g = (resume && store.get(KEY)) || { code: rand(5, 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'), players: [], phase: 'lobby', opts: {}, serial: 0, score: [0, 0], wins: [0, 0] };
    g.opts = { secs: 90, laps: 1, syl: 1, judge: true, off: [], custom: '', quiet: false, ...g.opts };
    if (g.phase === 'play') { g.paused = true; g.left = g.left || 30000; }
    document.addEventListener('pointerdown', unlockSound);
    document.addEventListener('click', hostClick);
    document.addEventListener('change', e => {
      if (e.target.id === 'cv-custom') { g.opts.custom = e.target.value.slice(0, 6000); update(); }
    });
    loadArt(() => { last = ''; render(); });
    open(); update();
    ticker = setInterval(tick, 200);
    window.addEventListener('beforeunload', () => { if (g.phase === 'play' && !g.paused) { g.left = timeLeft(); store.set(KEY, g); } peer && peer.destroy(); });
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
  function tick() {
    if (!g || g.phase !== 'play' || g.paused) return;
    const ms = timeLeft(), s = Math.ceil(ms / 1000);
    if (ms <= 0) return endTurn();
    const el = document.querySelector('[data-clock]');
    if (el) { el.textContent = s; el.parentElement.style.setProperty('--frac', ms / (g.opts.secs * 1000)); el.parentElement.classList.toggle('low', s <= 10); }
    if (s <= 10 && s !== lastSecond) SOUND.tick();
    lastSecond = s;
  }
  function rename(from, to) {
    const swap = x => x === from ? to : x;
    g.poet = swap(g.poet); g.judge = swap(g.judge);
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
        if (same) { rename(same.pid, id); (p = same).pid = id; }
        else if (g.players.length >= MAX) return c.send({ type: 'refused', why: 'The room is full.' });
        else {
          const used = k => g.players.filter(x => x.body === k).length;
          const body = [...Array(8).keys()].sort((a, b) => used(a) - used(b) || a - b)[0];
          g.players.push(p = { pid: id, name, body, team: smaller() });
        }
      }
      p.face = String(m.face || '').slice(0, 80000);
      c.pid = id; c.sentRoster = ''; conns.set(id, c); return update();
    }
    const p = by(c.pid);
    if (!p || conns.get(p.pid) !== c || !playing()) return;
    const poet = p.pid === g.poet, judge = p.pid === g.judge;
    if (m.type === 'go' && poet && g.phase === 'ready') return startTurn();
    if (m.type === 'next' && g.phase === 'turnend') return nextTurn();
    // The card number stops a late or double tap from landing on the next card.
    if (g.phase !== 'play' || g.paused || m.n !== g.serial) return;
    if (m.type === 'word' && poet && !g.got) gotWord();
    else if (poet && m.type === 'phrase') settle('phrase');
    else if (poet && m.type === 'bank' && g.got) settle('word');
    else if (poet && m.type === 'skip' && !g.got) settle('skip');
    else if (poet && m.type === 'skip') settle('word');
    else if (judge && m.type === 'no') settle('no');
  }

  /* ---------- turns ---------- */
  const unjudge = () => g.players.forEach(p => { if ('was' in p) { if (p.team === JUDGE) p.team = p.was; delete p.was; } });
  function start() {
    unjudge();
    let here = [0, 1].map(t => online().filter(p => p.team === t));
    // With an odd number, one person from the bigger team judges every turn.
    if (g.opts.judge && !online().some(p => p.team === JUDGE) && (here[0].length + here[1].length) % 2) {
      const big = here[0].length >= here[1].length ? 0 : 1;
      const j = here[big].at(-1); j.was = j.team; j.team = JUDGE;
      here = [0, 1].map(t => online().filter(p => p.team === t));
    }
    if (here[0].length < 2 || here[1].length < 2) return update();
    g.score = [0, 0]; g.turn = 0; g.total = 2 * g.opts.laps * Math.max(here[0].length, here[1].length);
    g.next = [0, 0]; g.first = random(2); g.extra = false; g.judged = 0; g.history = [];
    nextTurn();
  }
  function choosePoet(t) {
    const list = members(t).filter(p => conns.has(p.pid));
    const all = list.length ? list : members(t);
    return all.length ? all[g.next[t]++ % all.length].pid : '';
  }
  function chooseJudge(t) {
    const fixed = members(JUDGE).filter(p => conns.has(p.pid));
    const list = fixed.length ? fixed : members(1 - t).filter(p => conns.has(p.pid));
    return list.length ? list[g.judged++ % list.length].pid : '';
  }
  function nextTurn() {
    if (g.turn >= g.total) {
      if (g.score[0] !== g.score[1]) return over(g.score[0] > g.score[1] ? 0 : 1);
      g.total += 2; g.extra = true;
    }
    g.side = (g.first + g.turn) % 2; g.turn++;
    g.poet = choosePoet(g.side); g.judge = chooseJudge(g.side);
    g.phase = 'ready'; g.card = null; g.history = []; g.paused = false;
    flash(by(g.poet)?.name || '?', say(g.extra ? 'Tie-break! You are the Poet' : 'is the Poet', g.extra ? '연장전! 시인이에요' : '님이 시인이에요'), g.extra ? 'blood' : 'day');
    update();
  }
  function startTurn() {
    g.phase = 'play'; g.paused = false; g.ends = Date.now() + g.opts.secs * 1000; lastSecond = 0;
    draw(); SOUND.go(); update();
  }
  /* What a finished card is worth to the Poet's team and to the other team. */
  const worth = r => ({ phrase: [3, 0], word: [1, 0], skip: [0, 1], no: [0, 1], none: [0, 0] })[r];
  function apply(result, sign) {
    const [mine, theirs] = worth(result);
    g.score[g.side] += mine * sign; g.score[1 - g.side] += theirs * sign;
  }
  function gotWord() { g.got = true; SOUND.yes(); flash(say('YES! +1', '정답! +1'), say('Bank it, or go for 3?', '챙길까요, 3점 도전?'), 'save'); update(); }
  function settle(result) {
    g.history.push({ c: g.card, r: result });
    apply(result, 1);
    if (result === 'phrase') { SOUND.yes(); flash(say('+3!', '+3!'), L2(g.card, 1), 'save'); burst(['🦴', '✨', '🔥'], 20); }
    else if (result === 'no') { SOUND.bonk(); bonk(); }
    else if (result === 'skip') SOUND.skip();
    else SOUND.yes();
    draw(); update();
  }
  const L2 = (c, k) => say(c[k], c[k + 2]);
  function bonk() {
    document.querySelectorAll('.cv-bonk, .flash').forEach(e => e.remove());
    const d = document.createElement('div'); d.className = 'cv-bonk';
    d.innerHTML = `${art.club ? `<img src="${art.club}" alt="">` : '<i>🦴</i>'}<h1>${say('NO!', '안 돼!')}</h1>`;
    document.body.appendChild(d); setTimeout(() => d.remove(), 1400);
  }
  function endTurn() {
    if (g.got) { g.history.push({ c: g.card, r: 'word' }); apply('word', 1); }
    else if (g.card) g.history.push({ c: g.card, r: 'none' });
    g.phase = 'turnend'; g.card = null; g.got = false; g.paused = false;
    SOUND.end(); flash(say('Time!', '시간 끝!'), '', 'night'); update();
  }
  /* Fix a mistake on the turn summary: tap a card to change its result. */
  function cycle(i) {
    const h = g.history[i]; if (!h) return;
    const order = ['phrase', 'word', 'skip', 'no', 'none'];
    apply(h.r, -1); h.r = order[(order.indexOf(h.r) + 1) % order.length]; apply(h.r, 1);
  }
  function over(winner) {
    g.phase = 'over'; g.winner = winner; g.wins[winner]++;
    confetti(); burst(['🏆', '🦣', '🔥'], 40); update();
  }

  /* ---------- sending to phones ---------- */
  function view(p) {
    const base = { phase: g.phase, me: p.pid, team: p.team };
    if (!playing()) return { ...base, waiting: true };
    const sees = p.pid === g.poet || p.pid === g.judge;
    return {
      ...base, turn: g.turn, total: g.total, side: g.side, poet: g.poet, judge: g.judge, score: g.score, winner: g.winner, syl: g.opts.syl,
      paused: g.paused, left: g.phase === 'play' ? timeLeft() : 0, got: g.got, n: g.serial,
      card: sees && g.phase === 'play' && !g.paused ? g.card : null,   // teammates never get the card
      history: g.phase === 'turnend' ? g.history : []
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
  const column = (t, extra = () => '') => `<div class="cv-col ${TEAMS[t].cls}"><h3>${team(t)}</h3><div class="sp-people">${members(t).map(extra).join('')}</div></div>`;
  function scoreboard() {
    return `<div class="cv-scores">${[0, 1].map(t => `<div class="${TEAMS[t].cls} ${g.side === t && g.phase !== 'over' ? 'turn' : ''}">${team(t)}<strong>${g.score[t]}</strong></div>`).join('')}</div>`;
  }
  const roles = () => `<div class="cv-roles">${[['poet', L('Poet', '시인'), g.poet], ['judge', L('Judge', '심판'), g.judge]].map(([k, label, id]) => by(id) ? `<figure class="${k}">${person(by(id))}<figcaption>${k === 'poet' ? '📜' : '🦴'} ${label}${conns.has(id) ? '' : ' 📵'}</figcaption></figure>` : '').join('')}</div>`;
  const RESULT = { phrase: ['+3', 'Phrase!', '구절!'], word: ['+1', 'Word', '단어'], skip: ['⏭', 'Skipped: other team +1', '넘김: 상대 +1'], no: ['🦴', 'NO! Other team +1', '위반! 상대 +1'], none: ['–', 'Not guessed', '못 맞힘'] };
  const history = (list, tap) => `<ul class="cv-history">${list.map((h, i) => `<li class="${h.r}"><button ${tap ? `data-cv="fix" data-v="${i}"` : 'disabled'}><em>${RESULT[h.r][0]}</em><span class="nm">${L(esc(h.c[0]), esc(h.c[2]))} · ${L(esc(h.c[1]), esc(h.c[3]))}</span><small>${L(RESULT[h.r][1], RESULT[h.r][2])}</small></button></li>`).join('')}</ul>`;

  function lobby() {
    const url = `${location.origin}${location.pathname}?game=cave&join=${g.code}`, q = qrcode(0, 'M');
    q.addData(url); q.make();
    const teams = [0, 1].map(t => online().filter(p => p.team === t).length);
    const odd = g.opts.judge && !online().some(p => p.team === JUDGE) && (teams[0] + teams[1]) % 2;
    const ready = online().length >= MIN && teams[0] >= 2 && teams[1] >= 2 && (!odd || Math.max(...teams) >= 3);
    const card = p => person(p, `data-cv="swap" data-v="${esc(p.pid)}"`, `<small data-cv="kick" data-v="${esc(p.pid)}">✕${conns.has(p.pid) ? '' : ' 📵'}</small>`);
    const seg = (key, list) => `<div class="seg cv-seg">${list.map(([v, label]) => `<button data-cv="opt" data-k="${key}" data-v="${v}" class="${g.opts[key] === v ? 'on' : ''}">${label}</button>`).join('')}</div>`;
    const count = pool().length;
    return `<div class="lobby"><section class="panel center">${scene(0, '🦣')}<h2>${L('Scan to join', 'QR을 찍고 참가하세요')}</h2><div class="qr">${q.createSvgTag({ cellSize: 6, margin: 12, scalable: true })}</div><div class="code">${g.code}</div><a class="url" href="${url}" target="_blank">${url}</a></section>
      <section class="panel"><h2>${L('Players', '참가자')} (${g.players.length})</h2><p class="note">${L('Sit in turns: Glad, MAD, Glad, MAD. Tap a player to change team.', '번갈아 앉으세요: 기쁨, 화남, 기쁨, 화남. 팀을 바꾸려면 사람을 누르세요.')}</p>
        ${column(0, card)}${column(1, card)}${members(JUDGE).length ? `<div class="cv-col"><h3>🦴 ${L('Judge every turn', '항상 심판')}</h3><div class="sp-people">${members(JUDGE).map(card).join('')}</div></div>` : ''}
        ${odd ? `<p class="note">${L('Odd number: one person will be the judge.', '홀수라서 한 명은 심판이 돼요.')}</p>` : ''}
        <button class="btn big" data-cv="start" ${ready ? '' : 'disabled'}>${ready ? L('Start the game', '게임 시작') : online().length < MIN ? L(`Need ${MIN - online().length} more`, `${MIN - online().length}명 더 필요해요`) : L('Each team needs 2+', '팀마다 2명 이상')}</button></section>
      <section class="panel"><h3>${L('Turn timer', '한 차례 시간')}</h3>${seg('secs', [[60, L('60 s', '60초')], [90, L('90 s', '90초')], [120, L('120 s', '120초')]])}
        <h3>${L('Each player is Poet', '시인 되는 횟수')}</h3>${seg('laps', [[1, L('Once', '1번')], [2, L('Twice', '2번')]])}
        <h3>${L('How small must words be?', '말은 얼마나 짧게?')}</h3>${seg('syl', [[1, L('1 syllable', '한 글자')], [2, L('2 (easy)', '두 글자 (쉬움)')]])}
        <h3>${L('Odd number of players', '인원이 홀수일 때')}</h3>${seg('judge', [[true, L('1 judge', '심판 1명')], [false, L('Uneven teams', '팀 인원 다르게')]])}
        <h3>${L('Card packs', '카드 묶음')} <small class="nm">(${count})</small></h3><div class="cv-packs">${Object.entries(CAVE_CARDS).map(([k, p]) => `<button data-cv="pack" data-v="${k}" class="${g.opts.off.includes(k) ? '' : 'on'}"><span class="nm">${L(p.en, p.ko)}</span></button>`).join('')}</div>
        <details ${g.opts.custom ? 'open' : ''}><summary>${L('Add family cards', '우리 가족 카드 추가')}</summary><p class="note">${L('One per line: word | phrase', '한 줄에 하나: 단어 | 구절')}</p><textarea id="cv-custom" rows="4" placeholder="grandpa | grandpa’s karaoke song">${esc(g.opts.custom)}</textarea></details>
        <button class="btn ghost small" data-cv="quiet">${g.opts.quiet ? '🔇 ' + L('Sound off', '소리 끔') : '🔊 ' + L('Sound on', '소리 켬')}</button>${guideButton()}</section></div>`;
  }

  function screen() {
    if (g.phase === 'lobby') return lobby();
    if (g.phase === 'over') {
      return `<h1 class="headline">${team(g.winner)} ${L('wins!', '승리!')}</h1>${scene(1, '🏆')}${scoreboard()}<div class="sp-people">${members(g.winner).map(p => person(p)).join('')}</div>
        <button class="btn big" data-cv="start">${L('Play again', '다시 하기')}</button><button class="btn ghost" data-cv="lobby">${L('Back to the lobby', '대기실로')}</button>`;
    }
    const top = `${scoreboard()}<p class="cv-turn">${g.extra ? L('Tie-break', '연장전') : `${L('Turn', '차례')} ${g.turn} / ${g.total}`} · ${limit(g.opts.syl)}</p>`;
    const swap = `<button class="link" data-cv="skippoet">${L('Choose a different Poet', '다른 시인 고르기')}</button>`;
    if (g.phase === 'ready') return `${top}${roles()}${picture('mascot', '🗿')}<h2>${name(g.poet)}: ${L('press Start on your phone!', '휴대폰에서 시작을 누르세요!')}</h2><p class="note">${L('Judge, stand next to the Poet. Teammates, no peeking!', '심판은 시인 옆에 서세요. 팀원은 훔쳐보기 금지!')}</p><div class="cv-row"><button class="btn small" data-cv="go">▶ ${L('Start the timer', '타이머 시작')}</button>${guideButton()}</div>${swap}`;
    if (g.phase === 'play') {
      const s = Math.ceil(timeLeft() / 1000);
      const got = g.history.reduce((n, h) => n + worth(h.r)[0], 0);
      return `${top}<div class="cv-stage"><div class="cv-clock ${s <= 10 ? 'low' : ''}" style="--frac:${timeLeft() / (g.opts.secs * 1000)}"><span data-clock>${s}</span></div>${roles()}</div>
        <h2>${g.paused ? L('Paused', '일시정지') : g.got ? L('Word got! Now the phrase…', '단어 성공! 이제 구절…') : L('Guess, team, guess!', '팀원들, 맞혀 보세요!')}</h2>
        <p class="note">${L('This turn', '이번 차례')}: +${got} · ${g.history.length} ${L('cards', '장')}</p>
        <div class="cv-row"><button class="btn small" data-cv="pause">${g.paused ? '▶ ' + L('Resume', '계속') : '⏸ ' + L('Pause', '일시정지')}</button><button class="btn small cv-no" data-cv="no" ${g.paused ? 'disabled' : ''}>🦴 ${L('NO!', '안 돼!')}</button><button class="btn ghost small" data-cv="end">⏹ ${L('End turn', '차례 끝')}</button></div>`;
    }
    const gained = g.history.reduce((n, h) => n + worth(h.r)[0], 0), bonks = g.history.filter(h => h.r === 'no').length;
    const i = gained >= 6 ? 0 : bonks >= 2 ? 2 : gained ? 1 : 3;
    return `${top}${reaction(i, ['🤩', '😄', '🤕', '🙈'][i])}<h2>${name(g.poet)}: +${gained}</h2>${history(g.history, true)}<p class="note">${L('Wrong result? Tap a card to change it.', '결과가 틀렸나요? 카드를 눌러 바꾸세요.')}</p>
      <button class="btn big" data-cv="next">${g.turn >= g.total && g.score[0] !== g.score[1] ? L('Final scores', '최종 점수') : L('Next turn', '다음 차례')} ▶</button>`;
  }

  function render() {
    if (!g) return;
    document.body.classList.add('host', 'cave');
    ambience('dusk');
    const html = `<header><span class="brand">CAVEMAN POETS</span><span>${L('Room', '방')} ${g.code}</span><span><button class="link" data-cv="full">⛶</button><button class="link" data-cv="quit">${g.phase === 'lobby' ? L('All games', '게임 목록') : L('End game', '게임 끝내기')}</button></span></header>${status ? `<div class="warn">${esc(status)}</div>` : ''}<main>${screen()}</main>`;
    if (html === last) return;
    const open = app().querySelector('details')?.open;
    last = html; app().innerHTML = html;
    if (open) app().querySelector('details')?.setAttribute('open', '');
  }
  function hostClick(e) {
    const el = e.target.closest('[data-cv]');
    if (!el || el.disabled) return;
    const { cv, v, k } = el.dataset;
    switch (cv) {
      case 'full': document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); return;
      case 'swap': { const p = by(v); if (p) { p.team = (p.team + 1) % 3; delete p.was; } break; }
      case 'kick': if (!ask(`Remove ${by(v).name}?`, `${by(v).name}님을 내보낼까요?`)) return; conns.get(v)?.send({ type: 'refused', why: 'The host removed you.' }); conns.delete(v); g.players = g.players.filter(p => p.pid !== v); break;
      case 'opt': g.opts[k] = v === 'true' ? true : v === 'false' ? false : +v; break;
      case 'pack': {
        const off = g.opts.off.includes(v) ? g.opts.off.filter(x => x !== v) : [...g.opts.off, v];
        if (off.length < Object.keys(CAVE_CARDS).length) g.opts.off = off;
        break;
      }
      case 'quiet': g.opts.quiet = !g.opts.quiet; break;
      case 'start': return start();
      case 'go': if (g.phase === 'ready') return startTurn(); return;
      case 'skippoet': g.poet = choosePoet(g.side); break;
      case 'pause':
        if (g.paused) { g.ends = Date.now() + g.left; g.paused = false; }
        else { g.left = timeLeft(); g.paused = true; }
        break;
      case 'no': if (g.phase === 'play' && !g.paused) return settle('no'); return;
      case 'end': return endTurn();
      case 'fix': cycle(+v); break;
      case 'next': return nextTurn();
      case 'lobby': unjudge(); g.phase = 'lobby'; break;
      case 'quit': if (g.phase === 'lobby') { location.href = location.pathname; return; } if (!ask('End this game and return to the lobby?', '게임을 끝내고 대기실로 갈까요?')) return; unjudge(); g.phase = 'lobby'; break;
    }
    update();
  }

  /* ---------- Player (phone) ---------- */
  let code, me, link, conn, v, people = [], retry, refused = false, key = '', deadline = 0, stage = '', tapped = 0;
  function join(room) {
    code = room.toUpperCase().replace(/[^A-Z0-9]/g, '');
    me = store.get('cave-player') || { pid: rand(20, 'abcdefghijklmnopqrstuvwxyz0123456789'), name: '', face: '' };
    // A face taken for another game in the collection can be reused.
    if (!me.face) { const other = ['hues', 'coyote', 'spy', 'fake', 'boom', 'poker'].map(k => store.get(k + '-player')).find(x => x && x.face); if (other) Object.assign(me, { name: other.name, face: other.face }); }
    document.body.classList.add('phone', 'cave');
    loadArt(() => { key = ''; if (v) show(); });
    form();
    document.addEventListener('visibilitychange', () => { if (!document.hidden && v && !(conn && conn.open)) connect(); });
    document.addEventListener('click', phoneClick);
    setInterval(() => {
      const el = document.querySelector('[data-clock]');
      if (el && v && v.phase === 'play' && !v.paused) el.textContent = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    }, 250);
  }
  function form(problem = '') {
    key = '';
    app().innerHTML = `<main class="join"><h2>Caveman Poets · ${esc(code)}</h2>${problem ? `<div class="warn">${esc(problem)}</div>` : ''}
      <p class="note">${L('Put your face in the circle. Drag to move, pinch to resize.', '원 안에 얼굴을 맞추세요. 끌어서 옮기고 두 손가락으로 크기를 바꿔요.')}</p><canvas id="cam" width="240" height="240"></canvas>
      <input id="zoom" type="range" min="1" max="4" step="0.05" value="1" aria-label="Zoom">
      <label class="btn ghost">📸 ${L('Take photo', '사진 찍기')}<input id="file" type="file" accept="image/*" capture="user" hidden></label>
      <form id="f"><input id="name" maxlength="14" placeholder="${say('Your name', '이름')}" required value="${esc(me.name)}"><button class="btn big">${L('Join game', '게임 참가')}</button></form></main>`;
    const $ = id => document.getElementById(id), pic = Face.picker($('cam'), $('zoom'), $('file'), me.face);
    $('f').onsubmit = e => {
      e.preventDefault();
      if (!pic.ready()) return alert(say('Take a photo first!', '먼저 사진을 찍으세요!'));
      me.name = $('name').value.trim(); me.face = pic.save(); store.set('cave-player', me);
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
        v = m.view; deadline = Date.now() + (v.left || 0); show();
      });
      conn.on('close', again);
    });
    p.on('error', again);
  }
  const send = m => conn && conn.open && conn.send(m);
  const who = id => people.find(p => p.pid === id) || { pid: id, name: '?', body: 0, face: '' };

  function phone() {
    const p = who(v.me);
    const mine = v.team === JUDGE ? `<span class="cv-team">🦴 ${L('Judge', '심판')}</span>` : team(v.team ?? 0);
    if (v.waiting) return `${person(p)}${mine}${Face.button}<h2>${L('You’re in!', '참가 완료!')}</h2><p class="note">${L('Watch the TV and wait for the game to start.', 'TV를 보며 게임 시작을 기다리세요.')}</p>${guideButton()}`;
    const poet = v.poet === v.me, judge = v.judge === v.me, poetName = `<b class="nm">${esc(who(v.poet).name)}</b>`;
    const top = `<div class="cv-me">${look(p)}<div><b class="nm">${esc(p.name)}</b>${mine}</div><span class="cv-mini"><i class="glad">${v.score[0]}</i><i class="mad">${v.score[1]}</i></span></div>`;
    const clock = `<div class="cv-time">⏳ <span data-clock>${Math.ceil(v.left / 1000)}</span></div>`;
    if (v.phase === 'over') return `${top}<h1>${v.team === JUDGE ? L('Game over', '게임 끝') : v.winner === v.team ? L('🏆 You won!', '🏆 이겼어요!') : L('You lost this one.', '이번엔 졌어요.')}</h1>${team(v.winner)}${guideButton()}`;
    if (v.phase === 'turnend') return `${top}<h2>${L('Time!', '시간 끝!')}</h2>${history(v.history, false)}<button class="btn" data-p="next">${L('Next turn', '다음 차례')} ▶</button>`;
    if (v.phase === 'ready') {
      if (poet) return `${top}<h1>📜 ${L('You’re the Poet!', '당신이 시인!')}</h1><p class="note">${limit(v.syl)}<br>${L('No gestures. Don’t show your screen to your team.', '손짓 금지. 팀원에게 화면을 보여주지 마세요.')}</p><button class="btn big" data-p="go">▶ ${L('Start!', '시작!')}</button>${guideButton()}`;
      if (judge) return `${top}<h1>🦴 ${L('You’re the Judge!', '당신이 심판!')}</h1><p class="note">${L('Stand next to the Poet. Press NO! if they break a rule.', '시인 옆에 서세요. 규칙을 어기면 “안 돼!”를 누르세요.')}</p>${guideButton()}`;
      return `${top}<h2>${poetName} ${L('is the Poet', '님이 시인이에요')}</h2><p class="note">${v.team === v.side ? L('Get ready to guess!', '맞힐 준비!') : L('Listen for long words!', '긴 말이 나오는지 잘 들으세요!')}</p>${guideButton()}`;
    }
    if (v.paused) return `${top}<h1>⏸ ${L('Paused', '일시정지')}</h1>`;
    if (poet && v.card) return `${top}${clock}${cardFace(v.card, v.got)}
      ${v.got ? `<button class="btn cv-yes" data-p="phrase">🎉 ${L('Got the phrase! +3', '구절 정답! +3')}</button><button class="btn ghost" data-p="bank">💰 ${L('Keep 1 point, next card', '1점 챙기고 다음 카드')}</button>`
        : `<button class="btn cv-yes" data-p="word">✅ ${L('Got the word! +1', '단어 정답! +1')}</button><button class="btn cv-yes three" data-p="phrase">🎉 ${L('Got the phrase! +3', '구절 정답! +3')}</button><button class="btn ghost" data-p="skip">⏭ ${L('Skip (other team +1)', '넘기기 (상대 +1)')}</button>`}`;
    if (judge && v.card) return `${top}${clock}<button class="cv-bonker" data-p="no">🦴<b>${L('NO!', '안 돼!')}</b></button>${cardFace(v.card, v.got)}<p class="note">${limit(v.syl)}</p>`;
    return `${top}${clock}<h1>${v.team === v.side ? L('GUESS!', '맞혀요!') : L('Shhh… listen', '쉿… 잘 들어요')}</h1>${picture('mascot', '🗿')}<p class="note">${v.team === v.side ? L(`Listen to <b class="nm">${esc(who(v.poet).name)}</b> and shout your answers.`, `<b class="nm">${esc(who(v.poet).name)}</b>님 말을 듣고 크게 외치세요.`) : L('No helping the other team!', '상대 팀 도와주기 금지!')}</p>`;
  }

  function show() {
    const now = `${v.turn}|${v.phase}`;
    const html = phone();
    if (html.replace(/<span data-clock>\d+<\/span>/, '') === key) return;
    key = html.replace(/<span data-clock>\d+<\/span>/, '');
    const at = scrollY;
    app().innerHTML = `<header><span class="brand">CAVEMAN POETS</span><span class="nm">${esc(who(v.me).name)}</span></header><main class="join">${html}</main>`;
    scrollTo(0, at);
    const fix = app().querySelector('[data-face]');
    if (!fix) Face.close();
    else fix.onclick = () => Face.editor(app().querySelector('.sp-person > span'), me.face, face => {
      me.face = face; store.set('cave-player', me);
      send({ type: 'hello', pid: me.pid, name: me.name, face });
    });
    // Buzz when you become the Poet or Judge.
    if (now !== stage && v.phase === 'ready' && (v.poet === v.me || v.judge === v.me)) navigator.vibrate?.(200);
    stage = now;
  }
  function phoneClick(e) {
    if (!v || e.target.closest('#cv-guide')) return;
    const el = e.target.closest('[data-p]');
    if (!el || el.disabled) return;
    // A short pause between taps, so one excited double tap can't score two cards.
    if (Date.now() - tapped < 600) return;
    tapped = Date.now();
    navigator.vibrate?.(el.dataset.p === 'no' ? [80, 40, 80] : 40);
    send({ type: el.dataset.p, n: v.n });
  }
  function landing(el) {
    const draw = () => { const s = el(); if (s) s.innerHTML = scene(0, '🦣'); };
    loadArt(draw); draw();
  }
  return { host, join, landing, hasSaved: () => !!store.get(KEY) };
})();
