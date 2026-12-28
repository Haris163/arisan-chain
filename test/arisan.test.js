import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ArisanCircle, ArisanError } from '../src/arisan.js';

const MEMBERS = ['Andi', 'Budi', 'Citra', 'Dewi', 'Eko'];
const make = (over = {}) =>
  new ArisanCircle({ name: 'Arisan RT05', members: MEMBERS, contribution: 10, ...over });

function payAll(circle) {
  for (const m of circle.members) circle.contribute(m);
}

test('payout order rotates through every member exactly once', () => {
  const c = make();
  assert.deepEqual(c.payoutOrder(), MEMBERS);
  assert.equal(c.totalRounds, 5);
  assert.equal(c.potSize(), 50);
});

test('full circle: each round pays the designated recipient, then finishes', () => {
  const c = make();
  for (let round = 1; round <= 5; round++) {
    assert.equal(c.state().nextRecipient, MEMBERS[round - 1]);
    payAll(c);
    const p = c.payout();
    assert.deepEqual(p, { round, recipient: MEMBERS[round - 1], amount: 50 });
  }
  assert.equal(c.finished, true);
  assert.equal(c.payouts.length, 5);
  // Everyone contributed 5 x 10 and received 50 once: net zero, by design.
  assert.throws(() => c.contribute('Andi'), ArisanError);
  assert.throws(() => c.payout(), ArisanError);
});

test('double contribution in the same round is rejected', () => {
  const c = make();
  c.contribute('Andi');
  assert.throws(() => c.contribute('Andi'), /already contributed in round 1/);
  // ...but the same member may contribute again next round.
  for (const m of MEMBERS.slice(1)) c.contribute(m);
  c.payout();
  assert.doesNotThrow(() => c.contribute('Andi'));
});

test('round completes only when all members have paid', () => {
  const c = make();
  for (const m of MEMBERS.slice(0, 4)) {
    const r = c.contribute(m);
    assert.equal(r.complete, false);
    assert.equal(c.isRoundComplete(), false);
  }
  const last = c.contribute('Eko');
  assert.equal(last.complete, true);
  assert.equal(c.isRoundComplete(), true);
});

test('early payout is rejected and names the missing members', () => {
  const c = make();
  c.contribute('Andi');
  c.contribute('Citra');
  assert.throws(() => c.payout(), /missing: Budi, Dewi, Eko/);
  assert.equal(c.payouts.length, 0);
  assert.equal(c.currentRound, 1);
});

test('late / missing members are flagged per round', () => {
  const c = make();
  assert.deepEqual(c.missingMembers(), MEMBERS);
  c.contribute('Budi');
  c.contribute('Dewi');
  assert.deepEqual(c.missingMembers(), ['Andi', 'Citra', 'Eko']);
  assert.deepEqual(c.state().missingThisRound, ['Andi', 'Citra', 'Eko']);
  assert.equal(c.hasPaid('Budi'), true);
  assert.equal(c.hasPaid('Andi'), false);
});

test('unknown member and wrong-round contributions are rejected', () => {
  const c = make();
  assert.throws(() => c.contribute('Fajar'), /unknown member/);
  assert.throws(() => c.contribute('Andi', 2), /not open/);
});

test('rotation wraps when rounds exceed member count', () => {
  const c = make({ members: ['Andi', 'Budi'], rounds: 4 });
  assert.deepEqual(c.payoutOrder(), ['Andi', 'Budi', 'Andi', 'Budi']);
});

test('invalid circle definitions are rejected', () => {
  assert.throws(() => make({ members: ['Andi'] }), ArisanError);
  assert.throws(() => make({ members: ['Andi', 'Andi'] }), /unique/);
  assert.throws(() => make({ contribution: 0 }), ArisanError);
  assert.throws(() => make().recipientForRound(6), /out of range/);
});
