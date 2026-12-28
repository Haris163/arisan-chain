# ArisanChain

**Transparent rotating savings circles (arisan / ROSCA) on Stellar.**

An arisan is how millions of Indonesians save: a circle of friends, family, or
neighbors each contributes a fixed amount every round, and each round one
member takes the whole pot, rotating until everyone has received it once.
Today the records live in one organizer's notebook — and the #1 failure mode
is the organizer disappearing or the book being disputed.

ArisanChain moves the book on-chain: every contribution and every payout is a
public Stellar transaction with a memo naming the circle, round, and member,
so any member can audit the circle at any time instead of trusting one person.

**Who it's for:** Indonesian arisan circles (office, family, neighborhood)
whose organizer wants a record nobody can quietly edit, and members who want
proof they paid and proof of when their turn comes.

## How to run (one command)

Requires Node.js 18+. No keys, no funds, no setup — the demo creates fresh
Stellar **testnet** accounts and funds them for free via Friendbot.

```bash
npm install
npm run demo
```

That runs 2 full rounds with 5 named members (Andi, Budi, Citra, Dewi, Eko):
each contributes 10 testnet XLM to the organizer escrow account
(memo `ArisanRT05:R<round>:<member>`), then escrow pays the 50 XLM pot to that
round's designated recipient (memo `ArisanRT05:R<round>:POT:<recipient>`).
It prints a ledger table, every transaction hash with a testnet explorer link,
final balances, and saves the public evidence to `DEMO-RUN-<date>.md`.

Unit tests for the rotation/contribution logic (no network needed):

```bash
npm test
```

Dashboard (circle state, members, round, contributions, payout rotation,
late markers, testnet proof links):

```bash
npm run dashboard
# open http://localhost:4173
```

The dashboard's member/round view is a local simulation of the same state
machine; its proof section renders `dashboard/proof.json`, which is filled
from a successful demo run. Current proof status is recorded honestly in
`TESTNET-PROOF.md`.

## How it works

- `src/arisan.js` — pure state machine, no network: payout-order rotation,
  double-contribution rejection, a round completes only when every member has
  paid, late/missing members are named, early payout is refused.
- `src/demo.js` — mirrors that state machine on Stellar testnet with classic
  payments via `@stellar/stellar-sdk`: Friendbot-funded escrow + member
  accounts, contribution payments in, pot payment out, memos as the audit trail.
- `test/arisan.test.js` — `node:test` suite covering rotation, double-pay
  rejection, round completion, and late-member flagging.

## What's testnet / mocked — honestly

- **Everything here is Stellar testnet.** The XLM is Friendbot play money with
  no value. Nothing touches mainnet or real funds.
- **There is no smart contract yet.** The escrow is a classic Stellar account
  operated by the demo script, so today you still trust whoever holds the
  escrow key to pay the pot out. The contribution/payout *records* are already
  public and unforgeable, but enforcement is not yet trustless.
- **Next step: a Soroban contract** that holds the pot and releases it only to
  the round's designated recipient once all contributions are in (or flags
  late members after a deadline), making the organizer unable to run off with
  the money. The pure-logic module above is the spec that contract will enforce.
- Accounts are ephemeral per demo run (keys generated in memory, never saved).
  A real product needs persistent member accounts / wallet connect (e.g.
  Freighter), a dashboard, and round deadlines with late-payment rules.
- Amounts are in XLM for the demo; a rupiah-denominated issued asset is a
  planned demo improvement.

## Hackathon context

Built for **Stellar Hacks: Full Orbit** (DoraHacks). Submission deadline
**30 Dec 2026, 03:00 WIB**; top 10 entries are paid **$400–$3,000 in XLM**
(1st $3,000, 2nd $2,000, 3rd $1,250, 4th $1,000, 5th $750, 6th–10th $400).
Testnet work is explicitly allowed, and contract IDs or transaction hashes are
accepted as proof of on-chain work. Judging: working product 30, innovation 25,
market fit 25, code quality 20.

**AI assistance disclosure:** this project was built with AI coding assistance
(Muse), directed and reviewed by the human entrant. What runs is what is
claimed above; unfinished parts are listed in the section before this one.
