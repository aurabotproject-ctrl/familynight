/* Pure game rules. No screen or network code in here. */
(function (root) {
  const ROLES = {
    mafia: { name: 'Mafia', blurb: 'Each night, secretly pick someone to eliminate. Don\u2019t get caught.', art: 'role-mafia' },
    medic: { name: 'Medic', blurb: 'Each night, pick one person to save.', art: 'role-medic' },
    investigator: { name: 'Investigator', blurb: 'Each night, check one person to learn if they are Mafia.', art: 'role-investigator' },
    civilian: { name: 'Civilian', blurb: 'No night power. Watch, argue and vote out the Mafia.', art: 'role-civilian' }
  };
  // Waiting two nights needs one extra player, or the Mafia could win before anyone ever votes.
  const minPlayers = (mafiaCount, firstVote = 1) => (mafiaCount === 2 ? 6 : 4) + (firstVote === 2 ? 1 : 0);
  const votingOpen = g => g.round >= (g.settings.firstVote || 1);

  function newGame(code) {
    return {
      code, phase: 'lobby', step: null, round: 0, players: [], nextSeat: 1,
      selfSaveUsed: false,
      settings: { mafiaCount: 1, firstVote: 1, medicRepeat: false, revealOnDeath: false },
      night: emptyNight(), lastSave: null, report: null, winner: null, log: []
    };
  }
  function emptyNight() { return { mafiaVotes: {}, kill: null, save: null, check: null }; }
  const bySeat = (g, seat) => g.players.find(p => p.seat === seat);
  const alive = g => g.players.filter(p => p.alive);
  const withRole = (g, role) => g.players.filter(p => p.role === role);

  function shuffle(a, rnd) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function secureRandom() {
    const u = new Uint32Array(1); root.crypto.getRandomValues(u); return u[0] / 4294967296;
  }
  function start(g, rnd = secureRandom) {
    const n = g.players.length, m = g.settings.mafiaCount;
    if (g.phase !== 'lobby' || n < minPlayers(m, g.settings.firstVote)) return false;
    const deck = [...Array(m).fill('mafia'), 'medic', 'investigator'];
    while (deck.length < n) deck.push('civilian');
    shuffle(deck, rnd);
    g.players.forEach((p, i) => Object.assign(p, { role: deck[i], alive: true, seen: false, checks: [] }));
    Object.assign(g, { phase: 'roles', step: null, round: 0, night: emptyNight(), lastSave: null, selfSaveUsed: false, report: null, winner: null, log: [] });
    return true;
  }

  function beginNight(g) {
    if (!['roles', 'verdict', 'morning'].includes(g.phase) || g.winner) return false;
    Object.assign(g, { phase: 'night', step: 'close', night: emptyNight(), report: null });
    g.round++;
    return true;
  }

  /* Which seats may be chosen at a given night step. actor matters only for self-rules. */
  function targets(g, step) {
    const list = alive(g);
    if (step === 'mafia') return list.filter(p => p.role !== 'mafia').map(p => p.seat);
    const actor = list.find(p => p.role === step);
    if (!actor) return [];
    if (step === 'medic') return list.filter(p =>
      (!g.selfSaveUsed || p.seat !== actor.seat) && (g.settings.medicRepeat || p.seat !== g.lastSave)).map(p => p.seat);
    if (step === 'investigator') return list.filter(p => p.seat !== actor.seat).map(p => p.seat);
    return [];
  }

  /* A choice from a phone (actor = that player) or from the narrator (actor = null). */
  function pick(g, step, seat, actor = null) {
    if (g.phase !== 'night' || g.step !== step) return false;
    if (actor && (!actor.alive || actor.role !== step)) return false;
    if (!targets(g, step).includes(seat)) return false;
    if (step === 'mafia') {
      if (!actor) { g.night.kill = seat; return true; }   // narrator fallback
      const team = alive(g).filter(p => p.role === 'mafia');
      if (team.length > 1 && g.night.kill !== null) return false;   // agreed: locked in
      g.night.mafiaVotes[actor.seat] = seat;
      // Every living Mafia has to choose the same person.
      g.night.kill = team.every(p => g.night.mafiaVotes[p.seat] === seat) ? seat : null;
    }
    else if (step === 'medic') g.night.save = seat;
    else if (step === 'investigator') {
      if (g.night.check !== null) return false;           // one check per night
      g.night.check = seat;
      const det = withRole(g, 'investigator')[0];
      det.checks.push({ seat, mafia: bySeat(g, seat).role === 'mafia', round: g.round });
    }
    return true;
  }

  const ORDER = ['close', 'mafia', 'medic', 'investigator', 'dawn'];
  function canAdvance(g) {
    if (g.phase !== 'night') return false;
    if (g.step === 'close' || g.step === 'dawn') return true;
    if (!targets(g, g.step).length) return true;          // that role is out: narrator fakes it
    return g.night[{ mafia: 'kill', medic: 'save', investigator: 'check' }[g.step]] !== null;
  }
  function advance(g) {
    if (!canAdvance(g)) return false;
    if (g.step !== 'dawn') { g.step = ORDER[ORDER.indexOf(g.step) + 1]; return true; }
    const { kill, save } = g.night;
    const saved = kill !== null && kill === save;
    const died = kill !== null && !saved ? kill : null;
    const medic = withRole(g, 'medic')[0];
    if (medic && medic.alive && save === medic.seat) g.selfSaveUsed = true;
    g.lastSave = save;
    // The death stays secret until the narrator has told the story and pressed reveal.
    Object.assign(g, { phase: 'story', step: null, report: { kind: 'morning', died, saved, attacked: kill } });
    return true;
  }
  function reveal(g) {
    if (g.phase !== 'story') return false;
    const { died, saved } = g.report;
    if (died !== null) bySeat(g, died).alive = false;
    g.phase = 'morning';
    g.log.push(died !== null ? `Night ${g.round}: ${bySeat(g, died).name} was eliminated.` : `Night ${g.round}: nobody died${saved ? ' (medic save)' : ''}.`);
    return true;
  }

  function winnerOf(g) {
    const m = alive(g).filter(p => p.role === 'mafia').length;
    if (m === 0) return 'town';
    if (m >= alive(g).length - m) return 'mafia';
    return null;
  }
  function beginDay(g) {
    if (g.phase !== 'morning') return false;
    const w = winnerOf(g);
    if (w) return finish(g, w);
    if (!votingOpen(g)) return beginNight(g);      // first vote comes after night 2
    g.phase = 'day';
    return true;
  }
  /* seat = number to vote that player out, null for a hung vote. */
  function vote(g, seat) {
    if (g.phase !== 'day') return false;
    if (seat !== null) {
      const p = bySeat(g, seat);
      if (!p || !p.alive) return false;
      p.alive = false;
      g.log.push(`Day ${g.round}: ${p.name} was voted out.`);
    } else g.log.push(`Day ${g.round}: hung vote.`);
    Object.assign(g, { phase: 'verdict', report: { kind: 'vote', out: seat } });
    return true;
  }
  function finish(g, w) { Object.assign(g, { phase: 'over', step: null, winner: w }); return true; }
  function afterVerdict(g) {
    if (g.phase !== 'verdict') return false;
    const w = winnerOf(g);
    return w ? finish(g, w) : beginNight(g);
  }
  function backToLobby(g) {
    Object.assign(g, { phase: 'lobby', step: null, round: 0, night: emptyNight(), lastSave: null, selfSaveUsed: false, report: null, winner: null, log: [] });
    g.players.forEach(p => Object.assign(p, { role: null, alive: true, seen: false, checks: [] }));
  }

  /* Exactly what one phone is allowed to know. Never include other players' secrets or ids. */
  function viewFor(g, p) {
    const pub = x => ({ seat: x.seat, name: x.name });
    const shown = x => (x === null || x === undefined) ? null : {
      ...pub(bySeat(g, x)), role: g.settings.revealOnDeath ? bySeat(g, x).role : null
    };
    const v = {
      phase: g.phase, round: g.round, me: { ...pub(p), alive: p.alive, role: p.role || null, seen: !!p.seen },
      mates: p.role === 'mafia' ? withRole(g, 'mafia').filter(x => x !== p).map(pub) : [],
      checks: p.role === 'investigator' ? p.checks.map(c => ({ ...c, name: bySeat(g, c.seat).name })) : [],
      count: g.players.length, turn: null, report: null, winner: g.winner, reveal: null
    };
    if (g.phase === 'night' && p.alive && g.step === p.role) {
      const step = g.step;
      const team = alive(g).filter(x => x.role === 'mafia');
      const votes = g.night.mafiaVotes;
      v.turn = {
        step, targets: targets(g, step).map(x => pub(bySeat(g, x))),
        chosen: step === 'mafia' ? (votes[p.seat] ?? g.night.kill) : step === 'medic' ? g.night.save : g.night.check,
        team: step === 'mafia' ? team.length : 1,
        agreed: step === 'mafia' && g.night.kill !== null,
        mateVotes: step === 'mafia' ? team.filter(x => x !== p).map(x => ({ by: x.name, seat: votes[x.seat] ?? null })) : [],
        selfUsed: step === 'medic' && g.selfSaveUsed
      };
    }
    if (g.phase !== 'story' && g.report && g.report.kind === 'morning') v.report = { kind: 'morning', died: shown(g.report.died), saved: g.report.saved };
    if (g.report && g.report.kind === 'vote') v.report = { kind: 'vote', out: shown(g.report.out) };
    if (g.phase === 'over') v.reveal = g.players.map(x => ({ ...pub(x), role: x.role, alive: x.alive }));
    return v;
  }

  const api = { ROLES, minPlayers, votingOpen, newGame, start, beginNight, targets, pick, canAdvance, advance, reveal, beginDay, vote, afterVerdict, backToLobby, winnerOf, viewFor, bySeat, alive };
  if (typeof module !== 'undefined') module.exports = api; else root.Game = api;
})(typeof window !== 'undefined' ? window : globalThis);
