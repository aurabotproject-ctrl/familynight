/* node chain-engine.test.js */
const assert = require('assert'), E = require('./chain-engine.js');
const teams = [['a', 'b'], ['c', 'd']];
const m = E.newMatch(3, 0, 2);
assert.deepStrictEqual([m.max, ...m.lives], [2, 2, 2]);
assert.strictEqual(E.newMatch(3, 0).max, E.LIVES);
const t = E.newTurn(m, teams, Math.random);
t.order = ['a', 'b', 'a'];
E.answer(m, E.wanted(t), Math.random, 1000);
E.answer(m, E.wanted(t), Math.random, 500);
E.answer(m, (E.wanted(t) + 1) % 4, Math.random, 9);
assert.deepStrictEqual(m.stats, { a: { ok: 1, snap: 1, ms: 1000 }, b: { ok: 1, snap: 0, ms: 500 } });
assert.deepStrictEqual(E.awards(m), { nerves: ['a', 'b'], snapper: ['a'], lightning: [] });
m.stats.b = { ok: 2, snap: 0, ms: 900 }; m.stats.a = { ok: 2, snap: 0, ms: 3000 };
assert.deepStrictEqual(E.awards(m).lightning, ['b']);
// Whole matches still finish, with either game length.
for (const lives of [2, 3]) for (let i = 0; i < 500; i++) {
  const g = E.newMatch(3, i % 2, lives);
  for (let n = 0; g.winner === null; n++) {
    assert(n < 500);
    const turn = E.newTurn(g, teams, Math.random);
    while (!turn.result) E.answer(g, Math.random() < .9 ? E.wanted(turn) : -1, Math.random, 700);
    E.advance(g);
  }
}
// New levels and cards.
for (let i = 0; i < 2000; i++) {
  const turn = { twist: E.TWISTS[i % 8], seq: E.pattern(3 + i % 6, Math.random), card: { kind: ['fog', 'decoy'][i % 2] } };
  turn.words = E.lies(turn.seq, Math.random); turn.shapes = E.lies(turn.seq, Math.random);
  const list = E.playback(turn, Math.random);
  // Leaving out decoys and trapped colours gives back exactly the chain.
  assert.deepStrictEqual(list.filter(x => !x.white && !x.skipped && !x.decoy).map(x => x.c), turn.seq);
  list.forEach((x, n) => x.white && assert(list[n + 1].skipped));
  assert.strictEqual(list.filter(x => x.mute).length, turn.twist === 'ghost' ? 1 : 0);
  assert.strictEqual(list.filter(x => x.fog || x.decoy).length, 1);
}
assert.strictEqual(E.twist(5, true), 'echo');
assert.strictEqual(E.wanted({ twist: 'blackout', asks: ['shape'], shapes: [2], seq: [0], at: 0 }), 2);
const s = E.newMatch(3, 0);
E.newTurn(s, teams, Math.random);
s.hands = [[{ id: 'sh', kind: 'shield', from: 1 }], [{ id: 'v', kind: 'victim', from: 1 }]];
assert(E.playCard(s, 1, 'v', 'a', teams));
assert(s.turn.card.blocked && !s.turn.card.victim && !s.hands[0].length && !s.hands[1].length);
console.log('chain-engine: ok');
