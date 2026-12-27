/* Tick.. Tock.. Boom!!: everyone is on one team, cutting matching wires without seeing each other's.
   Unofficial family version based on the rules of Bomb Busters (Hisashi Hayashi, Cocktail Games),
   with its own art, characters, missions and gadgets. Rules are in tick-engine.js. */
window.Tick = (function () {
  const { app, esc, store, rand, confetti, flash, ambience, burst } = UI;
  const E = TickEngine;
  const pid_ = c => 'family-tick-v1-' + c, KEY = 'tick-host', MIN = E.MIN, MAX = E.MAX;
  const L = (en, ko) => `<span class="ht-en">${en}</span><span class="ht-ko">${ko}</span>`;
  const isKo = () => document.documentElement.lang === 'ko';
  const say = (en, ko) => isKo() ? ko : en;
  const ask = (en, ko) => confirm(say(en, ko));
  const random = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;

  /* The eight costumes, in the order they sit on images/tick/lobby. */
  const CAST = [
    ['Cactus Carl', '선인장 칼', '🌵', '#3fae5a'], ['Sushi Suki', '초밥 수키', '🍣', '#ff8a5c'], ['Disco Yeti', '디스코 설인', '❄️', '#7fd4ff'], ['Toaster Tina', '토스터 티나', '🍞', '#ff5d8f'],
    ['Pickle Pete', '피클 해적', '🥒', '#8cc63f'], ['Astro Hamster', '우주 햄스터', '🐹', '#ffb14a'], ['Chef Octo', '문어 셰프', '🐙', '#b678ff'], ['Granny Dragon', '용 할머니', '🐲', '#ff5252']
  ];

  /* ---------- pictures and sound ---------- */
  let assets = false;
  function loadArt(redraw) {
    Sprites.onLoad(redraw);
    if (assets) return;
    assets = true;
    Sprites.add('tick', 'images/tick/lobby');
  }
  const look = p => Sprites.figure('tick', p.body % 8, p.face, CAST[p.body % 8][2], p.body * 47);
  const person = (p, attrs = '', extra = '') => `<button class="sp-person" ${attrs || 'disabled'}>${look(p)}<b class="nm">${esc(p.name)}</b>${extra}</button>`;
  const costume = p => L(CAST[p.body % 8][0], CAST[p.body % 8][1]);

  /* Tocky, the mascot: an alarm clock who is very nervous about being a bomb. */
  function mascot(mood = 'calm') {
    const eyes = mood === 'boom' ? '<path class="tk-line" d="M42 66l14 14M56 66l-14 14M74 66l14 14M88 66l-14 14"/>'
      : mood === 'safe' ? '<path class="tk-line" d="M40 74q9-14 18 0M72 74q9-14 18 0"/>'
        : `<circle cx="49" cy="72" r="13" fill="#fff" stroke="#0c0520" stroke-width="3"/><circle cx="81" cy="72" r="13" fill="#fff" stroke="#0c0520" stroke-width="3"/><circle cx="${mood === 'sweat' ? 53 : 51}" cy="74" r="5" fill="#111"/><circle cx="${mood === 'sweat' ? 77 : 79}" cy="74" r="5" fill="#111"/>`;
    const mouth = { calm: 'M50 98q15 12 30 0', sweat: 'M48 102q6-8 11 0t11 0t11 0', safe: 'M44 92q21 30 42 0z', boom: 'M55 104q10-12 20 0z' }[mood];
    return `<svg class="tk-mascot ${mood}" viewBox="0 0 130 140" aria-hidden="true">
      <g stroke="#0c0520" stroke-width="4" stroke-linejoin="round"><path d="M36 122l-12 16M94 122l12 16" stroke-width="9" stroke-linecap="round"/>
      <path d="M12 46a22 22 0 0 1 32-26zM118 46a22 22 0 0 0-32-26z" fill="#ffcf3f"/><path d="M65 30V14M52 12h26" fill="none" stroke-linecap="round"/>
      <circle cx="65" cy="80" r="52" fill="${mood === 'boom' ? '#5a4444' : '#ff3d6e'}"/><circle cx="65" cy="80" r="41" fill="${mood === 'boom' ? '#8d7b78' : '#fff3d6'}"/></g>
      <path d="M65 43v7M65 110v7M28 80h7M95 80h7" stroke="#0c0520" stroke-width="3" stroke-linecap="round"/>
      ${eyes}<path d="${mouth}" class="tk-line" style="fill:${mood === 'safe' ? '#ff6f91' : 'none'}"/>
      ${mood === 'sweat' ? '<path d="M116 62q10 16 0 20t0-20z" fill="#41c7ff"/>' : ''}</svg>`;
  }

  const coverArt = '<img class="tk-cover" src="images/tick/cover.webp" alt="Tick.. Tock.. Boom!!">';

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
    ask: () => { for (let i = 0; i < 4; i++) tone(i % 2 ? 700 : 1100, .08, 'square', i * .5, .09); },
    cut: () => { tone(1800, .05, 'square', 0, .2); tone(700, .12, 'triangle', .07, .25); tone(1040, .2, 'triangle', .18, .2); },
    fail: () => { tone(160, .5, 'sawtooth', 0, .3, 90); tone(170, .5, 'square', 0, .2, 95); },
    gear: () => [700, 900, 1200].forEach((f, i) => tone(f, .12, 'triangle', i * .08, .2)),
    safe: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .4, 'triangle', i * .14, .25)),
    boom: () => { for (let i = 0; i < 14; i++) tone(40 + Math.random() * 120, .5 + Math.random(), 'sawtooth', i * .05, .22); }
  };
  function unlockSound() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch { } }

  /* ---------- wires (the tiles) ---------- */
  const valueText = key => key === 'y' ? L('yellow', '노랑') : key === 'r' ? L('red', '빨강') : key.slice(1);
  const chip = key => `<span class="tk-chip ${key[0]}">${key === 'y' ? '●' : key === 'r' ? '●' : key.slice(1)}</span>`;
  /* t: { k, v } when its face may be seen, { cut, tag, s } always. */
  function tile(t, attrs = '', cls = '') {
    const face = t.k ? `<b>${t.k === 'b' ? t.v : `<i></i>`}</b>${t.k !== 'b' ? `<small>${t.v}</small>` : ''}` : '<em></em>';
    const tag = t.tag && !t.cut ? `<span class="tk-tag ${t.tag[0]}">${t.tag[0] === 'b' ? t.tag.slice(1) : '●'}</span>` : '';
    return `<${attrs ? 'button ' + attrs : 'span'} class="tk-tile ${t.k || 'back'} ${t.cut ? 'cut' : ''} ${cls}">${face}${tag}</${attrs ? 'button' : 'span'}>`;
  }
  /* All of one player's stands, with the = and ≠ clips between neighbours. */
  function standsHtml(player, each) {
    const ids = [...new Set(player.tiles.map(t => t.s))];
    return ids.map(s => `<div class="tk-stand">${player.tiles.map((t, i) => {
      if (t.s !== s) return '';
      const link = player.links.find(l => l.i === i);
      return each(t, i) + (link ? `<span class="tk-link ${link.same ? 'same' : ''}">${link.same ? '=' : '≠'}</span>` : '');
    }).join('')}</div>`).join('');
  }

  /* ---------- rules ---------- */
  const RULES = [
    ['🤝', 'Everyone is on ONE team. Cut every wire and you all win.', '모두가 한 팀! 선을 전부 자르면 다 같이 승리.'],
    ['🔢', 'Your wires are sorted from small to big, left to right. Only you can see them.', '내 선은 왼쪽부터 작은 수 → 큰 수 순서. 나만 볼 수 있어요.'],
    ['🏷️', 'First, everyone puts one number tag on one of their blue wires.', '먼저 모두가 자기 파란 선 하나에 숫자표를 붙여요.'],
    ['✂️', 'Dual cut: pick one of your wires, then point at a teammate’s wire and say it is the same number.', '둘이 자르기: 내 선 하나를 고르고, 동료의 선을 가리켜 같은 숫자라고 말해요.'],
    ['✅', 'Right: both wires are cut. Wrong: the dial moves 1 step and that wire gets a tag.', '맞으면 두 선이 잘려요. 틀리면 다이얼 1칸 전진, 그 선에 숫자표.'],
    ['🔴', 'Point at a red wire and it is KABOOM at once.', '빨간 선을 가리키면 바로 펑!'],
    ['🟡', 'All yellow wires count as the same “number”: yellow.', '노란 선은 전부 같은 “노랑”이에요.'],
    ['☝️', 'Solo cut: if you hold ALL the wires left of one number (2 or 4), cut them yourself.', '혼자 자르기: 남은 그 숫자 선(2개나 4개)을 내가 전부 가졌다면 혼자 잘라요.'],
    ['🚩', 'If only red wires are left in your hand, show them on your turn.', '내 손에 빨간 선만 남으면 내 차례에 공개해요.'],
    ['👃', 'Once per mission, your Double Sniffer points at 2 wires. Either one can be right.', '미션당 한 번, 더블 탐지기로 선 2개를 가리켜요. 하나만 맞아도 성공.'],
    ['🧰', 'A gadget unlocks when 2 wires of its number are cut. Each works once.', '도구는 그 숫자의 선 2개가 잘리면 열려요. 한 번만 사용.'],
    ['🤫', 'No talking about your wires! No hints, no “I think…”.', '내 선 이야기 금지! 힌트도, “내 생각엔…”도 안 돼요.']
  ];
  function guide(html) {
    let box = document.getElementById('tk-guide');
    if (box) return box.remove();
    box = document.createElement('div'); box.id = 'tk-guide'; document.body.appendChild(box);
    box.onclick = e => { if (e.target === box || e.target.closest('[data-close]')) box.remove(); };
    box.innerHTML = `<div class="tk-sheet"><button class="btn ghost" data-close>✕ ${L('Close', '닫기')}</button>${html}</div>`;
  }
  const gearCard = (n, cls = '', attrs = '', note = '') => { const c = E.GEAR[n]; return `<${attrs ? 'button ' + attrs : 'div'} class="tk-gear ${cls}"><span class="num">${n}</span><em>${c.icon}</em><b>${L(c.en, c.ko)}</b>${note}</${attrs ? 'button' : 'div'}>`; };
  const rulesHtml = () => `<h2>${L('Rules', '규칙')}</h2>${RULES.map(([i, en, ko]) => `<p class="tk-rule"><em>${i}</em><span>${L(en, ko)}</span></p>`).join('')}<h3>${L('Gadgets', '도구')}</h3>${Object.entries(E.GEAR).map(([n, c]) => `<p class="tk-rule"><em>${c.icon}</em><span><b>${n}. ${L(c.en, c.ko)}</b><br>${L(c.den, c.dko)}</span></p>`).join('')}`;
  const guideButton = () => `<button class="btn ghost small" data-tk-rules>📜 ${L('Rules', '규칙')}</button>`;
  document.addEventListener('click', e => { if (e.target.closest('[data-tk-rules]')) guide(rulesHtml()); });

  /* ---------- Host (TV) ---------- */
  let g, peer, status = 'Connecting…', last = '', timer = null, heard = 0;
  const conns = new Map();
  const by = id => g.players.find(p => p.pid === id);
  const online = () => g.players.filter(p => conns.has(p.pid));
  const S = () => g.S;
  const seatOf = pid => g.S ? g.S.players.findIndex(p => p.id === pid) : -1;
  const at = i => by(S().players[i].id) || { pid: '', name: '?', body: 0, face: '' };

  function host(resume) {
    g = (resume && store.get(KEY)) || { code: rand(5, 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'), players: [], phase: 'lobby', opts: {}, serial: 0, record: {}, captain: -1, S: null };
    g.opts = { mission: 1, level: 'normal', quiet: false, ...g.opts };
    heard = g.S?.last?.n || 0;
    document.addEventListener('pointerdown', unlockSound);
    document.addEventListener('click', hostClick);
    loadArt(() => { last = ''; render(); });
    open(); update(); schedule();
    window.addEventListener('resize', fit);
    window.addEventListener('beforeunload', () => peer && peer.destroy());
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
  function receive(c, m) {
    if (!m) return;
    if (m.type === 'hello') {
      const id = String(m.pid || '').slice(0, 40), name = String(m.name || '').trim().slice(0, 14);
      if (!id || !name) return;
      let p = by(id);
      if (!p) {
        const same = g.players.find(x => x.name.toLowerCase() === name.toLowerCase());
        if (same && conns.has(same.pid)) return c.send({ type: 'refused', why: 'That name is taken.' });
        if (same) { const seat = g.S?.players.find(x => x.id === same.pid); if (seat) seat.id = id; (p = same).pid = id; }
        else if (g.players.length >= MAX) return c.send({ type: 'refused', why: 'The room is full.' });
        else {
          const body = [...Array(8).keys()].find(k => !g.players.some(x => x.body === k));
          g.players.push(p = { pid: id, name, body });
        }
      }
      p.face = String(m.face || '').slice(0, 80000);
      c.pid = id; c.sentRoster = ''; conns.set(id, c); return update();
    }
    const p = by(c.pid);
    if (!p || conns.get(p.pid) !== c || g.phase !== 'game') return;
    if (m.type === 'again' && S().phase === 'over') return m.n === g.serial && start(S().result.won);
    // The mission number stops a late tap from landing on the next mission.
    const me = seatOf(p.pid);
    if (me < 0 || m.n !== g.serial) return;
    let ok = false;
    if (m.type === 'tag') ok = E.placeTag(S(), me, m.i);
    else if (m.type === 'cut') ok = E.declare(S(), me, m.move);
    else if (m.type === 'choose') ok = E.choose(S(), me, m.i);
    else if (m.type === 'solo') ok = E.solo(S(), me, m.key);
    else if (m.type === 'reds') ok = E.reds(S(), me);
    else if (m.type === 'gear') ok = E.useGear(S(), me, m.slot, m.args || {});
    if (ok) changed();
    else c.send({ type: 'nope' });
  }

  function start(advance) {
    clearTimeout(timer); timer = null;
    // Seats stay as they are between missions, so the captain can move one to the left each time.
    const here = online();
    if (here.length < MIN) { g.phase = 'lobby'; return update(); }
    if (advance && g.opts.mission < E.MISSIONS.length) g.opts.mission++;
    g.captain = g.captain < 0 ? random(here.length) : (g.captain + 1) % here.length;
    g.S = E.newMission(here.map(p => p.pid), { mission: g.opts.mission, captain: g.captain, level: g.opts.level });
    g.phase = 'game'; g.serial++; g.counted = false; heard = 0;
    flash(say(`Mission ${g.opts.mission}`, `미션 ${g.opts.mission}`), say(E.MISSIONS[g.opts.mission - 1].en, E.MISSIONS[g.opts.mission - 1].ko), 'day');
    update();
  }

  /* Sounds and big title cards for whatever just happened. */
  function changed() {
    const s = S(), last_ = s.last;
    if (last_ && last_.n !== heard) {
      heard = last_.n;
      if (last_.type === 'ask') SOUND.ask();
      if (last_.type === 'cut' || last_.type === 'solo' || last_.type === 'reds') SOUND.cut();
      if (last_.type === 'gear') SOUND.gear();
      if (last_.type === 'fail' && s.phase !== 'over') { SOUND.fail(); if (!last_.safe) flash(say('WRONG WIRE!', '땡!'), say('Tick… tock…', '째깍… 째깍…'), 'blood'); }
    }
    if (s.phase === 'over' && !g.counted) {
      g.counted = true;
      const rec = g.record[s.mission] = g.record[s.mission] || [0, 0];
      rec[s.result.won ? 0 : 1]++;
      if (s.result.won) { SOUND.safe(); flash(say('DEFUSED!', '해체 성공!'), '🎉', 'save'); confetti(); burst(['✂️', '🎉', '⭐'], 40); }
      else {
        SOUND.boom(); flash(say('BOOM!!', '펑!!'), s.result.why === 'red' ? say('That was a red wire', '빨간 선이었어요') : say('The dial hit the skull', '다이얼이 해골에 도착'), 'blood');
        burst(['💥', '🔥', '⏰', '✨'], 50); document.body.classList.add('quake'); setTimeout(() => document.body.classList.remove('quake'), 900);
      }
    }
    update(); schedule();
  }
  /* A short, tense pause between pointing at a wire and finding out. */
  function schedule() {
    if (timer || g.phase !== 'game' || !S()?.ask) return;
    timer = setTimeout(() => { timer = null; if (g.phase === 'game' && E.resolve(S())) changed(); }, 2600);
  }

  /* ---------- sending to phones ---------- */
  /* What everyone may see: faces of cut wires only. */
  const open_ = t => t.cut ? { s: t.s, cut: true, k: t.k, v: t.v } : { s: t.s, cut: false, tag: t.tag };
  function view(p) {
    if (g.phase !== 'game') return { phase: 'lobby', me: p.pid };
    const s = S(), me = seatOf(p.pid);
    const base = {
      phase: s.phase, n: g.serial, me: p.pid, seat: me, mission: s.mission, M: s.M, turn: s.turn, tagging: s.tagging, captain: s.captain,
      strikes: s.strikes, lives: s.lives, gear: s.gear, ask: s.ask, last: s.last, result: s.result,
      players: s.players.map((x, i) => ({
        id: x.id, detector: x.detector, links: x.links,
        // Your own faces go to your own phone. Nobody else's do, until the mission is over.
        tiles: x.tiles.map(t => i === me || s.phase === 'over' ? { ...t } : open_(t))
      }))
    };
    if (s.choose) base.choose = { kind: s.choose.kind, q: s.choose.ask.q, p: s.choose.ask.p, options: s.choose.options };
    if (me >= 0) { base.solo = E.soloKeys(s, me); base.reds = E.canReds(s, me); }
    return base;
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
  const name = i => `<b class="nm">${esc(at(i).name)}</b>`;
  function lobby() {
    const url = `${location.origin}${location.pathname}?game=tick&join=${g.code}`, q = qrcode(0, 'M');
    q.addData(url); q.make();
    const n = online().length, m = E.setup(E.MISSIONS[g.opts.mission - 1], n);
    const card = p => person(p, `data-tk="kick" data-v="${esc(p.pid)}"`, `<small>${costume(p)}${conns.has(p.pid) ? '' : ' 📵'}</small>`);
    const num = E.top(m.size, Math.max(MIN, n));
    const count = ([used, shown]) => used === shown ? used : L(`${used} of ${shown}`, `${shown}개 중 ${used}개`);
    return `<div class="lobby"><section class="panel center">${coverArt}<h2>${L('Scan to join', 'QR을 찍고 참가하세요')}</h2><div class="qr">${q.createSvgTag({ cellSize: 6, margin: 12, scalable: true })}</div><div class="code">${g.code}</div><a class="url" href="${url}" target="_blank">${url}</a></section>
      <section class="panel"><h2>${L('Bomb squad', '해체반')} (${g.players.length}/${MAX})</h2><p class="note">${L('Tap a player to remove them.', '내보내려면 사람을 누르세요.')}</p><div class="sp-people">${g.players.map(card).join('')}</div>
        <button class="btn big" data-tk="start" ${n >= MIN ? '' : 'disabled'}>${n >= MIN ? L('Start the mission', '미션 시작') : L(`Need ${MIN - n} more`, `${MIN - n}명 더 필요해요`)}</button></section>
      <section class="panel"><h3>${L('Mission', '미션')}</h3><div class="tk-missions">${E.MISSIONS.map((x, i) => `<button data-tk="mission" data-v="${i + 1}" class="${g.opts.mission === i + 1 ? 'on' : ''}">${i + 1}${g.record[i + 1]?.[0] ? '<i>✔</i>' : ''}</button>`).join('')}</div>
        <p class="tk-name">“${L(m.en, m.ko)}”</p><p class="note">🔵 1–${num} · 🟡 ${count(m.yellow)} · 🔴 ${count(m.red)} · 🧰 ${m.gear ? L('gadgets', '도구 있음') : L('no gadgets', '도구 없음')}${g.record[g.opts.mission] ? `<br>${L('Won', '성공')} ${g.record[g.opts.mission][0]} · ${L('Boom', '펑')} ${g.record[g.opts.mission][1]}` : ''}</p>
        <h3>${L('Mistakes', '실수 허용')}</h3><div class="seg tk-seg">${[['easy', L('Relaxed', '여유')], ['normal', L('Normal', '보통')], ['hard', L('Sweaty', '아슬아슬')]].map(([v, label]) => `<button data-tk="level" data-v="${v}" class="${g.opts.level === v ? 'on' : ''}">${label}</button>`).join('')}</div>
        <button class="btn ghost small" data-tk="quiet">${g.opts.quiet ? '🔇 ' + L('Sound off', '소리 끔') : '🔊 ' + L('Sound on', '소리 켬')}</button>${guideButton()}</section></div>`;
  }

  /* The spinner: one wedge per step, the last one is the skull. */
  function dial() {
    const s = S(), n = s.lives, span = 270 / n, start = -135;
    const pt = (deg, r) => { const a = (deg - 90) * Math.PI / 180; return `${(100 + r * Math.cos(a)).toFixed(2)} ${(100 + r * Math.sin(a)).toFixed(2)}`; };
    let wedges = '';
    for (let k = 0; k <= n; k++) {
      // Steps 0..n-1 are safe places for the needle; step n is the skull.
      const from = start - span / 2 + k * span, to = from + span, hue = Math.round(130 - 130 * k / n);
      wedges += `<path d="M100 100L${pt(from, 90)}A90 90 0 0 1 ${pt(to, 90)}Z" fill="${k === n ? '#2b1a2e' : `hsl(${hue} 75% 52%)`}" stroke="#0c0520" stroke-width="3"/>`;
      const [x, y] = pt(start + k * span, 70).split(' ');
      wedges += `<text x="${x}" y="${y}">${k === n ? '💀' : n - k}</text>`;
    }
    const angle = start + Math.min(s.strikes, n) * span;
    return `<div class="tk-dial ${n - s.strikes === 1 ? 'danger' : ''}"><svg viewBox="0 0 200 200">${wedges}<circle cx="100" cy="100" r="42" fill="#12091f" stroke="#0c0520" stroke-width="4"/>
      <g class="tk-needle" style="transform:rotate(${angle}deg)"><path d="M93 100L100 24l7 76z" fill="#fff" stroke="#0c0520" stroke-width="3"/></g><circle cx="100" cy="100" r="13" fill="#ffcf3f" stroke="#0c0520" stroke-width="4"/></svg>
      <p>${L(`${Math.max(0, n - s.strikes)} mistake${n - s.strikes === 1 ? '' : 's'} to BOOM`, `실수 ${Math.max(0, n - s.strikes)}번이면 펑`)}</p></div>`;
  }
  function ruler() {
    const s = S(), done = E.counts(s);
    const mark = (n, k) => s.markers.filter(m => m.n === n && m.k === k).map(m => `<i class="tk-mark ${k}">${m.maybe ? '?' : ''}</i>`).join('');
    return `<div class="tk-ruler">${[...Array(s.M).keys()].map(i => i + 1).map(n => `<div class="${done['b' + n] === 4 ? 'done' : ''}"><b>${done['b' + n] === 4 ? '✔' : n}</b><span>${[0, 1, 2, 3].map(k => `<em class="${k < (done['b' + n] || 0) ? 'on' : ''}"></em>`).join('')}</span>${mark(n, 'y')}${mark(n, 'r')}</div>`).join('')}</div>`;
  }
  const gearRow = () => S().gear.length ? `<div class="tk-gears">${S().gear.map(x => gearCard(x.n, x.used ? 'used' : x.ready ? 'ready' : 'locked', '', `<small>${x.used ? L('used', '사용함') : x.ready ? L('READY!', '사용 가능!') : `🔒 ${L(`cut two ${x.n}s`, `${x.n} 두 개 자르기`)}`}</small>`)).join('')}</div>` : '';

  const keysText = keys => keys.map(valueText).join(L(' or ', ' 또는 '));
  /* One line saying what just happened. */
  function story() {
    const s = S(), x = s.last;
    if (s.phase === 'tags') return `<div class="tk-say">🏷️ ${name(s.tagging)} ${L('is placing a number tag', '님이 숫자표를 붙이는 중')}</div>`;
    if (s.ask) return `<div class="tk-say ask">${name(s.ask.p)} → ${name(s.ask.q)}: <strong>${s.ask.picks.length > 1 ? L('Is one of these', '이 중에 하나가') : L('Is this', '이거')} ${keysText(s.ask.keys)}?</strong>${s.ask.use.length ? `<small>${s.ask.use.map(u => u === 'double' ? '👃×2' : E.gearById(u).icon).join(' ')}</small>` : ''}<span class="tk-ticking">${L('tick… tock…', '째깍… 째깍…')}</span></div>`;
    if (s.choose) return `<div class="tk-say ask">${name(s.choose.ask.q)} ${s.choose.kind === 'swap' ? L('is choosing a wire to hand over', '님이 건네줄 선을 고르는 중') : s.choose.kind === 'cut' ? L('is choosing which wire to cut', '님이 자를 선을 고르는 중') : L('is choosing which wire gets the tag', '님이 숫자표 붙일 선을 고르는 중')}</div>`;
    let text = '';
    if (!x || x.type === 'tag') text = `${L('No talking about your wires!', '내 선 이야기는 금지!')}`;
    else if (x.type === 'cut') text = `✂️ ${L('SNIP!', '싹둑!')} ${name(x.p)} + ${name(x.q)} ${L('cut', '자름')} ${chip(x.key)}`;
    else if (x.type === 'fail') text = `${x.safe ? '🫧' : '❌'} ${L('Nope.', '아니에요.')} ${name(x.p)} ${L('asked', '질문:')} ${keysText(x.keys)}. ${L('A tag went on', '숫자표:')} ${name(x.q)}`;
    else if (x.type === 'red') text = `🔴 ${name(x.p)} ${L('pointed at a RED wire of', '님이 빨간 선을 가리켰어요 →')} ${name(x.q)}`;
    else if (x.type === 'solo') text = `✂️ ${name(x.p)} ${L('solo cut', '혼자 자름:')} ${x.count} × ${chip(x.key)}`;
    else if (x.type === 'swap') text = `📻 ${name(x.p)} ⇄ ${name(x.q)} ${L('swapped a wire', '선을 맞바꿨어요')}`;
    else if (x.type === 'reds') text = `🚩 ${name(x.p)} ${L('showed their red wires', '님이 빨간 선을 공개')}`;
    else if (x.type === 'gear') {
      const c = E.GEAR[x.num];
      text = `${c.icon} ${name(x.p)} ${L('used', '사용:')} ${L(c.en, c.ko)}`;
      if (c.id === 'sniff') text += `<br>🐶 ${x.who.length ? `${L('Woof! Still holding', '멍멍! 아직 가진 사람:')} ${x.num && chip('b' + x.num)} ${x.who.map(name).join(', ')}` : L('Silence. Nobody has it.', '조용… 아무도 없어요.')}`;
      if (c.id === 'snack') text += ` → ${name(x.q)}`;
    }
    const next = s.phase !== 'play' ? '' : `<div class="tk-say">📱 ${name(s.turn)}: ${L('your turn! Follow the steps on your phone', '님 차례! 휴대폰의 순서를 따라 하세요')}</div>`;
    return `<div class="tk-say">${text}</div>${next}`;
  }

  function seat(i) {
    const s = S(), x = s.players[i], p = at(i);
    const active = s.phase === 'tags' ? s.tagging === i : s.phase === 'play' && s.turn === i;
    const x_ = s.last || {};
    const aimed = k => s.ask?.q === i && s.ask.picks.includes(k) || s.choose?.ask.q === i && s.choose.options.includes(k);
    const fresh = k => x_.type === 'cut' && (x_.q === i && x_.i === k || x_.p === i && x_.own === k) || x_.type === 'fail' && x_.q === i && x_.i === k || x_.type === 'gear' && x_.q === i && x_.i === k;
    const show = t => s.phase === 'over' ? (t.cut ? t : { ...t, tag: null }) : open_(t);
    const left = E.uncut(x).length;
    return `<section class="tk-seat ${active ? 'active' : ''} ${left ? '' : 'clear'}" style="--team:${CAST[p.body % 8][3]}">
      <div class="tk-who">${look(p)}<div><b class="nm">${esc(p.name)}</b><small>${s.captain === i ? `⭐ ${L('Captain', '대장')} · ` : ''}${left ? L(`${left} left`, `${left}개 남음`) : `✔ ${L('all clear', '완료')}`}${conns.has(x.id) ? '' : ' 📵'}</small></div><span class="tk-det ${x.detector ? '' : 'used'}" title="Double Sniffer">👃×2</span></div>
      <div class="tk-stands">${standsHtml(x, (t, k) => tile(show(t), '', `${aimed(k) ? 'aimed' : ''} ${fresh(k) ? 'fresh' : ''} ${s.phase === 'over' && !t.cut ? 'leftover' : ''}`))}</div></section>`;
  }
  function screen() {
    if (g.phase === 'lobby') return lobby();
    const s = S(), n = s.players.length, m = E.MISSIONS[s.mission - 1];
    // Round the table: along the top from the left, then back along the bottom.
    const upper = Math.ceil(n / 2), order = [...Array(n).keys()];
    const mood = s.phase === 'over' ? (s.result.won ? 'safe' : 'boom') : s.ask || s.lives - s.strikes <= 1 ? 'sweat' : 'calm';
    const end = s.phase !== 'over' ? '' : `<div class="tk-end"><h1>${s.result.won ? L('Defused!', '해체 성공!') : L('BOOM!!', '펑!!')}</h1><div class="tk-row"><button class="btn small" data-tk="again">${s.result.won && s.mission < E.MISSIONS.length ? L('Next mission', '다음 미션') : L('Try again', '다시 하기')} ▶</button><button class="btn ghost small" data-tk="lobby">${L('Lobby', '대기실')}</button></div></div>`;
    const stuck = s.phase === 'tags' ? s.tagging : s.choose ? s.choose.ask.q : null;
    return `<div class="tk-table n${n}"><div class="tk-side" style="--n:${upper}">${order.slice(0, upper).map(seat).join('')}</div>
      <div class="tk-board"><div class="tk-mid"><p class="tk-name">${L('Mission', '미션')} ${s.mission} · “${L(m.en, m.ko)}”</p>${ruler()}${end || story()}${gearRow()}</div><div class="tk-spin">${mascot(mood)}${dial()}</div></div>
      <div class="tk-side" style="--n:${Math.max(1, n - upper)}">${order.slice(upper).reverse().map(seat).join('')}</div></div>
      <div class="tk-row tools">${guideButton()}<button class="btn ghost small" data-tk="quiet">${g.opts.quiet ? '🔇' : '🔊'}</button>${stuck !== null && stuck !== undefined ? `<button class="link" data-tk="stuck">${L('Phone not working? Choose for', '휴대폰이 안 되나요? 대신 고르기:')} ${name(stuck)}</button>` : ''}</div>`;
  }
  function render() {
    if (!g) return;
    document.body.classList.add('host', 'tick');
    ambience('dusk');
    const html = `<header><span class="brand">TICK.. TOCK.. BOOM!!</span><span>${L('Room', '방')} ${g.code}</span><span><button class="link" data-tk="full">⛶</button><button class="link" data-tk="quit">${g.phase === 'lobby' ? L('All games', '게임 목록') : L('End game', '게임 끝내기')}</button></span></header>${status ? `<div class="warn">${esc(status)}</div>` : ''}<main>${screen()}</main>`;
    if (html === last) return;
    last = html; app().innerHTML = html;
    fit();
  }
  /* Shrink the board until the whole table is on screen, whatever the TV. */
  function fit() {
    const main = app().querySelector('main'), table = main?.querySelector('.tk-table');
    if (!table) return;
    main.style.zoom = 1;
    const need = main.offsetTop + main.scrollHeight - 40;   // the bottom padding may hang off
    if (need > innerHeight && innerWidth > innerHeight) main.style.zoom = Math.max(.6, (innerHeight - main.offsetTop) / (need - main.offsetTop));
  }
  function hostClick(e) {
    const el = e.target.closest('[data-tk]');
    if (!el || el.disabled) return;
    const { tk, v } = el.dataset;
    switch (tk) {
      case 'full': document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); return;
      case 'kick': if (!ask(`Remove ${by(v).name}?`, `${by(v).name}님을 내보낼까요?`)) return; conns.get(v)?.send({ type: 'refused', why: 'The host removed you.' }); conns.delete(v); g.players = g.players.filter(p => p.pid !== v); break;
      case 'mission': g.opts.mission = +v; break;
      case 'level': g.opts.level = v; break;
      case 'quiet': g.opts.quiet = !g.opts.quiet; break;
      case 'start': return start(false);
      case 'again': return start(S().result.won);
      case 'lobby': g.phase = 'lobby'; break;
      case 'stuck': {
        const s = S();
        if (s.choose) E.choose(s, s.choose.ask.q, s.choose.options[random(s.choose.options.length)]);
        else if (s.phase === 'tags') { const list = s.players[s.tagging].tiles.map((t, i) => t.k === 'b' ? i : -1).filter(i => i >= 0); E.placeTag(s, s.tagging, list[random(list.length)]); }
        return changed();
      }
      case 'quit': if (g.phase === 'lobby') { location.href = location.pathname; return; } if (!ask('End this mission and return to the lobby?', '미션을 끝내고 대기실로 갈까요?')) return; clearTimeout(timer); timer = null; g.phase = 'lobby'; break;
    }
    update();
  }

  /* ---------- Player (phone) ---------- */
  let code, me, link, conn, v, people = [], retry, refused = false, key = '', buzzed = '';
  /* What this phone has picked so far. Nothing is sent until the big button. */
  let sel = { mine: [], target: null, picks: [], use: [], gear: null }, stamp = '', hidden = false;
  const clearSel = () => sel = { mine: [], target: null, picks: [], use: [], gear: null };
  function join(room) {
    code = room.toUpperCase().replace(/[^A-Z0-9]/g, '');
    me = store.get('tick-player') || { pid: rand(20, 'abcdefghijklmnopqrstuvwxyz0123456789'), name: '', face: '' };
    // A face taken for another game in the collection can be reused.
    if (!me.face) { const other = ['bomb', 'cave', 'hues', 'coyote', 'spy', 'fake', 'boom', 'poker'].map(k => store.get(k + '-player')).find(x => x && x.face); if (other) Object.assign(me, { name: other.name, face: other.face }); }
    document.body.classList.add('phone', 'tick');
    loadArt(() => { key = ''; if (v) show(); });
    form();
    document.addEventListener('visibilitychange', () => { if (!document.hidden && v && !(conn && conn.open)) connect(); });
    document.addEventListener('click', phoneClick);
  }
  function form(problem = '') {
    key = '';
    app().innerHTML = `<main class="join"><h2>Tick.. Tock.. Boom!! · ${esc(code)}</h2>${problem ? `<div class="warn">${esc(problem)}</div>` : ''}
      <p class="note">${L('Put your face in the circle. Drag to move, pinch to resize.', '원 안에 얼굴을 맞추세요. 끌어서 옮기고 두 손가락으로 크기를 바꿔요.')}</p><canvas id="cam" width="240" height="240"></canvas>
      <input id="zoom" type="range" min="1" max="4" step="0.05" value="1" aria-label="Zoom">
      <label class="btn ghost">📸 ${L('Take photo', '사진 찍기')}<input id="file" type="file" accept="image/*" capture="user" hidden></label>
      <form id="f"><input id="name" maxlength="14" placeholder="${say('Your name', '이름')}" required value="${esc(me.name)}"><button class="btn big">${L('Join game', '게임 참가')}</button></form></main>`;
    const $ = id => document.getElementById(id), pic = Face.picker($('cam'), $('zoom'), $('file'), me.face);
    $('f').onsubmit = e => {
      e.preventDefault();
      if (!pic.ready()) return alert(say('Take a photo first!', '먼저 사진을 찍으세요!'));
      me.name = $('name').value.trim(); me.face = pic.save(); store.set('tick-player', me);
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
        clearTimeout(waiting);
        if (m.type === 'nope') { UI.flash(say('That didn’t work', '안 됐어요'), say('Check the TV and try again', 'TV를 확인하고 다시 해 보세요'), 'blood'); key = ''; return v && show(); }
        if (m.type === 'refused') { refused = true; v = null; p.destroy(); return form(m.why); }
        if (m.type === 'roster') { people = m.roster; key = ''; return; }
        v = m.view; show();
      });
      conn.on('close', again);
    });
    p.on('error', again);
  }
  let waiting;
  const reconnect = () => { UI.flash(say('Reconnecting…', '다시 연결 중…'), say('Then tap again', '연결되면 다시 누르세요'), 'blood'); connect(); };
  /* The TV always answers a tap. Silence means the link has died. */
  const send = m => {
    if (!(conn && conn.open)) return reconnect();
    conn.send({ ...m, n: v.n });
    clearTimeout(waiting); waiting = setTimeout(reconnect, 5000);
  };
  const who = id => people.find(p => p.pid === id) || { pid: id, name: '?', body: 0, face: '' };
  const pl = i => who(v.players[i].id);
  const pname = i => `<b class="nm">${esc(pl(i).name)}</b>`;

  const readyGear = id => v.gear.findIndex(x => x.ready && !x.used && E.GEAR[x.n].id === id);
  const left = (i, s) => v.players[i].tiles.map((t, k) => !t.cut && (s === undefined || t.s === s) ? k : -1).filter(k => k >= 0);
  const limit = () => sel.use.includes('triple') ? 3 : sel.use.includes('double') ? 2 : 1;
  const wanted = () => {
    if (sel.target === null || !sel.picks.length) return 0;
    const all = left(sel.target, v.players[sel.target].tiles[sel.picks[0]].s).length;
    return sel.use.includes('mega') ? all : Math.min(limit(), all);
  };

  /* Can the Twin or Not-Twins clip go on wire i and its right-hand neighbour? */
  const pairOk = i => {
    const t = v.players[v.seat].tiles, a = t[i], b = t[i + 1];
    return !!b && a.s === b.s && !(a.cut && b.cut) && (E.keyOf(a) === E.keyOf(b)) === (E.GEAR[v.gear[sel.gear].n].id === 'same');
  };

  /* My own wires, always on screen. */
  function hand(mode) {
    const x = v.players[v.seat];
    const each = (t, i) => {
      const shown = hidden && !t.cut ? { s: t.s, cut: false, tag: t.tag } : t;
      let can = false;
      if (mode === 'tag') can = t.k === 'b' && !t.cut;
      if (mode === 'cut') can = !t.cut && (sel.use.some(u => u !== 'bubble') ? t.k === 'b' : t.k !== 'r');
      if (mode === 'swap') can = !t.cut;
      if (mode === 'label') can = !t.cut && !t.tag;
      if (mode === 'pair') can = pairOk(i);
      const picked = mode === 'cut' && sel.mine.includes(i) || mode === 'pair' && (sel.mine[0] === i || sel.mine[0] === i - 1) && sel.mine.length || (mode === 'label' || mode === 'swap') && sel.mine[0] === i;
      return tile(shown, can ? `data-mine="${i}"` : '', `${picked ? 'picked' : ''} ${mode && !can ? 'dim' : ''}`);
    };
    return `<div class="tk-hand"><div class="tk-handhead"><b>${L('Your wires', '내 선')}</b><button class="link" data-hide>${hidden ? '👁 ' + L('Show', '보기') : '🙈 ' + L('Hide', '가리기')}</button></div><div class="tk-line1">${standsHtml(x, each)}</div></div>`;
  }
  /* A teammate's wires, backs only. */
  function theirs(q, pickable) {
    return `<div class="tk-theirs"><div class="tk-line1">${standsHtml(v.players[q], (t, i) => tile(t.cut ? t : { s: t.s, tag: t.tag }, pickable(t, i) ? `data-their="${i}"` : '', sel.picks.includes(i) ? 'picked' : ''))}</div></div>`;
  }
  const mates = (attr, ok = () => true) => `<div class="tk-mates">${v.players.map((x, i) => i !== v.seat && left(i).length && ok(i) ? `<button ${attr}="${i}" class="${sel.target === i ? 'on' : ''}">${look(pl(i))}<b class="nm">${esc(pl(i).name)}</b><small>${left(i).length} 🔌</small></button>` : '').join('')}</div>`;

  /* Gadgets you use on their own, at any time. */
  function gearPanel() {
    if (sel.gear === null) return '';
    const slot = sel.gear, card = E.GEAR[v.gear[slot].n];
    const head = `<div class="tk-panel"><h3>${card.icon} ${L(card.en, card.ko)}</h3><p>${L(card.den, card.dko)}</p>`;
    const foot = `<button class="link" data-cancel>${L('Cancel', '취소')}</button></div>`;
    let body = '';
    if (card.need === '') {
      const nothing = card.id === 'rewind' ? !v.strikes : v.players.every(x => x.detector);
      body = nothing ? `<p class="note">${L('Nothing to fix right now. Save it!', '지금은 쓸 필요가 없어요. 아껴 두세요!')}</p>` : `<button class="btn" data-use>${L('Use it', '사용하기')}</button>`;
    } else if (card.need === 'mate') body = `<div class="tk-mates">${v.players.map((x, i) => left(i).length && i !== v.turn ? `<button data-turnto="${i}">${look(pl(i))}<b class="nm">${esc(pl(i).name)}</b></button>` : '').join('')}</div>`;
    else if (card.need === 'number') body = `<div class="tk-nums">${[...Array(v.M).keys()].map(i => `<button data-num="${i + 1}">${i + 1}</button>`).join('')}</div>`;
    else if (card.need === 'own') body = `<p class="note">👇 ${card.id === 'label' ? L('Tap one of your wires.', '내 선 하나를 누르세요.') : L('Tap the LEFT wire of the pair.', '두 선 중 왼쪽 선을 누르세요.')}</p>${hand(card.id === 'label' ? 'label' : 'pair')}<button class="btn" data-use ${sel.mine.length ? '' : 'disabled'}>${L('Clip it on', '붙이기')}</button>`;
    else if (card.need === 'swap') body = `<p class="note">${L('1. Tap the wire you will give. 2. Choose who to swap with.', '1. 줄 선을 누르세요. 2. 바꿀 동료를 고르세요.')}</p>${hand('swap')}${mates('data-aim')}<button class="btn" data-use ${sel.mine.length && sel.target !== null ? '' : 'disabled'}>📻 ${L('Swap', '맞바꾸기')}</button>`;
    else if (card.need === 'their') body = `${mates('data-aim')}${sel.target === null ? '' : theirs(sel.target, t => !t.cut && !t.tag)}<button class="btn" data-use ${sel.picks.length ? '' : 'disabled'}>🔦 ${L('Shine!', '비추기!')}</button>`;
    const none = card.need === 'own' ? !v.players[v.seat].tiles.some((t, i) => card.id === 'label' ? !t.cut && !t.tag : pairOk(i))
      : card.need === 'their' && !v.players.some((x, i) => i !== v.seat && x.tiles.some(t => !t.cut && !t.tag));
    if (none) body = `<p class="note">${L('There is no wire you can use this on right now. Press Cancel.', '지금은 쓸 수 있는 선이 없어요. 취소를 누르세요.')}</p>`;
    return head + body + foot;
  }
  function gearList() {
    const usable = v.gear.map((x, i) => ({ ...x, i })).filter(x => x.ready && !x.used && E.GEAR[x.n].need !== 'mod');
    if (!usable.length || v.phase !== 'play' || v.ask || v.choose) return '';
    return `<p class="note">🧰 ${L('Team gadgets ready (anyone can use):', '사용 가능한 팀 도구 (누구나):')}</p><div class="tk-gears">${usable.map(x => gearCard(x.n, 'ready', `data-gear="${x.i}"`)).join('')}</div>`;
  }

  function turnScreen() {
    const solo = v.solo.map(k => `<button class="btn ghost" data-solo="${k}">✂️ ${L('Solo cut all my', '혼자 자르기:')} ${chip(k)}</button>`).join('');
    if (v.reds) return `<div class="tk-banner go">${L('YOUR TURN', '내 차례')}</div><p>${L('Only red wires left. Show them safely!', '빨간 선만 남았어요. 안전하게 공개!')}</p><button class="btn big" data-reds>🚩 ${L('Show my red wires', '빨간 선 공개')}</button>${hand('')}`;
    const me_ = v.players[v.seat];
    const ids = v.players.map((_, i) => i).filter(i => i !== v.seat && left(i).length);
    if (ids.length === 1) sel.target = ids[0];   // only one teammate, so no need to choose
    const mods = [me_.detector ? ['double', '👃', L('Double Sniffer', '더블 탐지기')] : null, ...['triple', 'mega', 'two', 'bubble'].filter(id => readyGear(id) >= 0).map(id => { const c = E.gearById(id); return [id, c.icon, L(c.en, c.ko)]; })].filter(Boolean);
    const two = sel.use.includes('two');
    const keys = sel.mine.map(i => E.keyOf(me_.tiles[i]));
    const haveMine = sel.mine.length === (two ? 2 : 1);
    const ready = haveMine && sel.picks.length && sel.picks.length === wanted();
    const solos = solo ? `<p class="tk-banner">${L('You hold every one left of these. Cut them yourself:', '남은 선을 전부 갖고 있어요. 혼자 자르세요:')}</p>${solo}` : '';
    const head = `<div class="tk-banner go">✂️ ${L('YOUR TURN', '내 차례')}</div>`;
    // Nobody else has a wire left, so there is nobody to ask: only a solo cut can finish.
    if (!ids.length) return `${head}${solos}${hand('')}`;
    const need = sel.use.includes('mega') ? 1 : sel.target !== null && sel.picks.length ? wanted() : limit();
    const steps = [two ? L('Tap 2 different numbers in YOUR wires', '내 선에서 서로 다른 숫자 2개를 누르세요') : L('Tap one of YOUR wires', '내 선 하나를 누르세요'),
      ...(ids.length > 1 ? [L('Choose a teammate', '동료를 고르세요')] : []),
      need > 1 ? L(`Tap ${need} of their wires (same row)`, `동료의 선 ${need}개를 누르세요 (같은 줄)`) : L('Tap the wire of theirs that you think matches', '같다고 생각하는 동료의 선을 누르세요')];
    const at_ = !haveMine ? 0 : sel.target === null ? 1 : steps.length - 1;
    const step = k => `<p class="tk-step" ${k === at_ ? 'id="tk-next"' : ''}>${k + 1}. ${steps[k]}</p>`;
    const alone = keys.find(k => v.solo.includes(k));
    const bar = ready ? `<button class="btn big" data-cut>✂️ ${sel.picks.length > 1 ? L('Is one of these', '이 중 하나가') : L('Is this', '이거')} ${keysText(keys)}?</button>`
      : alone ? `<button class="btn big" data-solo="${alone}">✂️ ${L('Nobody else has it. Solo cut', '나만 갖고 있어요. 혼자 자르기')} ${chip(alone)}</button>`
        : `<p class="tk-banner">👉 ${L('Step', '단계')} ${at_ + 1}/${steps.length}: ${steps[at_]}</p>`;
    return `${head}${solos}${step(0)}${hand('cut')}
      ${mods.length ? `<p class="note">${L('Optional power-ups (tap before pointing):', '선택 능력 (가리키기 전에 누르세요):')}</p><div class="tk-mods">${mods.map(([id, icon, label]) => `<button data-mod="${id}" class="${sel.use.includes(id) ? 'on' : ''}">${icon} ${label}</button>`).join('')}</div>` : ''}
      ${haveMine && ids.length > 1 ? step(1) + mates('data-aim') : ''}
      ${haveMine && sel.target !== null ? step(steps.length - 1) + theirs(sel.target, t => !t.cut) : ''}
      <div class="tk-go">${bar}</div>`;
  }

  function phone() {
    const p = who(v.me);
    if (v.phase === 'lobby') return `${person(p)}<p class="tk-name">${L('You are', '당신은')} ${costume(p)}!</p>${Face.button}<h2>${L('You’re in!', '참가 완료!')}</h2><p class="note">${L('Watch the TV and wait for the mission to start.', 'TV를 보며 미션 시작을 기다리세요.')}</p>${guideButton()}`;
    if (v.seat < 0) return `${mascot()}<h2>${L('Mission in progress', '미션 진행 중')}</h2><p class="note">${L('You’re in from the next mission. Watch the TV!', '다음 미션부터 함께해요. TV를 보세요!')}</p>${guideButton()}`;
    const top = `<div class="tk-me">${look(p)}<div><b class="nm">${esc(p.name)}</b><small>${v.captain === v.seat ? `⭐ ${L('Captain', '대장')}` : costume(p)}</small></div><span class="tk-lives">💣 ${Math.max(0, v.lives - v.strikes)}</span></div>`;
    if (v.phase === 'over') return `${top}${mascot(v.result.won ? 'safe' : 'boom')}<h1>${v.result.won ? L('🏆 Defused!', '🏆 해체 성공!') : L('BOOM!!', '펑!!')}</h1>
      <p class="note">${v.result.won ? L('The whole squad did it.', '해체반 전원의 승리!') : v.result.why === 'red' ? L('That was a red wire.', '빨간 선이었어요.') : L('Too many wrong wires.', '틀린 선이 너무 많았어요.')}</p>${hand('')}
      <button class="btn" data-again>${v.result.won && v.mission < E.MISSIONS.length ? L('Next mission', '다음 미션') : L('Try again', '다시 하기')} ▶</button>`;
    if (v.phase === 'tags') {
      if (v.tagging !== v.seat) return `${top}<div class="tk-banner">🏷️ ${pname(v.tagging)} ${L('is placing a tag', '님이 숫자표를 붙이는 중')}</div>${hand('')}`;
      return `${top}<div class="tk-banner go">🏷️ ${L('Put your number tag on one blue wire', '파란 선 하나에 숫자표를 붙이세요')}</div><p class="note">${L('Everyone will see that number. Which one helps the team most?', '모두가 그 숫자를 보게 돼요. 팀에 가장 도움이 될 선은?')}</p>${hand('tag')}`;
    }
    if (v.ask) {
      const a = v.ask;
      return `${top}<div class="tk-banner go">${pname(a.p)} → ${pname(a.q)}: ${keysText(a.keys)}?</div><h2 class="tk-ticking">${L('tick… tock…', '째깍… 째깍…')}</h2>${a.q === v.seat ? `<p>${L('They are pointing at YOUR wire!', '내 선을 가리키고 있어요!')}</p>` : ''}${hand('')}`;
    }
    if (v.choose) {
      if (v.choose.q !== v.seat) return `${top}<div class="tk-banner">${pname(v.choose.q)} ${L('is choosing a wire', '님이 선을 고르는 중')}</div>${hand('')}`;
      const x = v.players[v.seat];
      return `${top}<div class="tk-banner go">${v.choose.kind === 'swap' ? `📻 ${L('Choose a wire to give to', '건네줄 선을 고르세요:')} ${pname(v.choose.p)}` : v.choose.kind === 'cut' ? L('Both match! Which one gets cut?', '둘 다 맞아요! 어느 선을 자를까요?') : L('Wrong guess! Which wire gets the tag?', '틀렸어요! 어느 선에 숫자표를 붙일까요?')}</div><p class="note">${L('Don’t explain your choice!', '고른 이유는 말하지 마세요!')}</p>
        <div class="tk-hand"><div class="tk-line1">${standsHtml(x, (t, i) => tile(t, v.choose.options.includes(i) ? `data-choose="${i}"` : '', v.choose.options.includes(i) ? 'aimed' : 'dim'))}</div></div>`;
    }
    const news = v.last?.type === 'gear' && v.last.num === 8 ? `<p class="tk-banner">🐶 ${v.last.who.length ? `${chip('b' + v.last.num)} → ${L('', '')}${v.last.who.map(pname).join(', ')}` : L('Nobody has it.', '아무도 없어요.')}</p>` : '';
    if (sel.gear !== null) return `${top}${gearPanel()}`;
    if (v.turn === v.seat) return `${top}${news}${turnScreen()}${gearList()}`;
    const done = !left(v.seat).length;
    return `${top}${news}<div class="tk-banner">${done ? `✔ ${L('Your wires are all cut!', '내 선은 전부 잘랐어요!')} ` : ''}${L('It’s', '지금은')} ${pname(v.turn)}${L('’s turn', '님 차례')}</div>${hand('')}${gearList()}<p class="note">🤫 ${L('No talking about your wires.', '내 선 이야기는 금지!')}</p>${guideButton()}`;
  }
  function show() {
    // A new turn or mission forgets what was half picked.
    const now = `${v.n}|${v.phase}|${v.turn}|${v.strikes}|${v.players ? v.players.map((_, i) => left(i).length).join() : ''}`;
    if (now !== stamp) { stamp = now; clearSel(); }
    if (v.players) {
      sel.picks = sel.picks.filter(i => sel.target !== null && !v.players[sel.target].tiles[i]?.cut);
      if (sel.gear !== null && (!v.gear[sel.gear]?.ready || v.gear[sel.gear].used || v.ask || v.choose)) clearSel();
      sel.use = sel.use.filter(u => u === 'double' ? v.players[v.seat]?.detector : readyGear(u) >= 0);
    }
    draw();
    // Buzz when the phone needs you.
    const need = v.phase === 'tags' && v.tagging === v.seat ? 'tag' : v.choose && v.choose.q === v.seat ? 'choose' : v.phase === 'play' && !v.ask && v.turn === v.seat ? 'turn' : '';
    const mark = need && `${v.n}|${need}|${v.last?.n}`;
    if (mark && mark !== buzzed) { buzzed = mark; navigator.vibrate?.(200); }
  }
  function draw() {
    const html = phone();
    if (html === key) return;
    key = html;
    const at_ = scrollY, across = [...app().querySelectorAll('.tk-line1')].map(x => x.scrollLeft);
    app().innerHTML = `<header><span class="brand">TICK TOCK BOOM</span><span class="nm">${esc(who(v.me).name)}</span></header><main class="join">${html}</main>`;
    scrollTo(0, at_);
    app().querySelectorAll('.tk-line1').forEach((x, i) => x.scrollLeft = across[i] || 0);
    const fix = app().querySelector('[data-face]');
    if (!fix) Face.close();
    else fix.onclick = () => Face.editor(app().querySelector('.sp-person > span'), me.face, face => {
      me.face = face; store.set('tick-player', me);
      conn?.open && conn.send({ type: 'hello', pid: me.pid, name: me.name, face });
    });
  }
  function phoneClick(e) {
    if (!v || e.target.closest('#tk-guide')) return;
    const el = e.target.closest('[data-mine],[data-their],[data-aim],[data-mod],[data-cut],[data-solo],[data-reds],[data-choose],[data-gear],[data-use],[data-cancel],[data-turnto],[data-num],[data-hide],[data-again]');
    if (!el || el.disabled) return;
    const d = el.dataset;
    const gearSend = args => { send({ type: 'gear', slot: sel.gear, args }); clearSel(); };
    if ('hide' in d) hidden = !hidden;
    else if ('again' in d) send({ type: 'again' });
    else if ('mine' in d) {
      const i = +d.mine;
      if (v.phase === 'tags') send({ type: 'tag', i });
      else if (sel.gear !== null) sel.mine = [i];
      else {
        const x = v.players[v.seat].tiles, two = sel.use.includes('two');
        if (sel.mine.includes(i)) sel.mine = sel.mine.filter(k => k !== i);
        else sel.mine = two ? [...sel.mine.filter(k => E.keyOf(x[k]) !== E.keyOf(x[i])), i].slice(-2) : [i];
      }
    } else if ('aim' in d) { sel.target = +d.aim; sel.picks = []; }
    else if ('their' in d) {
      const i = +d.their, tiles = v.players[sel.target].tiles;
      if (sel.gear !== null) sel.picks = [i];
      else if (sel.use.includes('mega')) sel.picks = left(sel.target, tiles[i].s);
      else if (sel.picks.includes(i)) sel.picks = sel.picks.filter(k => k !== i);
      // Several wires must be on the same stand.
      else sel.picks = [...sel.picks.filter(k => tiles[k].s === tiles[i].s), i].slice(-limit());
    } else if ('mod' in d) {
      const id = d.mod;
      if (sel.use.includes(id)) sel.use = sel.use.filter(u => u !== id);
      else sel.use = [...sel.use.filter(u => !['double', 'triple', 'mega'].includes(id) || !['double', 'triple', 'mega'].includes(u)), id];
      sel.picks = []; if (sel.use.some(u => u !== 'bubble')) sel.mine = sel.mine.filter(i => v.players[v.seat].tiles[i].k === 'b');
      if (!sel.use.includes('two')) sel.mine = sel.mine.slice(0, 1);
    } else if ('cut' in d) { send({ type: 'cut', move: { mine: sel.mine, target: sel.target, picks: sel.picks, use: sel.use } }); clearSel(); navigator.vibrate?.(30); }
    else if ('solo' in d) send({ type: 'solo', key: d.solo });
    else if ('reds' in d) send({ type: 'reds' });
    else if ('choose' in d) send({ type: 'choose', i: +d.choose });
    else if ('gear' in d) { clearSel(); sel.gear = +d.gear; scrollTo(0, 0); }
    else if ('cancel' in d) clearSel();
    else if ('turnto' in d) gearSend({ q: +d.turnto });
    else if ('num' in d) gearSend({ num: +d.num });
    else if ('use' in d) gearSend({ i: sel.picks.length ? sel.picks[0] : sel.mine[0], q: sel.target });
    draw();
    if ('mine' in d || 'aim' in d) document.getElementById('tk-next')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  function landing(el) {
    const s = el(); if (s) s.innerHTML = coverArt;
  }
  return { host, join, landing, hasSaved: () => !!store.get(KEY) };
})();
