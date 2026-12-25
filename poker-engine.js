/* Texas Hold'em rules only: no screens, no network. Cards are strings like "As" or "Td". */
(function (root) {
  const RANKS = '23456789TJQKA', SUITS = 'shdc';
  const rankOf = c => RANKS.indexOf(c[0]) + 2;

  function newDeck(rnd) {
    const d = [];
    for (const s of SUITS) for (const r of RANKS) d.push(r + s);
    for (let i = d.length - 1; i > 0; i--) { const j = rnd(i + 1); [d[i], d[j]] = [d[j], d[i]]; }
    return d;
  }

  /* ---------- hand ranking ----------
     cat: 0 high card, 1 pair, 2 two pair, 3 trips, 4 straight, 5 flush, 6 full house, 7 quads, 8 straight flush, 9 royal. */
  function score(cards) {
    const count = {};
    cards.forEach(c => count[rankOf(c)] = (count[rankOf(c)] || 0) + 1);
    const groups = Object.entries(count).map(([r, n]) => [n, +r]).sort((a, b) => b[0] - a[0] || b[1] - a[1]);
    const ranks = groups.map(g => g[1]);
    const five = cards.length === 5;
    const flush = five && cards.every(c => c[1] === cards[0][1]);
    let high = 0;
    if (five && ranks.length === 5) high = ranks[0] - ranks[4] === 4 ? ranks[0] : String(ranks) === '14,5,4,3,2' ? 5 : 0;
    if (high && flush) return [high === 14 ? 9 : 8, high];
    if (groups[0][0] === 4) return [7, ...ranks];
    if (groups[0][0] === 3 && groups[1]?.[0] === 2) return [6, ...ranks];
    if (flush) return [5, ...ranks];
    if (high) return [4, high];
    if (groups[0][0] === 3) return [3, ...ranks];
    if (groups[0][0] === 2 && groups[1]?.[0] === 2) return [2, ...ranks];
    return [groups[0][0] === 2 ? 1 : 0, ...ranks];
  }
  function compare(a, b) {
    for (let i = 0; i < Math.max(a.length, b.length); i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) - (b[i] || 0);
    return 0;
  }
  /* Best five cards out of however many there are (2 to 7). */
  function best(cards) {
    if (cards.length <= 5) { const s = score(cards); return { score: s, cat: s[0], cards: [...cards] }; }
    let top = null;
    const pick = (from, chosen) => {
      if (chosen.length === 5) { const s = score(chosen); if (!top || compare(s, top.score) > 0) top = { score: s, cat: s[0], cards: [...chosen] }; return; }
      for (let i = from; i <= cards.length - (5 - chosen.length); i++) pick(i + 1, [...chosen, cards[i]]);
    };
    pick(0, []);
    return top;
  }

  /* ---------- table ---------- */
  const dealt = g => g.players.filter(p => p.in);
  const live = g => g.players.filter(p => p.in && !p.folded);
  const able = g => live(g).filter(p => p.stack > 0);
  const byId = (g, id) => g.players.find(p => p.id === id);
  /* Players in the hand, clockwise, starting with the first one after this seat number. */
  const after = (g, seat) => { const d = dealt(g).sort((a, b) => a.seat - b.seat); return [...d.filter(p => p.seat > seat), ...d.filter(p => p.seat <= seat)]; };

  function put(g, p, amount) {
    const a = Math.max(0, Math.min(amount, p.stack));
    if (!a) return 0;
    p.stack -= a; p.bet += a; p.total += a;
    g.events.push({ type: 'bet', id: p.id, amount: a });
    return a;
  }
  const blindsFor = g => {
    const k = g.opts.raiseEvery ? Math.min(6, Math.floor((g.hand - 1) / g.opts.raiseEvery)) : 0;
    return [g.opts.small * 2 ** k, g.opts.small * 2 ** (k + 1)];
  };

  /* ids = who is here and wants cards. */
  function startHand(g, ids, rnd) {
    const ready = g.players.filter(p => ids.includes(p.id) && p.stack > 0).sort((a, b) => a.seat - b.seat);
    if (ready.length < 2) return false;
    g.players.forEach(p => Object.assign(p, { in: ready.includes(p), cards: [], folded: false, bet: 0, total: 0, acted: false, seen: 0, last: null, show: false, won: 0 }));
    g.hand++;
    const dealer = ready.find(p => p.seat > g.button) || ready[0];
    g.button = dealer.seat; g.dealer = dealer.id;
    const round = after(g, g.button);                       // left of the dealer first, dealer last
    const sb = ready.length === 2 ? dealer : round[0], bb = ready.length === 2 ? round[0] : round[1];
    const [small, big] = blindsFor(g);
    Object.assign(g, { phase: 'bet', deck: newDeck(rnd), board: [], street: 0, small, big, sb: sb.id, bb: bb.id, currentBet: big, minRaise: big, result: null, turn: null, events: [] });
    for (let i = 0; i < 2; i++) round.forEach(p => p.cards.push(g.deck.pop()));
    put(g, sb, small); sb.last = { type: 'sb' };
    put(g, bb, big); bb.last = { type: 'bb' };
    g.seq++;
    advance(g, bb.seat);
    return true;
  }

  function streetDone(g) {
    const a = able(g);
    if (!a.length) return true;
    const top = Math.max(...live(g).map(p => p.bet));
    if (a.length === 1 && a[0].bet >= top) return true;
    return a.every(p => p.acted && p.bet === g.currentBet);
  }

  /* What this player is allowed to do right now. */
  function legal(g, p) {
    const others = able(g).filter(x => x !== p);
    const target = others.length ? g.currentBet : Math.max(0, ...live(g).filter(x => x !== p).map(x => x.bet));
    const toCall = Math.max(0, Math.min(target - p.bet, p.stack));
    const maxTo = p.bet + p.stack;
    const canRaise = others.length > 0 && maxTo > g.currentBet && p.stack > toCall && (!p.acted || g.currentBet - p.seen >= g.minRaise);
    const minTo = Math.min(maxTo, g.currentBet ? g.currentBet + g.minRaise : g.big);
    return { toCall, canCheck: toCall === 0, canRaise, minTo, maxTo, open: g.currentBet === 0 };
  }

  /* type: fold, check, call, raise (amount = the new total bet this round), allin. */
  function act(g, id, type, amount) {
    if (g.phase !== 'bet' || g.turn !== id) return false;
    const p = byId(g, id), l = legal(g, p);
    if (type === 'allin') type = l.canRaise ? 'raise' : 'call', amount = l.maxTo;
    g.events = [];
    if (type === 'fold') p.folded = true;
    else if (type === 'check') { if (!l.canCheck) return false; }
    else if (type === 'call') { if (!l.toCall) return false; put(g, p, l.toCall); }
    else if (type === 'raise') {
      if (!l.canRaise || !Number.isInteger(amount) || amount < l.minTo || amount > l.maxTo || amount <= g.currentBet) return false;
      const size = amount - g.currentBet, opening = l.open;
      put(g, p, amount - p.bet);
      if (size >= g.minRaise) g.minRaise = size;
      g.currentBet = amount;
      type = opening ? 'bet' : 'raise';
    } else return false;
    p.acted = true; p.seen = g.currentBet;
    p.last = { type: type !== 'fold' && p.stack === 0 ? 'allin' : type, amount: type === 'call' ? l.toCall : p.bet };
    g.seq++;
    advance(g, p.seat);
    return true;
  }

  function advance(g, seat) {
    if (live(g).length === 1) return takeIt(g);
    if (!streetDone(g)) {
      g.turn = after(g, seat).find(p => !p.folded && p.stack > 0 && !(p.acted && p.bet === g.currentBet)).id;
      return;
    }
    endStreet(g);
  }
  /* Money nobody could match goes straight back. */
  function refund(g) {
    const [a, b] = dealt(g).sort((x, y) => y.bet - x.bet);
    const extra = a && b ? a.bet - b.bet : 0;
    if (extra > 0) { a.stack += extra; a.bet -= extra; a.total -= extra; }
  }
  function dealStreet(g) {
    g.street++;
    for (let i = g.street === 1 ? 3 : 1; i > 0; i--) g.board.push(g.deck.pop());
  }
  function endStreet(g) {
    refund(g);
    g.turn = null;
    if (g.street === 3) return showdown(g);
    if (able(g).length <= 1) { g.phase = 'runout'; return; }   // everyone is all-in: deal the rest one street at a time
    dealStreet(g);
    dealt(g).forEach(p => { p.bet = 0; p.acted = false; p.seen = 0; if (p.last && !p.folded && p.stack > 0) p.last = null; });
    g.currentBet = 0; g.minRaise = g.big;
    g.turn = after(g, g.button).find(p => !p.folded && p.stack > 0).id;
  }
  function runout(g) {
    if (g.phase !== 'runout') return;
    g.events = [];
    dealt(g).forEach(p => p.bet = 0);
    if (g.board.length < 5) dealStreet(g);
    g.seq++;
    if (g.board.length === 5) showdown(g);
  }

  function takeIt(g) {
    refund(g);
    const winner = live(g)[0], amount = dealt(g).reduce((s, p) => s + p.total, 0);
    winner.stack += amount; winner.won = amount;
    dealt(g).forEach(p => p.bet = 0);
    Object.assign(g, { phase: 'show', turn: null, result: { fold: true, pots: [{ amount, winners: [winner.id] }], hands: {} } });
  }

  /* Main pot and side pots, built from how much each player put in. */
  function makePots(g) {
    const alive = live(g), levels = [...new Set(alive.map(p => p.total))].sort((a, b) => a - b);
    let prev = 0;
    return levels.map((level, i) => {
      const last = i === levels.length - 1;
      const amount = dealt(g).reduce((s, p) => s + Math.max(0, (last ? p.total : Math.min(p.total, level)) - prev), 0);
      prev = level;
      return { amount, eligible: alive.filter(p => p.total >= level).map(p => p.id) };
    }).filter(p => p.amount > 0);
  }
  function showdown(g) {
    const hands = {};
    live(g).forEach(p => { hands[p.id] = best([...p.cards, ...g.board]); p.show = true; p.bet = 0; });
    const order = after(g, g.button).map(p => p.id);
    const pots = makePots(g).map(pot => {
      let winners = [];
      for (const id of pot.eligible) {
        const d = winners.length ? compare(hands[id].score, hands[winners[0]].score) : 1;
        if (d > 0) winners = [id]; else if (d === 0) winners.push(id);
      }
      winners.sort((a, b) => order.indexOf(a) - order.indexOf(b));
      const share = Math.floor(pot.amount / winners.length);
      winners.forEach((id, i) => { const p = byId(g, id), got = share + (i < pot.amount % winners.length ? 1 : 0); p.stack += got; p.won += got; });
      return { amount: pot.amount, winners };
    });
    Object.assign(g, { phase: 'show', turn: null, result: { fold: false, pots, hands } });
  }

  const api = { RANKS, SUITS, rankOf, newDeck, score, compare, best, startHand, act, legal, runout, live, dealt, blindsFor };
  if (typeof module !== 'undefined') module.exports = api; else root.PokerEngine = api;
})(this);
