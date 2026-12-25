/* Coyote Chaos rules, with no screen code, so they can be tested on their own.
   A card in play is { u: number, id: 'chicken', colour?: 'blue', on?: cardNumber, pid?: player, text?, icon? }. */
(function (root) {
  const C = () => root.CoyoteCards;
  const rnd = n => root.crypto.getRandomValues(new Uint32Array(1))[0] % n;
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const find = id => id === 'blank' ? null : [...C().ACTIONS, ...C().COYOTE, ...C().ATTACK].find(c => c.id === id);

  /* Full card details for a card in play. */
  function info(c) {
    if (c.id === 'blank') return { type: 'action', colour: c.colour, icon: c.icon || '✏️', name: [c.text || 'MY CARD', c.text || '내 카드'], how: [c.how || 'Make up the move you agreed on!', c.how || '정한 동작을 해요!'], blank: true };
    const base = find(c.id);
    if (base.type === 'coyote' && base.target === 'colour') {
      const [en, ko] = C().COLOURS[c.colour];
      return { ...base, colour: c.colour, name: [`${base.name[0]}: ${en}`, `${base.name[1]} ${ko}`], how: [base.how[0].replace('{c}', en), base.how[1].replace('{c}', ko)] };
    }
    return { ...base, colour: base.colour || c.colour };
  }

  const make = (g, id, extra) => ({ u: g.next++, id, ...extra });
  const pileCard = (g, id) => { const base = find(id); return make(g, id, base && base.target === 'colour' ? { colour: Object.keys(C().COLOURS)[rnd(6)] } : {}); };

  function buildPile(g) {
    const actions = C().ACTIONS.filter(c => g.opts.packs.includes(c.pack)).map(c => c.id);
    const tricks = [...C().COYOTE.flatMap(c => [c.id, c.id]), ...C().ATTACK.map(c => c.id)];
    const blanks = g.opts.blanks ? Array(6).fill('blank') : [];
    return shuffle([...actions, ...tricks, ...blanks]).map(id => pileCard(g, id));
  }

  const alive = g => g.order.filter(pid => g.opts.mode === 'coop' || (g.strikes[pid] || 0) < 3);
  const actionsIn = g => g.line.filter(c => info(c).type === 'action');

  function start(g, pids) {
    Object.assign(g, { next: 1, order: [...pids], strikes: {}, team: 0, round: 1, line: [], mods: [], attacks: [], drawn: [], guilty: [], winners: null, fails: [] });
    g.first = pids[rnd(pids.length)];
    g.pile = buildPile(g);
    const n = pids.length === 3 ? 6 : pids.length;
    for (let i = 0; i < n; i++) {
      const k = g.pile.findIndex(c => info(c).type === 'action' && c.id !== 'blank');
      g.line.push(g.pile.splice(k, 1)[0]);
    }
    g.phase = 'play';
  }

  /* Who does what, in order. */
  function sequence(g) {
    const players = alive(g), cards = actionsIn(g);
    if (g.mods.some(m => m.id === 'reverse')) cards.reverse();
    const at = Math.max(0, players.indexOf(g.first));
    return cards.map((c, i) => ({ u: c.u, pid: players[(at + i) % players.length], everyone: g.mods.some(m => m.id === 'everyone' && m.on === c.u) }));
  }

  /* The warnings stuck on one card when this player does it. */
  function effects(g, c, pid) {
    const colour = info(c).colour;
    return [...g.mods.filter(m => m.on === c.u || (m.colour && m.colour === colour)),
    ...g.attacks.filter(a => a.on === c.u || (pid && a.pid === pid))];
  }

  function nextAfter(g, pid) {
    const players = alive(g), from = g.order.indexOf(pid);
    for (let k = 1; k <= g.order.length; k++) { const p = g.order[(from + k) % g.order.length]; if (players.includes(p)) return p; }
    return players[0];
  }

  /* Round done with no mistakes: the next player draws three. In co-op that may win the game. */
  function success(g) {
    const tricks = g.mods.length + g.attacks.length;
    const goal = g.opts.expert ? [20, 5] : [9, 3];
    if (g.opts.mode === 'coop' && actionsIn(g).length >= goal[0] && tricks >= goal[1]) { g.winners = alive(g); g.phase = 'over'; return; }
    g.first = nextAfter(g, g.first);
    g.drawn = draw(g);
    g.phase = 'pick';
  }

  function draw(g) {
    if (g.pile.length < 3) {
      const used = new Set([...g.line, ...g.mods, ...g.attacks, ...g.pile].map(c => c.id));
      g.pile.push(...buildPile(g).filter(c => c.id === 'blank' || !used.has(c.id)));
    }
    const hand = g.pile.splice(0, 3);
    // Always offer at least one action, so the line can keep growing.
    if (!hand.some(c => info(c).type === 'action')) {
      const k = g.pile.findIndex(c => info(c).type === 'action');
      if (k >= 0) { g.pile.push(hand[2]); hand[2] = g.pile.splice(k, 1)[0]; }
    }
    return hand;
  }

  /* Put a drawn card into play. where: { slot } for actions, { on } or { pid } for tricks. Returns true if it was legal. */
  function place(g, u, where = {}, blank) {
    const c = g.drawn.find(x => x.u === u);
    if (g.phase !== 'pick' || !c) return false;
    const card = info(c), onCard = g.line.some(x => x.u === where.on);
    const put = { ...c };
    if (card.type === 'action') {
      const slot = Math.max(0, Math.min(g.line.length, Number.isInteger(where.slot) ? where.slot : g.line.length));
      if (c.id === 'blank') {
        const text = String(blank?.text || '').trim().slice(0, 18);
        if (!text) return false;
        Object.assign(put, { text, how: String(blank.how || '').trim().slice(0, 60), colour: Object.keys(C().COLOURS)[rnd(6)] });
      }
      g.line.splice(slot, 0, put);
    } else if (card.type === 'coyote') {
      if (card.target === 'card') { if (!onCard) return false; put.on = where.on; }
      // A second Reverse turns the line back round.
      if (c.id === 'reverse' && g.mods.some(m => m.id === 'reverse')) g.mods = g.mods.filter(m => m.id !== 'reverse');
      // One rule per colour: a new one replaces the old, so SHOUT and ZIP IT never clash.
      else { if (put.colour) g.mods = g.mods.filter(m => m.colour !== put.colour); g.mods.push(put); }
    } else {
      if (onCard) put.on = where.on;
      else if (alive(g).includes(where.pid)) put.pid = where.pid;
      else return false;
      // One attack per target: a new one replaces the old, so nobody ends up with an impossible pile.
      g.attacks = g.attacks.filter(a => put.pid ? a.pid !== put.pid : a.on !== put.on);
      g.attacks.push(put);
    }
    g.pile.push(...g.drawn.filter(x => x.u !== u));
    g.added = put; g.drawn = []; g.round++; g.phase = 'play';
    return true;
  }

  /* Someone messed up. The same line is played again with the same first player. */
  function fail(g, pids) {
    const hit = alive(g).filter(p => pids.includes(p));
    if (!hit.length) return;
    g.fails = hit; g.added = null;
    if (g.opts.mode === 'coop') {
      if (++g.team >= 3) { g.winners = []; g.phase = 'over'; } else g.phase = 'play';
      return;
    }
    const before = alive(g);
    hit.forEach(p => g.strikes[p] = (g.strikes[p] || 0) + 1);
    const left = alive(g);
    g.attacks = g.attacks.filter(a => !a.pid || left.includes(a.pid));
    if (left.length <= 1) { g.winners = left.length ? left : before; g.phase = 'over'; return; }
    if (!left.includes(g.first)) g.first = nextAfter(g, g.first);
    g.phase = 'play';
  }

  root.CoyoteEngine = { start, sequence, effects, success, place, fail, alive, info, nextAfter };
})(typeof window === 'undefined' ? globalThis : window);
