/* Chain Reaction rules. No screen or network code in here. */
(function (root) {
  const COLORS = ['red', 'blue', 'green', 'yellow'];
  const TWISTS = ['echo', 'shuffle', 'liar', 'mirror', 'ghost', 'trap', 'disguise', 'blackout'];
  const CARDS = ['speed', 'victim', 'fog', 'decoy', 'shield'];
  const LIVES = 3, HAND = 2, LONGEST = 14;

  const int = (n, rnd) => Math.floor(rnd() * n);
  function shuffle(list, rnd) {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) { const j = int(i + 1, rnd); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  /* Ghost needs sound, so a muted TV plays Echo instead. */
  const twist = (level, quiet) => { const k = TWISTS[(level - 1) % TWISTS.length]; return k === 'ghost' && quiet ? 'echo' : k; };
  const other = (c, rnd) => (c + 1 + int(3, rnd)) % 4;

  /* What the TV flashes, in order. c is the colour (on Disguise levels, the shape to remember). */
  function playback(turn, rnd) {
    const kind = turn.twist, card = turn.card && !turn.card.blocked ? turn.card.kind : '';
    const item = (c, i) => kind === 'liar' ? { c, word: i == null ? other(c, rnd) : turn.words[i] }
      : kind === 'disguise' ? { c, ink: other(c, rnd) }
        : kind === 'blackout' ? { c, shape: i == null ? other(c, rnd) : turn.shapes[i] } : { c };
    const list = turn.seq.map(item);
    if (kind === 'ghost') list[int(list.length, rnd)].mute = true;
    if (card === 'fog') shuffle(list.filter(x => !x.mute), rnd)[0].fog = true;
    // Extra flashes go into gaps between real steps, so a white flash always stays with the colour it cancels.
    const gaps = shuffle([...Array(list.length + 1).keys()], rnd);
    const extra = [];
    if (kind === 'trap') gaps.splice(0, list.length < 6 ? 1 : 2).forEach(at => extra.push({ at, items: [{ white: true }, { c: int(4, rnd), skipped: true }] }));
    if (card === 'decoy') extra.push({ at: gaps[0], items: [{ ...item(int(4, rnd)), decoy: true }] });
    extra.sort((a, b) => b.at - a.at).forEach(x => list.splice(x.at, 0, ...x.items));
    return list;
  }
  /* Both teams get the same length, long enough for the bigger team to all have a go. */
  const length = (level, base, biggest) => Math.min(LONGEST, Math.max(base, Math.min(6, biggest)) + level - 1);

  function pattern(n, rnd) {
    const out = [];
    while (out.length < n) {
      const c = int(4, rnd);
      if (out.length > 1 && out.at(-1) === c && out.at(-2) === c) continue;   // never three alike
      out.push(c);
    }
    return out;
  }
  /* Who is asked for each link. Everyone gets a turn before anyone gets a second one. */
  function askers(ids, n, rnd) {
    const out = [];
    while (out.length < n) {
      const bag = shuffle(ids, rnd);
      if (bag.length > 1 && bag[0] === out.at(-1)) bag.push(bag.shift());
      out.push(...bag);
    }
    return out.slice(0, n);
  }
  /* For Liar levels: the word shown is never the ink colour. */
  const lies = (seq, rnd) => seq.map(c => (c + 1 + int(3, rnd)) % 4);

  function newMatch(base, first, max = LIVES) {
    return { base, max, stats: {}, level: 1, first, half: 0, lives: [max, max], score: [0, 0], hands: [[], []], turn: null, winner: null };
  }
  const side = m => (m.first + m.level - 1 + m.half) % 2;   // who goes first swaps every level

  /* teams: [[ids], [ids]] */
  function newTurn(m, teams, rnd, quiet) {
    const t = side(m), n = length(m.level, m.base, Math.max(teams[0].length, teams[1].length)), seq = pattern(n, rnd), kind = twist(m.level, quiet);
    m.turn = { before: JSON.stringify(m.stats || {}), side: t, twist: kind, seq, words: kind === 'liar' ? lies(seq, rnd) : null, order: askers(teams[t], n, rnd), at: 0, card: null, result: null, wrong: null };
    if (kind === 'blackout') {
      m.turn.shapes = seq.map(c => other(c, rnd));
      m.turn.asks = seq.map(() => rnd() < .5 ? 'shape' : 'colour');
    }
    return m.turn;
  }
  /* The colour wanted for the link being asked. */
  const wanted = turn => turn.asks?.[turn.at] === 'shape' ? turn.shapes[turn.at] : turn.twist === 'mirror' ? turn.seq[turn.seq.length - 1 - turn.at] : turn.seq[turn.at];
  /* Which step of the pattern that is, counting from 1. */
  const step = turn => turn.twist === 'mirror' ? turn.seq.length - turn.at : turn.at + 1;

  /* A sabotage card from the team that is waiting. Cards can't be used on the level they were won. */
  const usable = (m, team) => m.turn && team === 1 - m.turn.side && !m.turn.card ? m.hands[team].filter(c => c.kind !== 'shield' && c.from <= m.level) : [];
  function playCard(m, team, id, victim, teams) {
    const card = usable(m, team).find(c => c.id === id);
    if (!card) return false;
    const turn = m.turn;
    if (card.kind === 'victim' && !teams[turn.side].includes(victim)) return false;
    // A shield held by the team under attack stops the card, and is used up.
    const shield = m.hands[turn.side].find(c => c.kind === 'shield' && c.from <= m.level);
    if (shield) m.hands[turn.side] = m.hands[turn.side].filter(c => c !== shield);
    else if (card.kind === 'victim') {
      turn.order[turn.order.length - 1] = victim;
    }
    m.hands[team] = m.hands[team].filter(c => c !== card);
    turn.card = { kind: card.kind, by: team, victim: card.kind === 'victim' && !shield ? victim : null, blocked: !!shield };
    return true;
  }

  /* colour < 0 means the time ran out. Returns 'hit', 'clear' or 'snap'. */
  function answer(m, colour, rnd, ms = 0) {
    const turn = m.turn;
    if (!turn || turn.result) return null;
    // For the awards: right answers, broken chains and time taken on the right ones.
    const s = (m.stats ||= {})[turn.order[turn.at]] ||= { ok: 0, snap: 0, ms: 0 };
    if (colour === wanted(turn)) { s.ok++; s.ms += ms; } else s.snap++;
    if (colour !== wanted(turn)) {
      m.lives[turn.side]--;
      turn.wrong = colour;
      return turn.result = 'snap';
    }
    turn.at++; m.score[turn.side]++;
    if (turn.at < turn.seq.length) return 'hit';
    if (m.hands[turn.side].length < HAND) m.hands[turn.side].push({ id: `${m.level}-${turn.side}`, kind: CARDS[int(CARDS.length, rnd)], from: m.level + 1 });
    return turn.result = 'clear';
  }
  /* Move on after a turn. The match only ends when both teams have played the level. */
  function advance(m) {
    m.turn = null;
    if (m.half === 0) { m.half = 1; return false; }
    const [a, b] = m.lives;
    if (a <= 0 || b <= 0) {
      if (a !== b) m.winner = a > b ? 0 : 1;
      else if (m.score[0] !== m.score[1]) m.winner = m.score[0] > m.score[1] ? 0 : 1;
      // Dead level: both get a life back and play on.
      else { m.lives = [1, 1]; m.level++; m.half = 0; return false; }
      return true;
    }
    m.level++; m.half = 0;
    return false;
  }

  /* Each award is the list of player ids who share it. Lightning needs two right answers. */
  function awards(m) {
    const all = Object.entries(m.stats || {});
    const best = (score, ok) => {
      const list = all.filter(([, s]) => ok(s)), top = Math.max(...list.map(([, s]) => score(s)));
      return list.filter(([, s]) => score(s) === top).map(([id]) => id);
    };
    return { nerves: best(s => s.ok, s => s.ok > 0), snapper: best(s => s.snap, s => s.snap > 0), lightning: best(s => -s.ms / s.ok, s => s.ok > 1 && s.ms > 0) };
  }

  const api = { playback, awards, COLORS, TWISTS, CARDS, LIVES, HAND, LONGEST, twist, length, pattern, askers, lies, newMatch, newTurn, side, wanted, step, usable, playCard, answer, advance };
  if (typeof module !== 'undefined') module.exports = api; else root.ChainEngine = api;
})(this);
