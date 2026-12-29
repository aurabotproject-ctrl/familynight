/* Police Description: one player sees a suspect on their own phone and describes it out loud.
   Everyone else draws it, and the describer picks the closest 1st, 2nd and 3rd.
   Suspect pictures: images/police/01.webp, 02.webp … (.png and .jpg work too). */
window.Police = (function () {
  const { app, esc, store, rand, confetti, flash, ambience, burst } = UI;
  const pid_ = c => 'family-police-v1-' + c, KEY = 'police-host', MIN = 2, MAX = 12, PICTURES = 120, POINTS = [3, 2, 1], MEDALS = ['🥇', '🥈', '🥉'];
  const L = (en, ko) => `<span class="ht-en">${en}</span><span class="ht-ko">${ko}</span>`;
  const isKo = () => document.documentElement.lang === 'ko';
  const say = (en, ko) => isKo() ? ko : en;
  const ask = (en, ko) => confirm(say(en, ko));
  const LOOKS = ['🕵️', '👮', '🔍', '🚓', '🐶', '🦉', '🍩', '📸'];
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  /* ---------- pictures ---------- */
  const art = {};
  let artAsked = false, ownCast = false;
  function loadArt(redraw) {
    Sprites.onLoad(redraw);
    if (artAsked) return;
    artAsked = true;
    Sprites.add('police', 'images/police/lobby').then(ok => { if (ok) { ownCast = true; redraw(); } });
    ['title', 'badge', 'stamp', 'backdrop', 'mascot', 'moments'].forEach(k => Sprites.first('images/police/' + k).then(f => {
      if (!f) return;
      art[k] = f.url;
      if (k === 'backdrop') document.documentElement.style.setProperty('--po-backdrop', `url("${f.url}")`);
      redraw();
    }));
  }
  /* The cast is images/police/lobby once you add it. Until then, the Spy costumes stand in. */
  const look = p => ownCast ? Sprites.figure('police', p.body % 8, p.face, LOOKS[p.body % 8], p.body * 47) : Characters.figure(12 * 8 + p.body % 8, p.face);
  const person = (p, attrs = '', extra = '') => `<button class="sp-person" ${attrs || 'disabled'}>${look(p)}<b class="nm">${esc(p.name)}</b>${extra}</button>`;
  const banner = () => art.title ? `<img class="po-title" src="${art.title}" alt="Police Description">` : '';
  const scene = half => art.moments ? `<i class="po-scene" style="background-image:url(${art.moments});background-position:0 ${half * 100}%"></i>` : art.backdrop ? `<img class="po-scene-img" src="${art.backdrop}" alt="">` : '';
  const mascot = () => art.mascot ? `<img class="po-mascot" src="${art.mascot}" alt="">` : art.badge ? `<img class="po-mascot" src="${art.badge}" alt="">` : '';
  function landing(el) {
    const draw = () => { const a = el(); if (a) a.innerHTML = art.moments ? scene(0) : (art.title ? banner() : '') + mascot(); };
    loadArt(draw); draw();
  }

  /* Which suspect pictures exist. */
  const probe = async n => { const f = await Sprites.first('images/police/' + String(n).padStart(2, '0')); return f && f.url; };
  let suspects = null;
  const findSuspects = () => suspects ||= Promise.all(Array.from({ length: PICTURES }, (_, i) => probe(i + 1))).then(list => list.filter(Boolean));
  const safeSuspect = u => /^images\/police\/\d{2,3}\.(webp|png|jpe?g)$/.test(u) ? u : '';
  const wanted = (url, cls = '', stamp = false) => `<figure class="po-wanted ${cls}"><figcaption>${L('WANTED', '수배')}</figcaption><img src="${safeSuspect(url)}" alt="${say('The suspect', '용의자')}">${stamp ? (art.stamp ? `<img class="po-stamp" src="${art.stamp}" alt="Case closed">` : `<b class="po-stamp">${L('CASE CLOSED', '사건 해결')}</b>`) : ''}</figure>`;

  /* ---------- rules (TV and phones) ---------- */
  function guide() {
    let box = document.getElementById('po-guide');
    if (box) return box.remove();
    box = document.createElement('div'); box.id = 'po-guide'; document.body.appendChild(box);
    box.onclick = e => { if (e.target === box || e.target.closest('[data-close]')) box.remove(); };
    const rules = [
      ['🕵️', 'One player is the describer. Only their phone shows the suspect.', '한 명이 설명하는 사람. 그 사람 휴대폰에만 용의자가 보여요.'],
      ['🗣️', 'Describe the face out loud. Don’t show your screen!', '얼굴을 말로 설명해요. 화면은 보여주지 마세요!'],
      ['✏️', 'Everyone else draws it on their own phone. The drawings appear live on the TV.', '나머지는 휴대폰에 그려요. 그림이 TV에 실시간으로 나와요.'],
      ['🏅', 'The describer picks the closest drawings: 1st = 3 points, 2nd = 2, 3rd = 1.', '설명한 사람이 가장 닮은 그림을 골라요: 1등 3점, 2등 2점, 3등 1점.'],
      ['🔁', 'Everyone gets a turn to describe. Most points wins.', '모두 한 번씩 설명해요. 점수가 가장 높으면 승리.']
    ];
    box.innerHTML = `<div class="po-sheet"><button class="btn ghost small" data-close>✕ ${L('Close', '닫기')}</button><h2>${L('Rules', '규칙')}</h2>${rules.map(([i, en, ko]) => `<p><em>${i}</em><span>${L(en, ko)}</span></p>`).join('')}</div>`;
  }
  const guideButton = () => `<button class="btn ghost small" data-po-rules>📜 ${L('Rules', '규칙')}</button>`;
  document.addEventListener('click', e => { if (e.target.closest('[data-po-rules]')) guide(); });

  /* ---------- Host (TV) ---------- */
  let g, peer, status = 'Connecting…', last = '', closing = null, saveTimer = null;
  const conns = new Map();
  const by = id => g.players.find(p => p.pid === id);
  const online = () => g.players.filter(p => conns.has(p.pid));
  const playing = () => g.phase !== 'lobby';
  const drawers = () => g.order.filter(id => id !== g.describer);
  const left = () => Math.max(0, Math.ceil((g.end - Date.now()) / 1000));
  const save = () => store.set(KEY, g);
  const saveSoon = () => { if (!saveTimer) saveTimer = setTimeout(() => { saveTimer = null; save(); }, 1000); };

  function host(resume) {
    g = (resume && store.get(KEY)) || { code: rand(5, 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'), players: [], phase: 'lobby', order: [], opts: {}, round: 0 };
    g.opts = { secs: 90, laps: 1, ...g.opts };
    document.addEventListener('click', hostClick);
    loadArt(() => { last = ''; render(); });
    findSuspects().then(() => render());
    setInterval(tick, 500);
    open(); update();
    window.addEventListener('beforeunload', () => { save(); peer && peer.destroy(); });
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
    ['order', 'queue', 'gallery', 'picks', 'winners'].forEach(k => { if (g[k]) g[k] = g[k].map(swap); });
    g.describer = swap(g.describer);
    for (const k of ['drawings', 'done', 'gains']) if (g[k] && from in g[k]) { g[k][to] = g[k][from]; delete g[k][from]; }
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
          const body = [...Array(MAX).keys()].sort((a, b) => used(a) - used(b) || a - b)[0];
          g.players.push(p = { pid: id, name, body, score: 0, wins: 0 });
        }
      }
      // Someone who arrives during a game can draw straight away, and gets their own turns at the end.
      if (playing() && g.phase !== 'over' && !g.order.includes(p.pid)) {
        g.order.push(p.pid);
        for (let i = 0; i < g.opts.laps; i++) g.queue.push(p.pid);
        g.total += g.opts.laps;
      }
      p.face = String(m.face || '').slice(0, 80000);
      c.pid = id; c.sentRoster = ''; c.sentView = ''; conns.set(id, c); return update();
    }
    const p = by(c.pid);
    if (!p || conns.get(p.pid) !== c || !playing() || !g.order.includes(p.pid) || m.round !== g.round) return;
    const describer = p.pid === g.describer;
    if (g.phase === 'draw' && !describer) {
      const mine = g.drawings[p.pid] || [];
      if (m.type === 'line') {
        const s = Sketch.clean(m.s);
        if (!s || !Number.isInteger(m.i) || m.i < 0 || m.i > mine.length || m.i >= 300) return;
        mine.length = m.i; mine.push(s);
      } else if (m.type === 'cut' && Number.isInteger(m.n) && m.n >= 0) mine.length = Math.min(mine.length, m.n);
      else if (m.type === 'all') { mine.length = 0; mine.push(...Sketch.cleanAll(m.strokes)); }
      else if (m.type === 'done' && !closing) {
        g.done[p.pid] = !!m.on;
        if (drawers().filter(id => conns.has(id)).every(id => g.done[id])) return collect();
        return update();
      } else return;
      g.drawings[p.pid] = mine; saveSoon();
      return paintTile(p.pid);   // only redraw that one picture, so the TV doesn't flicker
    }
    if (m.type === 'finished' && describer && g.phase === 'draw') collect();
    else if (m.type === 'picks' && describer && g.phase === 'judge') judge(m.picks);
    else if (m.type === 'next' && describer && g.phase === 'reveal') nextTurn();
  }

  let starting = false;
  async function start() {
    if (starting || online().length < MIN) return;
    starting = true;
    const list = await findSuspects();
    starting = false;
    if (!list.length) return alert(say('No suspect pictures found in images/police.', 'images/police 폴더에 용의자 그림이 없어요.'));
    const order = shuffle(online().map(p => p.pid));
    if (order.length < MIN) return;
    g.order = order;
    g.players.forEach(p => p.score = 0);
    g.queue = Array.from({ length: g.opts.laps }, () => order).flat();
    g.turn = 0; g.total = g.queue.length; g.winners = [];
    nextTurn();
  }
  async function nextTurn() {
    const list = await findSuspects();
    // Skip over anyone whose phone has gone.
    while (g.queue.length && !conns.has(g.queue[0])) { g.queue.shift(); g.total--; }
    if (!g.queue.length) return over();
    let used = store.get('police-used') || [], pool = list.filter(u => !used.includes(u));
    if (!pool.length) { used = []; pool = list.filter(u => u !== g.suspect); if (!pool.length) pool = list; }
    g.suspect = shuffle(pool)[0]; store.set('police-used', [...used, g.suspect]);
    g.describer = g.queue.shift(); g.turn++; g.round++;
    Object.assign(g, { phase: 'draw', drawings: {}, done: {}, gallery: [], picks: [], gains: {}, end: Date.now() + g.opts.secs * 1000 });
    flash(by(g.describer).name, say('is the describer. Look at your phone!', '님이 설명해요. 휴대폰을 보세요!'), 'night');
    update();
  }
  /* Time is up: give the last lines a moment to arrive, then judge. */
  function collect() {
    if (g.phase !== 'draw' || closing) return;
    const round = g.round;
    closing = setTimeout(() => {
      closing = null;
      if (g.phase !== 'draw' || g.round !== round) return;
      g.gallery = shuffle(drawers().filter(id => g.drawings[id]?.length));
      if (!g.gallery.length) { g.phase = 'reveal'; g.picks = []; return update(); }
      g.phase = 'judge';
      flash(say('Pencils down!', '연필 내려놓기!'), say('Time to choose', '이제 고를 시간'), 'day');
      update();
    }, 900);
    update();
  }
  const need = () => Math.min(3, g.gallery.length);
  function judge(picks) {
    if (!Array.isArray(picks) || picks.length !== need() || new Set(picks).size !== picks.length || !picks.every(id => g.gallery.includes(id))) return;
    g.picks = picks; g.phase = 'reveal';
    picks.forEach((id, i) => { g.gains[id] = POINTS[i]; by(id).score += POINTS[i]; });
    flash(say('Case closed!', '사건 해결!'), by(picks[0]).name + say(' drew the best match', '님 그림이 가장 닮았어요'), 'save');
    confetti(); burst(['🥇', '🚓', '✨']);
    update();
  }
  function skip() {
    clearTimeout(closing); closing = null;
    // The describer keeps their turn and gets a new suspect.
    g.queue.unshift(g.describer); g.turn--;
    return nextTurn();
  }
  function over() {
    const best = Math.max(0, ...g.order.map(id => by(id).score));
    g.phase = 'over'; g.winners = g.order.filter(id => by(id).score === best);
    g.winners.forEach(id => by(id).wins++);
    confetti(); burst(['🏆', '🚓', '🕵️'], 40); update();
  }
  function tick() {
    if (g.phase !== 'draw') return;
    const t = document.getElementById('po-clock');
    if (t) { t.textContent = clock(left()); t.classList.toggle('low', left() <= 10); }
    if (!left()) collect();
  }

  /* ---------- sending to phones ---------- */
  function view(p) {
    const base = { phase: g.phase, me: p.pid, round: g.round };
    if (!playing() || !g.order.includes(p.pid)) return { ...base, phase: 'lobby', waiting: true };
    const describer = p.pid === g.describer, open = g.phase === 'reveal' || g.phase === 'over';
    const v = {
      ...base, describer: g.describer, turn: g.turn, total: g.total, scores: Object.fromEntries(g.order.map(id => [id, by(id).score])),
      suspect: describer || open ? g.suspect : null   // nobody else gets the suspect before the reveal
    };
    if (g.phase === 'draw') Object.assign(v, { left: left(), closing: !!closing, done: !!g.done[p.pid], finished: drawers().filter(id => g.done[id]).length, drawers: drawers().length });
    if (g.phase === 'judge' && describer) v.gallery = g.gallery.map(id => ({ pid: id, strokes: g.drawings[id] }));
    if (g.phase === 'reveal') v.top = g.picks.map(id => ({ pid: id, strokes: g.drawings[id] }));
    if (g.phase === 'over') v.winners = g.winners;
    return v;
  }
  function update() {
    save();
    const roster = g.players.map(({ pid, name, face, body }) => ({ pid, name, face, body }));
    const stamp = roster.map(p => p.pid + p.name + p.body + (p.face || '').length + (p.face || '').slice(-24)).join();
    for (const p of g.players) {
      const c = conns.get(p.pid);
      if (!c || !c.open) continue;
      if (c.sentRoster !== stamp) { c.send({ type: 'roster', roster }); c.sentRoster = stamp; c.sentView = ''; }
      const v = view(p), json = JSON.stringify(v);
      if (c.sentView !== json) { c.send({ type: 'view', view: v }); c.sentView = json; }
    }
    render();
  }

  /* ---------- TV screens ---------- */
  const name = id => `<b class="nm">${esc(by(id)?.name || '?')}</b>`;
  const offline = id => conns.has(id) ? '' : ' 📵';
  function paintTile(id) {
    const t = document.querySelector(`[data-tile="${CSS.escape(id)}"] .po-paper`);
    if (t) t.innerHTML = Sketch.svg(g.drawings[id]);
    last = '';
  }
  const tile = (id, label, cls = '') => `<div class="po-tile ${cls}" data-tile="${esc(id)}"><div class="po-paper">${Sketch.svg(g.drawings[id])}</div><p>${label}</p></div>`;
  const grid = (n, html) => `<div class="po-grid" style="--cols:${n <= 4 ? Math.max(2, n) : n <= 6 ? 3 : n <= 8 ? 4 : n <= 10 ? 5 : 6}">${html}</div>`;
  function scores() {
    return `<ul class="po-scores">${[...g.order].sort((a, b) => by(b).score - by(a).score).map(id => {
      const p = by(id), gain = g.phase === 'reveal' ? g.gains[id] : 0;
      return `<li>${look(p)}<b class="nm">${esc(p.name)}</b>${offline(id)}${gain ? `<em>+${gain}</em>` : ''}<span>${p.score}</span></li>`;
    }).join('')}</ul>`;
  }
  const turnLabel = () => `<p class="po-turn">${L('Round', '라운드')} ${g.turn} / ${g.total}</p>`;

  function screen() {
    if (g.phase === 'lobby') {
      const url = `${location.origin}${location.pathname}?game=police&join=${g.code}`, q = qrcode(0, 'M'), n = online().length;
      q.addData(url); q.make();
      const seg = (key, list, label) => `<div class="seg po-seg">${list.map(v => `<button data-po="${key}" data-v="${v}" class="${g.opts[key] === v ? 'on' : ''}">${label(v)}</button>`).join('')}</div>`;
      return `${banner()}<div class="lobby"><section class="panel center"><h2>${L('Scan to join', 'QR을 찍고 참가하세요')}</h2><div class="qr">${q.createSvgTag({ cellSize: 6, margin: 12, scalable: true })}</div><div class="code">${g.code}</div><a class="url" href="${url}" target="_blank">${url}</a></section>
        <section class="panel"><h2>${L('Detectives', '형사들')} (${g.players.length})</h2><div class="sp-people">${g.players.map(p => person(p, `data-po="kick" data-v="${esc(p.pid)}" title="Tap to remove"`, p.wins ? `<small>★ ${p.wins}</small>` : '')).join('')}</div>
        <h3>${L('Drawing time (seconds)', '그리기 시간(초)')}</h3>${seg('secs', [60, 90, 120, 180], v => v)}
        <h3>${L('Turns to describe, each', '한 사람당 설명 횟수')}</h3>${seg('laps', [1, 2, 3], v => v)}
        <button class="btn big" data-po="start" ${n < MIN ? 'disabled' : ''}>${n < MIN ? L(`Need ${MIN - n} more`, `${MIN - n}명 더 필요해요`) : L('Start the case', '수사 시작')}</button>
        ${guideButton()}</section></div>`;
    }
    if (g.phase === 'draw') {
      const d = by(g.describer), list = drawers();
      return `<div class="po-bar">${person(d)}<div><h2>${name(g.describer)} ${L('is describing the suspect', '님이 용의자를 설명해요')}${offline(g.describer)}</h2><p class="note">${L('Listen and draw on your phone. No peeking!', '잘 듣고 휴대폰에 그려요. 훔쳐보기 금지!')}</p></div>
        <div class="po-time"><h1 id="po-clock" class="${left() <= 10 ? 'low' : ''}">${clock(left())}</h1>${turnLabel()}</div></div>
        ${grid(list.length, list.map(id => tile(id, `${name(id)}${offline(id)} ${g.done[id] ? '✅' : '✏️'}`, g.done[id] ? 'done' : '')).join(''))}
        <div class="po-row"><button class="btn small" data-po="collect">⏭ ${L('Stop drawing now', '지금 그만 그리기')}</button><button class="btn ghost small" data-po="skip">${L('New suspect', '용의자 바꾸기')}</button></div>`;
    }
    if (g.phase === 'judge') {
      return `<div class="po-bar">${person(by(g.describer))}<div><h2>${name(g.describer)} ${L('is picking the closest drawings…', '님이 가장 닮은 그림을 고르는 중…')}${offline(g.describer)}</h2></div><div class="po-time">${turnLabel()}</div></div>
        ${grid(g.gallery.length, g.gallery.map((id, i) => tile(id, `#${i + 1}`)).join(''))}
        <button class="link" data-po="skip">${L('Phone not working? Play this round again', '휴대폰이 안 되나요? 이번 라운드 다시 하기')}</button>`;
    }
    const next = `<button class="btn" data-po="next">${g.queue.length ? L('Next describer', '다음 설명자') : L('Final scores', '최종 점수')} ▶</button>`;
    if (g.phase === 'reveal') {
      const rest = g.gallery.filter(id => !g.picks.includes(id));
      return `<div class="po-reveal">${wanted(g.suspect, '', true)}
        <div class="po-podium">${g.picks.length ? g.picks.map((id, i) => tile(id, `${MEDALS[i]} ${name(id)} <em>+${POINTS[i]}</em>`, 'place' + (i + 1))).join('') : `<h2>${L('Nobody drew anything!', '아무도 그리지 않았어요!')}</h2>`}</div></div>
        ${rest.length ? `<div class="po-rest">${rest.map(id => tile(id, name(id))).join('')}</div>` : ''}${next}${scores()}`;
    }
    const won = g.winners.map(by).filter(Boolean);
    return `<h1 class="headline">${won.length > 1 ? L('Top detectives!', '최고의 형사들!') : L('Top detective!', '최고의 형사!')}</h1>${scene(1)}<div class="sp-people po-winners">${won.map(p => person(p)).join('')}</div>${scores()}
      <button class="btn big" data-po="start">${L('Play again', '다시 하기')}</button><button class="btn ghost" data-po="lobby">${L('Back to the lobby', '대기실로')}</button>`;
  }

  function render() {
    if (!g) return;
    document.body.classList.add('host', 'police');
    ambience('dusk');
    const html = `<header><span class="brand">${L('POLICE DESCRIPTION', '몽타주 수사대')}</span><span>${L('Room', '방')} ${g.code}</span><span><button class="link" data-po="full">⛶</button><button class="link" data-po="quit">${g.phase === 'lobby' ? L('All games', '게임 목록') : L('End game', '게임 끝내기')}</button></span></header>${status ? `<div class="warn">${esc(status)}</div>` : ''}<main>${screen()}</main>`;
    if (html === last) return;
    last = html; app().innerHTML = html;
  }
  function hostClick(e) {
    const el = e.target.closest('[data-po]');
    if (!el || el.disabled) return;
    const { po, v } = el.dataset;
    switch (po) {
      case 'full': document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); return;
      case 'secs': g.opts.secs = +v; break;
      case 'laps': g.opts.laps = +v; break;
      case 'kick': if (!ask(`Remove ${by(v).name}?`, `${by(v).name}님을 내보낼까요?`)) return; conns.get(v)?.send({ type: 'refused', why: 'The host removed you.' }); conns.delete(v); g.players = g.players.filter(p => p.pid !== v); break;
      case 'start': if (online().length < MIN) { g.phase = 'lobby'; break; } return start();
      case 'collect': return collect();
      case 'skip': return skip();
      case 'next': return nextTurn();
      case 'lobby': g.phase = 'lobby'; break;
      case 'quit':
        if (g.phase === 'lobby') { location.href = location.pathname; return; }
        if (!ask('End this game and return to the lobby?', '게임을 끝내고 대기실로 갈까요?')) return;
        clearTimeout(closing); closing = null; g.phase = 'lobby'; break;
    }
    update();
  }

  /* ---------- Player (phone) ---------- */
  let code, me, link, conn, v, people = [], retry, refused = false, key = '', pad = null, mine = { round: 0, strokes: [] }, picks = [], deadline = 0;
  function join(room) {
    code = room.toUpperCase().replace(/[^A-Z0-9]/g, '');
    me = store.get('police-player') || { pid: rand(20, 'abcdefghijklmnopqrstuvwxyz0123456789'), name: '', face: '' };
    // A name from another game in the collection can be reused.
    if (!me.name) { const other = ['hues', 'coyote', 'spy', 'fake', 'boom', 'poker', 'cave'].map(k => store.get(k + '-player')).find(x => x && x.name); if (other) me.name = other.name; }
    mine = store.get('police-sketch') || mine;
    document.body.classList.add('phone', 'police');
    loadArt(() => { key = ''; if (v) show(); });
    form();
    document.addEventListener('visibilitychange', () => { pad?.end(); if (!document.hidden && v && !(conn && conn.open)) connect(); });
    document.addEventListener('click', phoneClick);
    setInterval(() => {
      const t = document.getElementById('po-clock');
      if (!t || v?.phase !== 'draw') return;
      const s = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      t.textContent = clock(s); t.classList.toggle('low', s <= 10);
    }, 500);
  }
  function form(problem = '') {
    key = ''; pad = null;
    app().innerHTML = `<main class="join"><h2>${L('Police Description', '몽타주 수사대')} · ${esc(code)}</h2>${problem ? `<div class="warn">${esc(problem)}</div>` : ''}
      ${Face.pad}
      <form id="f"><input id="name" maxlength="14" placeholder="${say('Your name', '이름')}" required value="${esc(me.name)}"><button class="btn big">${L('Join game', '게임 참가')}</button></form></main>`;
    const $ = id => document.getElementById(id), pic = Face.picker($('cam'));
    $('f').onsubmit = e => {
      e.preventDefault();
      if (!pic.ready()) return alert(Face.need());
      me.name = $('name').value.trim(); me.face = pic.save(); store.set('police-player', me);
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
      let fresh = true;
      conn.on('open', () => { clearTimeout(retry); key = ''; conn.send({ type: 'hello', pid: me.pid, name: me.name, face: me.face }); });
      conn.on('data', m => {
        if (m.type === 'refused') { refused = true; v = null; p.destroy(); return form(m.why); }
        if (m.type === 'roster') { people = m.roster; if (v?.phase !== 'draw') key = ''; return; }
        v = m.view;
        // After a dropped connection, send the whole drawing again.
        if (fresh && v.phase === 'draw' && mine.round === v.round && mine.strokes.length) send({ type: 'all', round: v.round, strokes: mine.strokes });
        fresh = false;
        show();
      });
      conn.on('close', again);
    });
    p.on('error', again);
  }
  const send = m => conn && conn.open && conn.send(m);
  const who = id => people.find(p => p.pid === id) || { pid: id, name: '?', body: 0, face: '' };
  const keep = () => store.set('police-sketch', mine);

  function card(x, i) {
    const at = picks.indexOf(x.pid);
    return `<div class="po-tile ${at >= 0 ? 'picked' : ''}"><div class="po-paper">${Sketch.svg(x.strokes)}${at >= 0 ? `<b class="po-medal">${MEDALS[at]}</b>` : ''}</div><p>#${i + 1}</p>
      <div class="po-meds">${MEDALS.slice(0, Math.min(3, v.gallery.length)).map((m, j) => `<button data-medal="${j}" data-id="${esc(x.pid)}" aria-pressed="${at === j}">${m}</button>`).join('')}</div></div>`;
  }
  function judgeList() {
    const n = Math.min(3, v.gallery.length), ready = picks.slice(0, n).filter(Boolean).length === n;
    return `<div class="po-choices">${v.gallery.map(card).join('')}</div>
      <button class="btn big po-confirm" data-confirm ${ready ? '' : 'disabled'}>${ready ? L('Confirm my choice ✅', '이대로 결정 ✅') : L(`Pick the top ${n}…`, `${n}개를 골라요…`)}</button>`;
  }
  const scoreList = () => `<ul class="po-scores">${Object.entries(v.scores).sort((a, b) => b[1] - a[1]).map(([id, s]) => { const p = who(id); return `<li class="${id === me.pid ? 'me' : ''}">${look(p)}<b class="nm">${esc(p.name)}</b><span>${s}</span></li>`; }).join('')}</ul>`;

  function inner() {
    const p = who(me.pid);
    if (v.waiting) return `${person(p)}${Face.button}<h2>${L('You’re in!', '참가 완료!')}</h2><p class="note">${L('Watch the TV and wait for the game to start.', 'TV를 보며 게임 시작을 기다리세요.')}</p>${guideButton()}`;
    const top = `<div class="po-me">${look(p)}<b class="nm">${esc(p.name)}</b><span>${v.scores[me.pid] || 0} ★</span></div>`;
    const describer = v.describer === me.pid, dname = `<b class="nm">${esc(who(v.describer).name)}</b>`;
    if (v.phase === 'draw' && describer) return `${top}<h2>${L('Describe this suspect!', '이 용의자를 설명해요!')}</h2><p class="note">${L('Don’t let anyone see your screen.', '아무에게도 화면을 보여주지 마세요.')}</p>${wanted(v.suspect)}
      <h1 id="po-clock"></h1><p class="note" id="po-count"></p><button class="btn big" data-finished ${v.closing ? 'disabled' : ''}>${L('Finished describing ✅', '설명 끝 ✅')}</button>`;
    if (v.phase === 'draw') return `<div class="po-drawhead"><p>${L('Listen to', '잘 들어요:')} ${dname}</p><h2 id="po-clock"></h2></div><div id="po-pad"></div><button class="btn" data-done></button>`;
    if (v.phase === 'judge' && describer) return `<h2>${L('Which look most like your suspect?', '용의자와 가장 닮은 그림은?')}</h2><div class="po-pinned">${wanted(v.suspect)}</div><div id="po-judge">${judgeList()}</div>`;
    if (v.phase === 'judge') return `${top}${mascot()}<h2>${dname} ${L('is choosing…', '님이 고르는 중…')}</h2>${mine.round === v.round && mine.strokes.length ? `<div class="po-own">${Sketch.svg(mine.strokes)}</div>` : ''}`;
    if (v.phase === 'reveal') {
      const place = v.top.findIndex(x => x.pid === me.pid);
      return `${top}<h2>${place >= 0 ? `${MEDALS[place]} ${L(['1st place! +3', '2nd place! +2', '3rd place! +1'][place], ['1등! +3', '2등! +2', '3등! +1'][place])}` : describer ? L('Great describing!', '멋진 설명이었어요!') : L('Case closed!', '사건 해결!')}</h2>${wanted(v.suspect, '', true)}
        <div class="po-choices">${v.top.map((x, i) => `<div class="po-tile"><div class="po-paper">${Sketch.svg(x.strokes)}</div><p>${MEDALS[i]} <b class="nm">${esc(who(x.pid).name)}</b></p></div>`).join('')}</div>${describer ? `<button class="btn" data-next>${L('Next round ▶', '다음 라운드 ▶')}</button>` : ''}`;
    }
    const won = v.winners.includes(me.pid);
    return `${top}<h2>${won ? L('🏆 You won!', '🏆 이겼어요!') : L('Game over!', '게임 끝!')}</h2>${scoreList()}<p class="note">${L('Watch the TV to play again.', '다시 하려면 TV를 보세요.')}</p>`;
  }

  function show() {
    if (v.phase === 'draw') {
      deadline = Date.now() + v.left * 1000;
      if (mine.round !== v.round) { mine = { round: v.round, strokes: [] }; keep(); }
    }
    if (v.phase !== 'judge') picks = [];
    // Only rebuild when the screen really changes, so nothing is pulled out from under a finger.
    const next = [v.phase, v.round, v.describer === me.pid, !!v.waiting, v.phase === 'reveal' || v.phase === 'over' ? JSON.stringify(v.scores) : v.scores?.[me.pid]].join();
    if (next !== key) {
      pad?.end(); pad = null; key = next;
      app().innerHTML = `<header><span class="brand">${L('POLICE', '몽타주')}</span><span>${esc(who(me.pid).name)}</span></header><main class="join">${inner()}</main>`;
      window.scrollTo(0, 0);
      const box = document.getElementById('po-pad');
      if (box) {
        const round = v.round;
        pad = Sketch.pad(box, {
          strokes: mine.strokes,
          onStroke: (i, s) => { mine.strokes = pad ? pad.state.strokes : mine.strokes; if (s) send({ type: 'line', round, i, s }); keep(); },
          onCut: n => { mine.strokes = pad.state.strokes; send({ type: 'cut', round, n }); keep(); }
        });
        mine.strokes = pad.state.strokes;
      }
    }
    const fix = app().querySelector('[data-face]');
    if (!fix) Face.close();
    else fix.onclick = () => Face.editor(app().querySelector('.sp-person > span'), me.face, face => {
      me.face = face; store.set('police-player', me); key = '';
      send({ type: 'hello', pid: me.pid, name: me.name, face });
    });
    if (v.phase !== 'draw') return;
    const t = document.getElementById('po-clock'), done = app().querySelector('[data-done]'), count = document.getElementById('po-count');
    if (t) t.textContent = clock(v.left);
    if (count) count.innerHTML = L(`${v.finished} of ${v.drawers} artists say they’re done`, `${v.drawers}명 중 ${v.finished}명 완성`);
    if (done) {
      done.disabled = v.closing;
      done.dataset.done = v.done ? '1' : '';
      done.innerHTML = v.done ? L('Done ✅ (tap to keep drawing)', '완성 ✅ (더 그리려면 누르기)') : L('I’m done', '다 그렸어요');
      pad?.lock(v.done || v.closing);
    }
  }
  function phoneClick(e) {
    const el = e.target.closest('button');
    if (!el || el.disabled || !v) return;
    if ('done' in el.dataset) { pad?.end(); return send({ type: 'done', round: v.round, on: !el.dataset.done }); }
    if ('finished' in el.dataset) return ask('Finished describing? Drawing stops for everyone.', '설명이 끝났나요? 모두 그리기를 멈춰요.') && send({ type: 'finished', round: v.round });
    if ('medal' in el.dataset) {
      const j = +el.dataset.medal, id = el.dataset.id, was = picks[j] === id, at = picks.indexOf(id);
      if (at >= 0) picks[at] = null;
      if (!was) picks[j] = id;
      document.getElementById('po-judge').innerHTML = judgeList();
      return;
    }
    if ('confirm' in el.dataset) return send({ type: 'picks', round: v.round, picks: picks.slice(0, Math.min(3, v.gallery.length)) });
    if ('next' in el.dataset) return send({ type: 'next', round: v.round });
  }

  return { host, join, landing, hasSaved: () => !!store.get(KEY) };
})();
