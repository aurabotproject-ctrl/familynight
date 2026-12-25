/* Texas Hold'em. The TV is the table and the dealer; each phone holds that player's two cards. Play chips only. */
window.Poker = (function () {
  const { app, esc, store, rand, confetti, flash, ambience, burst } = UI;
  const E = PokerEngine;
  const pid_ = c => 'family-poker-v1-' + c, KEY = 'poker-host', MAX = 10;
  const L = (en, ko) => `<span class="ht-en">${en}</span><span class="ht-ko">${ko}</span>`;
  const tr = (en, ko) => document.documentElement.lang === 'ko' ? ko : en;   // for title cards and pop-ups
  const rnd = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
  const safeId = s => String(s || '').replace(/[^a-z0-9]/gi, '').slice(0, 40);

  /* ---------- the cast (images/poker/lobby, 4 across and 2 down) ---------- */
  const CAST = [
    { icon: '🤠', en: 'The Llama Wrangler', ko: '라마 목장주' }, { icon: '🦈', en: 'The Card Shark', ko: '카드 상어' },
    { icon: '👵', en: 'High-Roller Granny', ko: '큰손 할머니' }, { icon: '🎩', en: 'The So-So Magician', ko: '어설픈 마술사' },
    { icon: '🐼', en: 'The Sleepy Panda', ko: '졸린 판다' }, { icon: '🏴‍☠️', en: 'Captain All-In', ko: '올인 선장' },
    { icon: '🪩', en: 'The Disco Bluffer', ko: '디스코 뻥쟁이' }, { icon: '🌵', en: 'Cactus Poker-Face', ko: '선인장 포커페이스' }
  ];

  /* ---------- words ---------- */
  const HANDS = [   // best first; cat matches PokerEngine
    { cat: 9, en: 'Royal Flush', ko: '로열 플러시', ex: 'As Ks Qs Js Ts', e: '10, J, Q, K, A, all one suit. The unicorn.', k: '같은 무늬의 10, J, Q, K, A. 전설의 패!' },
    { cat: 8, en: 'Straight Flush', ko: '스트레이트 플러시', ex: '9h 8h 7h 6h 5h', e: 'Five in a row, all one suit.', k: '같은 무늬로 연속된 숫자 5장.' },
    { cat: 7, en: 'Four of a Kind', ko: '포카드', ex: 'Qs Qh Qd Qc 3d', e: 'Four cards of the same rank.', k: '같은 숫자 4장.' },
    { cat: 6, en: 'Full House', ko: '풀 하우스', ex: 'Ks Kh Kd 7c 7s', e: 'Three of a kind plus a pair.', k: '같은 숫자 3장 + 한 쌍.' },
    { cat: 5, en: 'Flush', ko: '플러시', ex: 'Ad Jd 8d 6d 2d', e: 'Five cards of one suit, any order.', k: '같은 무늬 5장 (순서 상관없음).' },
    { cat: 4, en: 'Straight', ko: '스트레이트', ex: 'Ts 9d 8c 7h 6s', e: 'Five in a row, any suits. A can be low: A-2-3-4-5.', k: '연속된 숫자 5장 (무늬 상관없음). A는 A-2-3-4-5에서 1로도 써요.' },
    { cat: 3, en: 'Three of a Kind', ko: '트리플', ex: '8s 8h 8d Kc 4s', e: 'Three cards of the same rank.', k: '같은 숫자 3장.' },
    { cat: 2, en: 'Two Pair', ko: '투 페어', ex: 'Js Jd 5c 5h 9s', e: 'Two different pairs.', k: '한 쌍이 두 개.' },
    { cat: 1, en: 'One Pair', ko: '원 페어', ex: 'As Ad 9c 6h 3s', e: 'Two cards of the same rank.', k: '같은 숫자 2장.' },
    { cat: 0, en: 'High Card', ko: '하이 카드', ex: 'As Jd 8c 5h 2s', e: 'Nothing matches. The highest card counts.', k: '아무것도 안 맞아요. 가장 높은 카드로 겨뤄요.' }
  ];
  const handName = cat => { const h = HANDS.find(x => x.cat === cat); return L(h.en, h.ko); };
  const ACTIONS = { sb: ['Small blind', '스몰 블라인드'], bb: ['Big blind', '빅 블라인드'], fold: ['Fold', '폴드'], check: ['Check', '체크'], call: ['Call', '콜'], bet: ['Bet', '벳'], raise: ['Raise', '레이즈'], allin: ['ALL IN!', '올인!'] };
  const STREETS = [['Pre-flop', '프리플랍'], ['The flop', '플랍'], ['The turn', '턴'], ['The river', '리버']];

  /* ---------- cards and chips, drawn in code so they stay sharp on every screen ---------- */
  const SUIT = { s: '♠', h: '♥', d: '♦', c: '♣' };
  let art = {};
  const card = (c, cls = '') => {
    if (!c) return `<span class="pk-c back ${cls}" ${art.cardback ? `style="background-image:url(${art.cardback})"` : ''}></span>`;
    const r = c[0] === 'T' ? '10' : c[0], s = SUIT[c[1]];
    return `<span class="pk-c ${'hd'.includes(c[1]) ? 'r' : ''} ${cls}"><i>${r}<u>${s}</u></i><em>${s}</em></span>`;
  };
  const DENOMS = [500, 100, 25, 10, 5, 1];
  function chips(amount) {
    let left = amount;
    const stacks = [];
    for (const d of DENOMS) { const n = Math.floor(left / d); left -= n * d; if (n) stacks.push(`<span class="pk-stack">${`<i class="d${d}"></i>`.repeat(Math.min(n, 5))}</span>`); }
    return `<span class="pk-chips" aria-hidden="true">${stacks.slice(0, 4).join('')}</span>`;
  }
  const money = n => Number(n).toLocaleString('en-US');

  /* ---------- art ---------- */
  let loading = false;
  function loadArt(redraw) {
    Sprites.onLoad(redraw);
    if (loading) return;
    loading = true;
    Sprites.add('poker', 'images/poker/lobby');
    ['room', 'cardback', 'emblem', 'dealer', 'moments', 'endings'].forEach(k => Sprites.first('images/poker/' + k).then(f => { if (f) { art[k] = f.url; redraw(); } }));
  }
  const look = p => Sprites.figure('poker', p.body % 8, p.face, CAST[p.body % 8].icon, p.body * 47);
  const scene = (sheet, half, icon) => art[sheet] ? `<i class="pk-scene" style="background-image:url(${art[sheet]});background-position:0 ${half * 100}%"></i>` : `<i class="pk-scene stand">${icon}</i>`;
  const person = (p, attrs = '', tag = '') => `<button class="sp-person" ${attrs || 'disabled'}>${look(p)}<b class="nm">${esc(p.name)}</b>${tag}</button>`;

  /* ---------- sound ---------- */
  let audio, muted = false;
  function tone(freq, secs, type = 'triangle', vol = .15, delay = 0) {
    if (muted || !audio) return;
    const t = audio.currentTime + delay, o = audio.createOscillator(), v = audio.createGain();
    o.type = type; o.frequency.value = freq; v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + secs);
    o.connect(v).connect(audio.destination); o.start(t); o.stop(t + secs);
  }
  const clink = () => [2400, 3100, 2700].forEach((f, i) => tone(f, .07, 'triangle', .12, i * .05));
  const flick = () => tone(520, .05, 'square', .08);
  const fanfare = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .4, 'triangle', .22, i * .13));
  const wake = () => { try { audio = audio || new AudioContext(); audio.resume(); } catch { } };

  /* ---------- the guide: hand rankings and rules, on any screen at any time ---------- */
  function help(tab = 'hands', mine = null) {
    document.getElementById('pk-help')?.remove();
    const box = document.createElement('div');
    box.id = 'pk-help'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    const li = (en, ko) => `<li>${L(en, ko)}</li>`;
    const hands = `<p class="note">${L('Best at the top. Make your best 5 cards from your 2 plus the 5 on the table.', '위에 있을수록 강해요. 내 카드 2장 + 테이블 카드 5장 중 가장 좋은 5장을 만들어요.')}</p>
      <ol class="pk-ranks">${HANDS.map(h => `<li class="${mine === h.cat ? 'mine' : ''}"><h3>${L(h.en, h.ko)}${mine === h.cat ? ` <small>${L('← you have this', '← 지금 내 패')}</small>` : ''}</h3><div class="pk-ex">${h.ex.split(' ').map(c => card(c)).join('')}</div><p>${L(h.e, h.k)}</p></li>`).join('')}</ol>
      <p class="note">${L('Same hand? The higher cards win. Still the same? Split the pot. Suits never break a tie.', '같은 족보면 숫자가 높은 쪽이 이겨요. 완전히 같으면 팟을 나눠요. 무늬로는 순위를 정하지 않아요.')}</p>`;
    const rules = `<h3>${L('The goal', '목표')}</h3><p>${L('Win chips. Either have the best hand at the end, or make everyone else give up.', '칩을 따는 것! 마지막에 가장 좋은 패를 갖거나, 다른 사람을 모두 포기시키면 이겨요.')}</p>
      <h3>${L('One hand, step by step', '한 판의 순서')}</h3><ol>
      ${li('Blinds: two players put in chips before the cards, so there is always something to win.', '블라인드: 카드를 받기 전에 두 사람이 먼저 칩을 내요. 항상 걸린 칩이 있게 하려고요.')}
      ${li('Everyone gets 2 secret cards. First betting round.', '모두 비밀 카드 2장을 받고 첫 번째 베팅.')}
      ${li('The flop: 3 shared cards on the table. Bet.', '플랍: 공용 카드 3장 공개 후 베팅.')}
      ${li('The turn: a 4th card. Bet.', '턴: 4번째 카드 공개 후 베팅.')}
      ${li('The river: the 5th card. Last bet.', '리버: 5번째 카드 공개 후 마지막 베팅.')}
      ${li('Showdown: the best 5-card hand takes the pot.', '쇼다운: 가장 좋은 5장 패가 팟을 가져가요.')}</ol>
      <h3>${L('On your turn', '내 차례에 할 수 있는 것')}</h3><dl>
      ${[['Fold', '폴드', 'Give up this hand. You lose only what you already put in.', '이번 판 포기. 이미 낸 칩만 잃어요.'], ['Check', '체크', 'Pass without paying. Only if nobody has bet.', '돈 내지 않고 넘기기. 아무도 안 걸었을 때만.'], ['Call', '콜', 'Match the current bet.', '지금 걸린 금액만큼 따라가기.'], ['Bet / Raise', '벳 / 레이즈', 'Put in more. Others must match it or fold. A raise must be at least as big as the last one.', '더 걸기. 다른 사람은 따라오거나 포기해야 해요. 레이즈는 직전 레이즈만큼 이상이어야 해요.'], ['All in', '올인', 'Bet all your chips. You can only win what you matched; extra goes in a side pot.', '가진 칩 전부 걸기. 내가 낸 만큼까지만 가져갈 수 있고, 나머지는 사이드 팟이 돼요.']].map(([e, k, d, dk]) => `<dt>${L(e, k)}</dt><dd>${L(d, dk)}</dd>`).join('')}</dl>
      <h3>${L('Words you will hear', '자주 듣는 말')}</h3><dl>
      ${[['Dealer button (D)', '딜러 버튼 (D)', 'Moves one seat each hand. Acting last is an advantage.', '판마다 한 칸씩 옮겨요. 나중에 행동할수록 유리해요.'], ['SB / BB', 'SB / BB', 'Small blind and big blind, left of the dealer. With 2 players the dealer is the small blind.', '딜러 왼쪽의 스몰 블라인드와 빅 블라인드. 2명일 때는 딜러가 스몰 블라인드.'], ['Pot', '팟', 'All the chips bet this hand.', '이번 판에 걸린 모든 칩.'], ['Muck / Show', '덮기 / 보여주기', 'If everyone folds, you may keep your cards secret or show off your bluff.', '모두 포기하면 내 카드를 숨기거나, 뻥이었다고 자랑할 수 있어요.']].map(([e, k, d, dk]) => `<dt>${L(e, k)}</dt><dd>${L(d, dk)}</dd>`).join('')}</dl>
      <p class="note">${L('Play chips only. Bragging rights are the real prize.', '게임용 칩만 써요. 진짜 상품은 자랑할 권리!')}</p>`;
    box.innerHTML = `<div class="pk-help-top"><button data-t="hands" class="${tab === 'hands' ? 'on' : ''}">🏆 ${L('Hands', '족보')}</button><button data-t="rules" class="${tab === 'rules' ? 'on' : ''}">📜 ${L('Rules', '규칙')}</button><button data-t="close" aria-label="Close">✕</button></div><div class="pk-help-body">${tab === 'hands' ? hands : rules}</div>`;
    box.onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; b.dataset.t === 'close' ? box.remove() : help(b.dataset.t, mine); };
    document.body.appendChild(box);
  }
  const guideButtons = () => `<div class="pk-guide"><button class="btn ghost" data-help="hands">🏆 ${L('Hands', '족보')}</button><button class="btn ghost" data-help="rules">📜 ${L('Rules', '규칙')}</button></div>`;

  /* =================================================== TV =================================================== */
  let g, peer, status = 'Connecting…', last = '', stepTimer = null, boardSeen = 0, handSeen = 0;
  const conns = new Map();
  const by = id => g.players.find(p => p.id === id);
  const byPid = pid => g.players.find(p => p.pid === pid);
  const here = p => conns.has(p.pid);
  const playing = () => g.phase === 'bet' || g.phase === 'runout';
  const fresh = () => ({ code: rand(5, 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'), players: [], phase: 'lobby', nextSeat: 1, button: 0, hand: 0, seq: 0, board: [], events: [], opts: { chips: 1000, small: 5, raiseEvery: 10, timer: 0, rebuy: true } });

  function host(resume) {
    g = (resume && store.get(KEY)) || fresh();
    boardSeen = (g.board || []).length; handSeen = g.hand;
    document.addEventListener('click', hostClick);
    document.addEventListener('pointerdown', wake);
    wake(); loadArt(() => { last = ''; render(); });
    setInterval(clock, 250);
    if (g.phase === 'bet' && g.opts.timer) g.until = Date.now() + g.opts.timer * 1000;   // a reload gives a full turn again
    schedule();                                                                          // and carries on an all-in run-out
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

  function receive(c, m) {
    if (!m || typeof m !== 'object') return;
    if (m.type === 'hello') {
      const pid = safeId(m.pid), name = String(m.name || '').trim().slice(0, 14);
      if (!pid || !name) return;
      let p = byPid(pid);
      if (!p) {
        const same = g.players.find(x => x.name.toLowerCase() === name.toLowerCase());
        if (same && here(same)) return c.send({ type: 'refused', why: 'That name is taken.' });
        if (same) (p = same).pid = pid;                       // same person on a new phone: keep seat, chips and cards
        else if (g.players.length >= MAX) return c.send({ type: 'refused', why: 'The room is full.' });
        else {
          const used = k => g.players.filter(x => x.body === k).length;
          const body = [...Array(8).keys()].sort((a, b) => used(a) - used(b) || a - b)[0];
          g.players.push(p = { id: pid, pid, name, body, seat: g.nextSeat++, stack: g.opts.chips, buyins: 1, in: false, cards: [], bet: 0, total: 0 });
        }
      }
      p.face = String(m.face || '').slice(0, 80000);
      c.pid = pid; conns.set(pid, c); return update();
    }
    const p = byPid(c.pid);
    if (!p || conns.get(p.pid) !== c) return;
    if (m.type === 'act' && m.seq === g.seq) move(p.id, String(m.a), Math.floor(+m.amount));
    if (m.type === 'show' && g.phase === 'show' && p.in && !p.show) { p.show = true; update(); }
    if (m.type === 'rebuy' && g.opts.rebuy && !p.stack && !(p.in && playing())) { p.stack = g.opts.chips; p.buyins++; clink(); update(); }
    if (m.type === 'deal' && g.phase === 'show' && m.seq === g.seq && Date.now() - (g.ended || 0) > 2500) deal();
  }

  const ready = () => g.players.filter(p => here(p) && p.stack > 0);
  function deal() {
    const was = g.phase === 'lobby' ? 0 : g.small;
    if (!E.startHand(g, ready().map(p => p.id), rnd)) return update();
    if (was && g.small > was) flash(tr('Blinds go up!', '블라인드 인상!'), `${g.small} / ${g.big}`, 'blood');
    else if (g.hand === 1) flash(tr('Shuffle up!', '카드 섞었어요!'), tr('Check your phone', '휴대폰을 확인하세요'), 'night');
    after();
  }
  function move(id, a, amount) {
    if (!E.act(g, id, a, amount)) return;
    const p = by(id);
    if (p.last?.type === 'allin') { flash(tr('ALL IN!', '올인!'), p.name, 'blood'); document.querySelector('.flash p')?.insertAdjacentHTML('afterend', art.moments ? scene('moments', 1, '') : ''); burst(['🔥', '🪙'], 24); }
    a === 'fold' ? flick() : a === 'check' ? tone(200, .08, 'square', .2) : clink();
    after();
  }
  /* Everything that follows any change in the hand. */
  function after() {
    g.until = g.phase === 'bet' && g.opts.timer ? Date.now() + g.opts.timer * 1000 : 0;
    if (g.phase === 'show' && !g.counted) {
      g.ended = Date.now(); g.counted = true;
      fanfare(); confetti(); burst(['🪙', '🏆', '✨'], 34);
    }
    if (g.phase !== 'show') g.counted = false;
    schedule();
    update();
  }
  /* All-in: turn over the remaining cards slowly, for suspense. */
  function schedule() {
    clearTimeout(stepTimer);
    if (g.phase === 'runout') stepTimer = setTimeout(() => { E.runout(g); flick(); after(); }, 2200);
  }
  function auto(id) { const p = by(id); if (p) move(id, E.legal(g, p).canCheck ? 'check' : 'fold'); }
  function clock() {
    if (!g || g.phase !== 'bet' || !g.until) return;
    const s = Math.ceil((g.until - Date.now()) / 1000), el = document.getElementById('pk-clock');
    if (el) { const t = Math.max(0, s) + 's'; if (el.textContent !== t) { el.textContent = t; if (s <= 5 && s > 0) tone(900, .07, 'square', .2); } }
    if (s <= 0) auto(g.turn);
  }

  /* Each phone gets the public table plus only its own cards. */
  function view(p) {
    const me = { id: p.id, name: p.name, face: p.face, body: p.body, stack: p.stack };
    const base = { phase: g.phase, seq: g.seq, hand: g.hand, me, rebuy: g.opts.rebuy, start: g.opts.chips };
    if (g.phase === 'lobby') return base;
    if (g.phase === 'standings') return { ...base, standings: standings().map(x => ({ id: x.id, name: x.name, stack: x.stack, net: x.net })) };
    const turn = by(g.turn), pot = E.dealt(g).reduce((s, x) => s + x.total, 0);
    return {
      ...base, board: g.board, street: g.street, pot, small: g.small, big: g.big, turn: g.turn, turnName: turn?.name, dealer: g.dealer, sb: g.sb, bb: g.bb,
      in: p.in, folded: p.folded, bet: p.bet, cards: p.in ? p.cards : [], show: p.show, won: p.won, last: p.last,
      legal: g.turn === p.id ? E.legal(g, p) : null, left: g.until ? Math.max(0, g.until - Date.now()) : 0,
      cat: p.in && p.cards.length ? E.best([...p.cards, ...g.board]).cat : null,
      winners: g.phase === 'show' ? E.dealt(g).filter(x => x.won).map(x => ({ name: x.name, won: x.won, cat: g.result.hands[x.id]?.cat })) : []
    };
  }
  function update() {
    store.set(KEY, g);
    for (const p of g.players) { const c = conns.get(p.pid); if (c && c.open) c.send({ type: 'view', view: view(p) }); }
    render();
  }
  const standings = () => g.players.map(p => ({ ...p, net: p.stack - g.opts.chips * p.buyins })).sort((a, b) => b.net - a.net || b.stack - a.stack);

  /* Seat positions on the oval, in % of the table. Seat 0 is at the bottom; play goes clockwise. */
  /* Seats are spaced evenly along the edge, not by angle, so ten people don't bunch up at the sides of the oval. */
  function angle(i, n) {
    const STEPS = 720, lengths = [0];
    const point = k => { const a = Math.PI / 2 + k * 2 * Math.PI / STEPS; return [42 * Math.cos(a), 37 * .57 * Math.sin(a)]; };
    for (let k = 1; k <= STEPS; k++) { const [a, b] = point(k - 1), [c, d] = point(k); lengths.push(lengths[k - 1] + Math.hypot(c - a, d - b)); }
    const want = i / n * lengths[STEPS];
    return Math.PI / 2 + lengths.findIndex(l => l >= want - 1e-9) * 2 * Math.PI / STEPS;
  }
  const spot = (i, n, rx, ry) => { const a = angle(i, n); return [50 + rx * Math.cos(a), 50 + ry * Math.sin(a)]; };
  const at = ([x, y]) => `left:${x.toFixed(2)}%;top:${y.toFixed(2)}%`;

  function table() {
    const list = [...g.players].sort((a, b) => a.seat - b.seat), n = list.length;
    const res = g.phase === 'show' ? g.result : null;
    const winners = res ? new Set(res.pots.flatMap(p => p.winners)) : new Set();
    const glow = res && !res.fold ? new Set(res.pots[0].winners.flatMap(id => res.hands[id].cards)) : null;
    const newBoard = g.board.length > boardSeen ? boardSeen : 99, newHand = g.hand !== handSeen;
    const pot = E.dealt(g).reduce((s, p) => s + p.total, 0), middle = pot - E.dealt(g).reduce((s, p) => s + p.bet, 0);
    const seats = list.map((p, i) => {
      const inHand = p.in, turn = g.turn === p.id, won = winners.has(p.id);
      const cards = inHand && !p.folded ? `<div class="pk-hole ${p.show ? 'up' : ''} ${newHand ? 'dealt' : ''}">${p.cards.map(c => card(p.show ? c : null, glow && p.show ? (glow.has(c) ? 'glow' : 'dim') : '')).join('')}</div>` : '';
      const badge = [p.id === g.dealer ? '<b class="pk-btn d">D</b>' : '', p.id === g.sb ? '<b class="pk-btn">SB</b>' : '', p.id === g.bb ? '<b class="pk-btn">BB</b>' : ''].join('');
      let say = '';
      if (won) say = `+${money(p.won)}`;
      else if (res && res.hands[p.id]) say = '';
      else if (turn) say = `${L('Thinking…', '생각 중…')}${g.until ? ` <span id="pk-clock">${Math.max(0, Math.ceil((g.until - Date.now()) / 1000))}s</span>` : ''}`;
      else if (p.last && inHand) say = L(...ACTIONS[p.last.type]);
      else if (!here(p)) say = L('Offline', '연결 끊김');
      else if (!p.stack && !inHand) say = L('Out of chips', '칩 없음');
      else if (!inHand) say = L('Next hand', '다음 판부터');
      const hand = res && res.hands[p.id] ? `<span class="pk-handname">${handName(res.hands[p.id].cat)}</span>` : '';
      return `<div class="pk-seat ${turn ? 'turn' : ''} ${inHand && p.folded ? 'folded' : ''} ${won ? 'won' : ''} ${inHand ? '' : 'out'}" style="${at(spot(i, n, 42, 37))}">
        ${say ? `<span class="pk-say ${p.last?.type || ''}">${say}</span>` : ''}
        <div class="pk-fig">${look(p)}${cards}</div>
        <div class="pk-plate"><b class="nm">${esc(p.name)}</b><span>🪙 ${money(p.stack)}</span>${hand}<span class="pk-badges">${badge}</span></div></div>
        ${p.bet ? `<div class="pk-bet" style="${at(spot(i, n, 26, 20))}">${chips(p.bet)}<b>${money(p.bet)}</b></div>` : ''}`;
    }).join('');
    const board = [0, 1, 2, 3, 4].map(i => g.board[i] ? card(g.board[i], (i >= newBoard ? 'flip' : '') + (glow ? (glow.has(g.board[i]) ? ' glow' : ' dim') : '')) : '<span class="pk-c slot"></span>').join('');
    let center = `<div class="pk-pot">${L('Pot', '팟')} <b>${money(pot)}</b></div>`;
    if (res) {
      const names = ids => ids.map(id => `<b class="nm">${esc(by(id).name)}</b>`).join(' &amp; ');
      center = `<div class="pk-result">${res.pots.map((p, i) => `<p>${res.pots.length > 1 ? `<small>${i ? L('Side pot', '사이드 팟') : L('Main pot', '메인 팟')}</small> ` : ''}${names(p.winners)} ${p.winners.length > 1 ? L('split', '나눠 가져요') : L('wins', '승리')} <b>${money(p.amount)}</b>${res.fold ? ` · ${L('everyone folded', '모두 폴드')}` : ` · ${handName(res.hands[p.winners[0]].cat)}`}</p>`).join('')}</div>`;
    }
    return `<div class="pk-wrap"><div class="pk-table" data-n="${n}">
      <div class="pk-felt">${art.emblem ? `<img class="pk-emblem" src="${art.emblem}" alt="">` : ''}</div>
      <div class="pk-street">${L('Hand', '핸드')} ${g.hand} · ${L(...STREETS[g.street])} · ${g.small}/${g.big}</div>
      <div class="pk-board">${board}</div>
      ${middle && !res ? `<div class="pk-middle">${chips(middle)}</div>` : ''}
      ${center}${seats}</div></div>`;
  }

  const seg = (key, list, val) => `<div class="seg">${list.map(([v, label]) => `<button data-pk="opt" data-k="${key}" data-v="${v}" class="${String(val) === String(v) ? 'on' : ''}">${label}</button>`).join('')}</div>`;
  function screen() {
    const o = g.opts;
    if (g.phase === 'lobby') {
      const url = `${location.origin}${location.pathname}?game=poker&join=${g.code}`, q = qrcode(0, 'M'), n = ready().length;
      q.addData(url); q.make();
      return `<div class="lobby"><section class="panel center">${scene('moments', 0, '🃏')}<h2>Scan to join</h2><div class="qr">${q.createSvgTag({ cellSize: 6, margin: 12, scalable: true })}</div><div class="code">${g.code}</div><a class="url" href="${url}" target="_blank">${url}</a></section>
        <section class="panel">${art.dealer ? `<img class="pk-dealer" src="${art.dealer}" alt="">` : ''}<h2>${L('Players', '참가자')} (${g.players.length})</h2><div class="sp-people">${g.players.map(p => person(p, `data-pk="kick" data-v="${esc(p.id)}" title="Tap to remove"`, `<small>${L(CAST[p.body].en, CAST[p.body].ko)}</small>`)).join('')}</div>
        <h3>${L('Starting chips', '시작 칩')}</h3>${seg('chips', [[500, '500'], [1000, '1,000'], [2000, '2,000']], o.chips)}
        <h3>${L('Blinds', '블라인드')}</h3>${seg('small', [[5, '5 / 10'], [10, '10 / 20'], [25, '25 / 50']], o.small)}
        <h3>${L('Blinds double every', '블라인드 2배 주기')}</h3>${seg('raiseEvery', [[0, L('Never', '안 함')], [5, L('5 hands', '5판')], [10, L('10 hands', '10판')]], o.raiseEvery)}
        <h3>${L('Turn timer', '차례 제한 시간')}</h3>${seg('timer', [[0, L('Off', '끄기')], [30, L('30 sec', '30초')], [60, L('60 sec', '60초')]], o.timer)}
        <h3>${L('Buy back in when out of chips', '칩이 다 떨어지면 다시 받기')}</h3>${seg('rebuy', [[true, L('On', '켜기')], [false, L('Off', '끄기')]], o.rebuy)}
        <button class="btn big" data-pk="deal" ${n < 2 ? 'disabled' : ''}>${n < 2 ? L(`Need ${2 - n} more`, `${2 - n}명 더 필요해요`) : L('Deal the cards', '카드 돌리기')}</button>
        ${guideButtons()}</section></div>`;
    }
    if (g.phase === 'standings') {
      const list = standings(), top = list[0];
      return `<h1 class="headline">🏆 <span class="nm">${esc(top.name)}</span></h1>${scene('endings', 0, '🏆')}<h2>${L('Champion of poker night!', '오늘 밤 포커 챔피언!')}</h2>
        <ol class="pk-standings">${list.map((p, i) => `<li>${person(p)}<span>${['🥇', '🥈', '🥉'][i] || i + 1}</span><span>🪙 ${money(p.stack)}</span><small>${p.net >= 0 ? '+' : ''}${money(p.net)}${p.buyins > 1 ? ` · ${L('bought back', '다시 받음')} ×${p.buyins - 1}` : ''}</small></li>`).join('')}</ol>
        <button class="btn big" data-pk="new">${L('Play again', '다시 하기')}</button>`;
    }
    let bar = '';
    const turn = by(g.turn);
    if (g.phase === 'bet' && turn) bar = `<details class="fallback" data-key="fb"><summary>${L('Phone not working?', '휴대폰이 안 되나요?')}</summary><button class="btn ghost" data-pk="auto">${E.legal(g, turn).canCheck ? L('Check', '체크') : L('Fold', '폴드')} <span class="nm">${esc(turn.name)}</span></button></details>`;
    if (g.phase === 'runout') bar = `<p class="status">${L('All in! Here come the cards…', '올인! 카드가 나옵니다…')}</p>`;
    if (g.phase === 'show') {
      const n = ready().length, broke = g.players.filter(p => !p.stack);
      bar = `${broke.length && o.rebuy ? `<p class="note">${L('Out of chips? Tap “Get more chips” on your phone.', '칩이 없나요? 휴대폰에서 “칩 더 받기”를 누르세요.')}</p>` : ''}
        <div class="pk-actions"><button class="btn big" data-pk="deal" ${n < 2 ? 'disabled' : ''}>${L('Next hand', '다음 판')}</button><button class="btn ghost" data-pk="finish">🏁 ${L('Finish and crown a winner', '끝내고 우승자 뽑기')}</button></div>`;
    }
    return table() + bar;
  }

  function render() {
    if (!g) return;
    document.body.classList.add('host', 'poker');
    if (art.room) document.body.style.setProperty('--pk-room', `url(${new URL(art.room, location.href)})`);
    ambience('dusk');
    const html = `<header><span class="brand">TEXAS HOLD’EM</span><span>Room ${g.code}</span><span><button class="link" data-help="hands">🏆 ${L('Hands', '족보')}</button><button class="link" data-help="rules">📜 ${L('Rules', '규칙')}</button><button class="link" data-pk="mute">${muted ? '🔇' : '🔊'}</button><button class="link" data-pk="full">⛶ Full screen</button><button class="link" data-pk="quit">${g.phase === 'lobby' ? 'All games' : 'End game'}</button></span></header>${status ? `<div class="warn">${esc(status)}</div>` : ''}<main>${screen()}</main>`;
    const key = html.replace(/id="pk-clock">[^<]*/, '');
    if (key === last) return;
    last = key;
    const open = [...document.querySelectorAll('details[open]')].map(d => d.dataset.key);
    app().innerHTML = html;
    open.forEach(k => { const d = document.querySelector(`details[data-key="${k}"]`); if (d) d.open = true; });
    flyChips();
    boardSeen = (g.board || []).length; handSeen = g.hand;
  }
  /* Chips slide from the player's seat to their bet spot. */
  function flyChips() {
    const table = document.querySelector('.pk-table');
    const events = g.events || [];
    g.events = [];
    if (!table) return;
    const list = [...g.players].sort((a, b) => a.seat - b.seat);
    events.forEach(ev => {
      const i = list.findIndex(p => p.id === ev.id);
      if (i < 0) return;
      const [x, y] = spot(i, list.length, 42, 37), [bx, by_] = spot(i, list.length, 26, 20);
      const el = document.createElement('div');
      el.className = 'pk-fly'; el.innerHTML = chips(ev.amount);
      el.style.cssText = `--x0:${x}%;--y0:${y}%;--x1:${bx}%;--y1:${by_}%`;
      table.appendChild(el);
      setTimeout(() => el.remove(), 700);
    });
  }

  function hostClick(e) {
    const h = e.target.closest('[data-help]');
    if (h) return help(h.dataset.help);
    const el = e.target.closest('[data-pk]');
    if (!el || el.disabled) return;
    const { pk, v, k } = el.dataset;
    switch (pk) {
      case 'full': document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); return;
      case 'mute': muted = !muted; return render();
      case 'opt': g.opts[k] = v === 'true' ? true : v === 'false' ? false : +v; if (k === 'chips') g.players.forEach(p => p.stack = g.opts.chips); break;
      case 'kick': if (!confirm(tr(`Remove ${by(v).name}?`, `${by(v).name}님을 내보낼까요?`))) return; { const c = conns.get(by(v).pid); c?.send({ type: 'refused', why: 'The host removed you.' }); conns.delete(by(v).pid); } g.players = g.players.filter(p => p.id !== v); break;
      case 'deal': return deal();
      case 'auto': return auto(g.turn);
      case 'finish': g.phase = 'standings'; flash(tr('That’s a wrap!', '게임 끝!'), '', 'save'); fanfare(); confetti(); break;
      case 'new': toLobby(); break;
      case 'quit': if (g.phase === 'lobby') { location.href = location.pathname; return; } if (!confirm(tr('End this game and return to the lobby? Chips are reset.', '게임을 끝내고 대기실로 갈까요? 칩이 초기화돼요.'))) return; toLobby(); break;
    }
    update();
  }
  function toLobby() {
    clearTimeout(stepTimer);
    Object.assign(g, { phase: 'lobby', hand: 0, button: 0, board: [], events: [], turn: null, until: 0, result: null });
    g.players.forEach(p => Object.assign(p, { stack: g.opts.chips, buyins: 1, in: false, cards: [], bet: 0, total: 0, last: null, show: false }));
  }

  /* ================================================== Phone ================================================== */
  let code, me, link, conn, v, retry, refused = false, key = '', seen = '', peeking = false, pinned = false, raiseTo = 0, sentSeq = -1, until = 0, wasTurn = false;

  function join(room) {
    code = room.toUpperCase().replace(/[^A-Z0-9]/g, '');
    me = store.get('poker-player') || { pid: rand(20, 'abcdefghijklmnopqrstuvwxyz0123456789'), name: '', face: '' };
    // A face taken for another game in the collection can be reused.
    if (!me.face) { const other = store.get('boom-player') || store.get('spy-player') || store.get('fake-player'); if (other) Object.assign(me, { name: other.name, face: other.face }); }
    document.body.classList.add('phone', 'poker');
    loadArt(() => { key = ''; if (v) show(); });
    form();
    const hide = () => { peeking = false; document.querySelector('.pk-mine')?.classList.toggle('open', pinned); };
    window.addEventListener('pointerup', hide); window.addEventListener('pointercancel', hide);
    window.addEventListener('blur', () => { pinned = false; hide(); key = ''; if (v) show(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { pinned = false; hide(); } else if (v && !(conn && conn.open)) connect(); });
    document.addEventListener('click', e => { const h = e.target.closest('[data-help]'); if (h) help(h.dataset.help, document.querySelector('.pk-mine.open') && v?.board.length >= 3 ? v.cat : null); });
    setInterval(() => { const t = document.getElementById('pk-clock'); if (t && until) t.textContent = Math.max(0, Math.ceil((until - Date.now()) / 1000)) + 's'; }, 250);
  }
  function form(problem = '') {
    key = '';
    document.body.classList.remove('ingame');
    app().innerHTML = `<main class="join"><h2>Poker · room ${esc(code)}</h2>${problem ? `<div class="warn">${esc(problem)}</div>` : ''}
      <p class="note">Put your face in the circle. Drag to move, pinch to resize.</p><canvas id="cam" width="240" height="240"></canvas>
      <input id="zoom" type="range" min="1" max="4" step="0.05" value="1" aria-label="Zoom">
      <label class="btn ghost">📸 Take photo<input id="file" type="file" accept="image/*" capture="user" hidden></label>
      <form id="f"><input id="name" maxlength="14" placeholder="Your name" required value="${esc(me.name)}"><button class="btn big">Join game</button></form>${guideButtons()}</main>`;
    const $ = id => document.getElementById(id), pic = Face.picker($('cam'), $('zoom'), $('file'), me.face);
    $('f').onsubmit = e => {
      e.preventDefault();
      if (!pic.ready()) return alert('Take a photo first!');
      me.name = $('name').value.trim(); me.face = pic.save(); store.set('poker-player', me);
      refused = false; UI.stayAwake(); app().innerHTML = '<main><p class="note">Connecting… keep the TV screen open.</p></main>'; connect();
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
      conn.on('open', () => { clearTimeout(retry); key = ''; sentSeq = -1; conn.send({ type: 'hello', pid: me.pid, name: me.name, face: me.face }); });
      conn.on('data', m => {
        if (m.type === 'refused') { refused = true; v = null; p.destroy(); return form(m.why); }
        v = m.view; until = v.left ? Date.now() + v.left : 0; show();
      });
      conn.on('close', again);
    });
    p.on('error', again);
  }
  const send = m => conn && conn.open && conn.send(m);

  function actions() {
    const l = v.legal;
    if (!l || v.seq === sentSeq) return '';
    const step = v.small, pot = v.pot;
    const clamp = x => Math.max(l.minTo, Math.min(l.maxTo, x));
    raiseTo = clamp(raiseTo || l.minTo);
    const current = v.bet + l.toCall;
    const quick = [['Min', '최소', l.minTo], ['½ Pot', '팟의 ½', clamp(current + Math.round((pot + l.toCall) / 2))], ['Pot', '팟', clamp(current + pot + l.toCall)], ['Max', '최대', l.maxTo]];
    const verb = l.open ? L('Bet', '벳') : L('Raise to', '레이즈');
    return `<div class="pk-turn"><h2>${L('Your turn!', '내 차례!')}${until ? ` <span id="pk-clock">${Math.ceil((until - Date.now()) / 1000)}s</span>` : ''}</h2>
      <div class="pk-actions"><button class="btn pk-fold" data-a="fold">${L('Fold', '폴드')}</button>${l.canCheck ? `<button class="btn pk-call" data-a="check">${L('Check', '체크')}</button>` : `<button class="btn pk-call" data-a="call">${L('Call', '콜')} ${money(l.toCall)}</button>`}</div>
      ${l.canRaise ? `<div class="pk-raise">${l.minTo < l.maxTo ? `<div class="pk-quick">${quick.map(([e, k, x]) => `<button data-q="${x}">${L(e, k)}</button>`).join('')}</div>
        <div class="pk-slide"><button data-q="${clamp(raiseTo - step)}">−</button><input id="pk-range" type="range" min="${l.minTo}" max="${l.maxTo}" step="1" value="${raiseTo}" aria-label="Amount"><button data-q="${clamp(raiseTo + step)}">+</button></div>` : ''}
        <div id="pk-pile">${chips(raiseTo - v.bet)}</div><button class="btn big" data-a="raise">${raiseTo === l.maxTo ? `${L('ALL IN', '올인')} ` : `${verb} `}<span id="pk-amt">${money(raiseTo)}</span></button></div>`
        : l.toCall && l.toCall === v.me.stack ? `<p class="note">${L('Calling puts you all in.', '콜하면 올인이에요.')}</p>` : ''}</div>`;
  }

  function phone() {
    const p = v.me, who = `<p class="note">${L(CAST[p.body].en, CAST[p.body].ko)}</p>`;
    if (v.phase === 'lobby') return `${person(p)}${who}${Face.button}<h2>You’re in!</h2>${art.dealer ? `<img class="pk-dealer" src="${art.dealer}" alt="">` : ''}<p class="note">${L('Watch the TV and wait for the deal.', 'TV를 보며 카드를 기다리세요.')}</p>${guideButtons()}`;
    if (v.phase === 'standings') {
      const place = v.standings.findIndex(x => x.id === p.id);
      return `${person(p)}<h2>${place === 0 ? L('🏆 You won poker night!', '🏆 오늘의 챔피언!') : L(`You finished #${place + 1}`, `${place + 1}등으로 마쳤어요`)}</h2><ol class="pk-mini">${v.standings.map(x => `<li><b class="nm">${esc(x.name)}</b><span>🪙 ${money(x.stack)}</span></li>`).join('')}</ol>`;
    }
    const role = [v.dealer === p.id ? '<b class="pk-btn d">D</b>' : '', v.sb === p.id ? '<b class="pk-btn">SB</b>' : '', v.bb === p.id ? '<b class="pk-btn">BB</b>' : ''].join('');
    const top = `<div class="pk-me"><div class="pk-fig">${look(p)}</div><div><span>🪙 <b>${money(p.stack)}</b></span><span>${L('Pot', '팟')} <b>${money(v.pot)}</b></span>${v.bet ? `<span>${L('Your bet', '내 베팅')} <b>${money(v.bet)}</b></span>` : ''}<span class="pk-badges">${role}</span></div></div>`;
    const board = `<div class="pk-board">${[0, 1, 2, 3, 4].map(i => v.board[i] ? card(v.board[i]) : '<span class="pk-c slot"></span>').join('')}</div>`;
    const mine = v.in ? `<div class="pk-mine ${pinned || peeking ? 'open' : ''} ${v.folded ? 'folded' : ''}">
        <div class="pk-two" data-peek><span class="closed">${card(null)}${card(null)}</span><span class="open">${v.cards.map(c => card(c)).join('')}</span></div>
        <p class="pk-best open">${L('You have:', '내 패:')} <b>${handName(v.cat)}</b></p><p class="pk-best closed">${L('Hold your cards to peek', '카드를 누르고 있으면 보여요')}</p>
        <button class="link" data-pin>${pinned ? L('🙈 Hide my cards', '🙈 카드 숨기기') : L('👁 Keep cards face up', '👁 카드 계속 보기')}</button></div>` : '';
    let now = '';
    if (!v.in) now = `<h2>${p.stack ? L('You join on the next hand', '다음 판부터 참가해요') : L('Out of chips', '칩이 다 떨어졌어요')}</h2>`;
    else if (v.phase === 'bet') now = v.turn === p.id ? (actions() || `<p class="status">${L('Sending…', '보내는 중…')}</p>`) : `<p class="status">${v.folded ? L('You folded. Enjoy the show.', '폴드했어요. 구경하세요.') : p.stack === 0 ? L('You’re all in. Fingers crossed!', '올인! 행운을 빌어요!') : `${L('Waiting for', '기다리는 중:')} <b class="nm">${esc(v.turnName || '')}</b>`}</p>`;
    else if (v.phase === 'runout') now = `<h2>${L('All in! Watch the TV.', '올인! TV를 보세요.')}</h2>`;
    else {
      now = `<div class="pk-result">${v.won ? `<h2>🏆 ${L('You win', '승리!')} ${money(v.won)}</h2>` : ''}${v.winners.map(w => `<p><b class="nm">${esc(w.name)}</b> +${money(w.won)}${w.cat != null ? ` · ${handName(w.cat)}` : ''}</p>`).join('')}</div>
        ${v.show ? '' : `<button class="btn ghost" data-show>🃏 ${L('Show my cards on the TV', 'TV에 내 카드 보여주기')}</button>`}<button class="btn" data-next>${L('Next hand', '다음 판')}</button>`;
    }
    const bust = !p.stack && (v.phase === 'show' || !v.in) && art.endings ? scene('endings', 1, '') : '';
    const more = !p.stack && v.rebuy && (v.phase === 'show' || !v.in) ? `<button class="btn big" data-rebuy>🪙 ${L('Get more chips', '칩 더 받기')} (${money(v.start)})</button>` : '';
    return top + board + mine + now + bust + more + guideButtons() + `<button class="btn ghost ht-open">❓ ${L('Watch how to play', '게임 방법 보기')}</button>`;
  }

  function show() {
    const myTurn = v.phase === 'bet' && v.turn === v.me.id;
    if (v.turn !== v.me.id || v.seq !== sentSeq) { if (!myTurn) raiseTo = 0; }
    document.body.classList.toggle('ingame', !['lobby', 'standings'].includes(v.phase));
    const html = phone(), k = html.replace(/id="pk-clock">[^<]*/, '');
    if (k === key) return;
    key = k;
    app().innerHTML = `<header><span class="brand">HOLD’EM</span><span class="nm">${esc(v.me.name)}</span></header><main class="join">${html}</main>`;
    const fix = app().querySelector('[data-face]');
    if (!fix) Face.close();
    else fix.onclick = () => Face.editor(app().querySelector('.sp-person > span'), me.face, face => {
      me.face = face; store.set('poker-player', me);
      if (conn && conn.open) conn.send({ type: 'hello', pid: me.pid, name: me.name, face });
    });
    if (myTurn && !wasTurn) { navigator.vibrate?.([200, 100, 200]); }
    wasTurn = myTurn;
    const moment = v.phase + v.hand;
    if (moment !== seen) { seen = moment; if (v.phase === 'show' && v.won) { confetti(); navigator.vibrate?.([100, 60, 100, 60, 300]); } }
    wire();
  }
  function wire() {
    const q = s => app().querySelectorAll(s);
    q('[data-peek]').forEach(el => {
      el.onpointerdown = e => { e.preventDefault(); peeking = true; el.closest('.pk-mine').classList.add('open'); };
      el.oncontextmenu = e => e.preventDefault();
    });
    q('[data-pin]').forEach(b => b.onclick = () => { pinned = !pinned; key = ''; show(); });
    const amount = x => {
      raiseTo = x; key = ''; show();
    };
    q('[data-q]').forEach(b => b.onclick = () => amount(+b.dataset.q));
    const range = app().querySelector('#pk-range');
    if (range) {
      const paint = () => {
        raiseTo = +range.value;
        app().querySelector('#pk-amt').textContent = money(raiseTo);
        app().querySelector('#pk-pile').innerHTML = chips(raiseTo - v.bet);
      };
      range.oninput = paint;
      range.onchange = () => amount(+range.value);
    }
    q('[data-a]').forEach(b => b.onclick = () => {
      const a = b.dataset.a;
      if (a === 'fold' && v.legal.canCheck && !confirm(tr('You can check for free. Fold anyway?', '공짜로 체크할 수 있어요. 그래도 폴드할까요?'))) return;
      if (a === 'raise' && raiseTo === v.legal.maxTo && !confirm(tr('Go ALL IN?', '올인할까요?'))) return;
      sentSeq = v.seq; send({ type: 'act', seq: v.seq, a, amount: raiseTo }); raiseTo = 0; key = ''; show();
    });
    q('[data-show]').forEach(b => b.onclick = () => send({ type: 'show' }));
    q('[data-next]').forEach(b => b.onclick = () => send({ type: 'deal', seq: v.seq }));
    q('[data-rebuy]').forEach(b => b.onclick = () => send({ type: 'rebuy' }));
  }

  function landing(el) {
    const draw = () => { const s = el(); if (s) s.innerHTML = scene('moments', 0, '🃏'); };
    loadArt(draw); draw();
  }
  return { host, join, landing, help, hasSaved: () => !!store.get(KEY) };
})();
