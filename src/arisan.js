// Pure arisan (ROSCA) rotation / contribution logic.
// No network, no keys: this module is the state machine the on-chain
// demo mirrors, and the spec the future Soroban contract will enforce.

export class ArisanError extends Error {}

export class ArisanCircle {
  /**
   * @param {object} opts
   * @param {string} opts.name            Circle name, e.g. "Arisan RT05"
   * @param {string[]} opts.members       Member names in payout order.
   *                                      Round r (1-based) pays members[r-1];
   *                                      after the last member the circle ends
   *                                      (or wraps if rounds > members).
   * @param {number} opts.contribution    Fixed contribution per member per round (XLM).
   * @param {number} [opts.rounds]        Total rounds; defaults to member count
   *                                      (everyone receives the pot exactly once).
   */
  constructor({ name, members, contribution, rounds }) {
    if (!name) throw new ArisanError('circle name required');
    if (!Array.isArray(members) || members.length < 2)
      throw new ArisanError('need at least 2 members');
    if (new Set(members).size !== members.length)
      throw new ArisanError('member names must be unique');
    if (!(contribution > 0)) throw new ArisanError('contribution must be > 0');
    this.name = name;
    this.members = [...members];
    this.contribution = contribution;
    this.totalRounds = rounds ?? members.length;
    if (this.totalRounds < 1) throw new ArisanError('rounds must be >= 1');
    this.currentRound = 1;
    // paid[round] = Set of member names who contributed that round
    this.paid = new Map();
    // payouts = [{round, recipient, amount}]
    this.payouts = [];
    this.finished = false;
  }

  /** Designated pot recipient for a 1-based round (rotation wraps). */
  recipientForRound(round) {
    if (round < 1 || round > this.totalRounds)
      throw new ArisanError(`round ${round} out of range 1..${this.totalRounds}`);
    return this.members[(round - 1) % this.members.length];
  }

  /** Full payout order for every round of the circle. */
  payoutOrder() {
    return Array.from({ length: this.totalRounds }, (_, i) =>
      this.recipientForRound(i + 1),
    );
  }

  potSize() {
    return this.contribution * this.members.length;
  }

  hasPaid(member, round = this.currentRound) {
    return this.paid.get(round)?.has(member) ?? false;
  }

  /** Members who have NOT yet contributed in a round (late/missing flag). */
  missingMembers(round = this.currentRound) {
    return this.members.filter((m) => !this.hasPaid(m, round));
  }

  isRoundComplete(round = this.currentRound) {
    return this.missingMembers(round).length === 0;
  }

  /**
   * Record a contribution. Rejects unknown members, contributions to a
   * finished circle / wrong round, and double contributions.
   */
  contribute(member, round = this.currentRound) {
    if (this.finished) throw new ArisanError('circle is finished');
    if (!this.members.includes(member))
      throw new ArisanError(`unknown member: ${member}`);
    if (round !== this.currentRound)
      throw new ArisanError(
        `round ${round} is not open (current round is ${this.currentRound})`,
      );
    if (this.hasPaid(member, round))
      throw new ArisanError(`${member} already contributed in round ${round}`);
    if (!this.paid.has(round)) this.paid.set(round, new Set());
    this.paid.get(round).add(member);
    return { member, round, amount: this.contribution, complete: this.isRoundComplete(round) };
  }

  /**
   * Pay the pot to this round's designated recipient.
   * Only allowed once every member has contributed; otherwise throws and
   * names the missing (late) members.
   */
  payout() {
    if (this.finished) throw new ArisanError('circle is finished');
    const missing = this.missingMembers();
    if (missing.length > 0)
      throw new ArisanError(
        `round ${this.currentRound} incomplete; missing: ${missing.join(', ')}`,
      );
    const record = {
      round: this.currentRound,
      recipient: this.recipientForRound(this.currentRound),
      amount: this.potSize(),
    };
    this.payouts.push(record);
    if (this.currentRound >= this.totalRounds) this.finished = true;
    else this.currentRound += 1;
    return record;
  }

  /** Snapshot for display / dashboard. */
  state() {
    return {
      name: this.name,
      members: [...this.members],
      contribution: this.contribution,
      pot: this.potSize(),
      currentRound: this.currentRound,
      totalRounds: this.totalRounds,
      finished: this.finished,
      nextRecipient: this.finished ? null : this.recipientForRound(this.currentRound),
      missingThisRound: this.finished ? [] : this.missingMembers(),
      payouts: [...this.payouts],
    };
  }
}
