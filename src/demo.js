// ArisanChain demo — Stellar TESTNET only. No mainnet, no real funds.
//
// Creates an organizer escrow account + 5 named member accounts, funds them
// with Friendbot (free testnet XLM), then runs 2 full arisan rounds:
// every member contributes a fixed amount to escrow (memo identifies
// circle/round/member), then escrow pays the whole pot to that round's
// designated recipient. Keys are ephemeral: generated in memory, never
// written to disk, never printed. Only public keys + tx hashes are shown.
//
// Run: npm run demo

import { writeFileSync } from 'node:fs';
import {
  Account,
  Keypair,
  TransactionBuilder,
  Operation,
  Asset,
  Memo,
  BASE_FEE,
  Networks,
} from '@stellar/stellar-sdk';
import { ArisanCircle } from './arisan.js';

const HORIZON_URL = 'https://horizon-testnet.stellar.org';
const FRIENDBOT_URL = 'https://friendbot.stellar.org';
const EXPLORER = 'https://stellar.expert/explorer/testnet';
const MEMBERS = ['Andi', 'Budi', 'Citra', 'Dewi', 'Eko'];
const CONTRIBUTION_XLM = 10;
const ROUNDS_TO_RUN = 2;

// Horizon REST via global fetch (Node 18+). The SDK still builds/signs every
// transaction; fetch is used for transport because it honors proxy env vars
// (NODE_USE_ENV_PROXY) that the SDK's axios client does not on some networks.
async function horizon(path, init) {
  const res = await fetch(`${HORIZON_URL}${path}`, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const codes = data?.extras?.result_codes;
    const detail = codes ? JSON.stringify(codes) : data?.detail || data?.title || '';
    throw new Error(`Horizon ${path} HTTP ${res.status} ${detail}`.trim());
  }
  return data;
}
const loadAccountData = (publicKey) => horizon(`/accounts/${publicKey}`);
const circle = new ArisanCircle({
  name: 'ArisanRT05',
  members: MEMBERS,
  contribution: CONTRIBUTION_XLM,
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fundWithFriendbot(publicKey, label) {
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      const res = await fetch(`${FRIENDBOT_URL}/?addr=${encodeURIComponent(publicKey)}`);
      if (res.ok) return;
      const body = await res.text();
      // Friendbot returns 400 if the account already exists / is funded.
      if (body.includes('createAccountAlreadyExist') || body.includes('already')) return;
      throw new Error(`Friendbot HTTP ${res.status}: ${body.slice(0, 200)}`);
    } catch (err) {
      if (attempt === 5) throw new Error(`funding ${label} failed: ${err.message}`);
      await sleep(2000 * attempt);
    }
  }
}

async function pay({ from, toPublicKey, amountXlm, memo }) {
  // Memo text is capped at 28 bytes on Stellar; ours are short by design.
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      const data = await loadAccountData(from.publicKey());
      const account = new Account(from.publicKey(), data.sequence);
      const tx = new TransactionBuilder(account, {
        fee: BASE_FEE,
        networkPassphrase: Networks.TESTNET,
      })
        .addOperation(
          Operation.payment({
            destination: toPublicKey,
            asset: Asset.native(),
            amount: String(amountXlm),
          }),
        )
        .addMemo(Memo.text(memo))
        .setTimeout(60)
        .build();
      tx.sign(from);
      const result = await horizon('/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ tx: tx.toEnvelope().toXDR('base64') }),
      });
      return result.hash;
    } catch (err) {
      const detail = err.message;
      if (attempt === 5) throw new Error(`payment "${memo}" failed: ${detail}`);
      await sleep(2000 * attempt); // e.g. tx_bad_seq: reload account and retry
    }
  }
}

async function balanceXlm(publicKey) {
  const account = await loadAccountData(publicKey);
  const native = account.balances.find((b) => b.asset_type === 'native');
  return Number(native.balance);
}

async function main() {
  console.log('ArisanChain demo — Stellar TESTNET (no real funds)');
  console.log(
    `Circle "${circle.name}": ${MEMBERS.length} members x ${CONTRIBUTION_XLM} XLM/round, ` +
      `pot ${circle.potSize()} XLM, running ${ROUNDS_TO_RUN} rounds\n`,
  );

  // Ephemeral testnet keypairs, in memory only.
  const escrow = Keypair.random();
  const memberKeys = Object.fromEntries(MEMBERS.map((m) => [m, Keypair.random()]));

  console.log('Funding accounts via Friendbot...');
  await fundWithFriendbot(escrow.publicKey(), 'escrow');
  for (const m of MEMBERS) await fundWithFriendbot(memberKeys[m].publicKey(), m);
  console.log(`  escrow (organizer): ${escrow.publicKey()}`);
  for (const m of MEMBERS) console.log(`  ${m.padEnd(6)}: ${memberKeys[m].publicKey()}`);
  console.log('');

  const ledger = []; // {round, kind, from, to, amount, memo, hash}

  for (let r = 0; r < ROUNDS_TO_RUN; r++) {
    const round = circle.currentRound;
    const recipient = circle.recipientForRound(round);
    console.log(`--- Round ${round}: pot goes to ${recipient} ---`);

    for (const member of MEMBERS) {
      const memo = `${circle.name}:R${round}:${member}`; // <= 28 bytes
      const hash = await pay({
        from: memberKeys[member],
        toPublicKey: escrow.publicKey(),
        amountXlm: CONTRIBUTION_XLM,
        memo,
      });
      circle.contribute(member); // logic layer must agree with the chain
      ledger.push({ round, kind: 'contribute', from: member, to: 'escrow', amount: CONTRIBUTION_XLM, memo, hash });
      console.log(`  ${member.padEnd(6)} -> escrow   ${CONTRIBUTION_XLM} XLM  ${EXPLORER}/tx/${hash}`);
    }

    if (!circle.isRoundComplete()) {
      throw new Error(`round ${round} incomplete, missing: ${circle.missingMembers().join(', ')}`);
    }
    const payout = circle.payout();
    const memo = `${circle.name}:R${round}:POT:${recipient}`;
    const hash = await pay({
      from: escrow,
      toPublicKey: memberKeys[recipient].publicKey(),
      amountXlm: payout.amount,
      memo,
    });
    ledger.push({ round, kind: 'payout', from: 'escrow', to: recipient, amount: payout.amount, memo, hash });
    console.log(`  escrow -> ${recipient.padEnd(6)} ${payout.amount} XLM  ${EXPLORER}/tx/${hash}\n`);
  }

  // Ledger table
  console.log('Ledger');
  console.log('round | kind       | from   | to     | amount XLM | memo                  | tx hash');
  console.log('------+------------+--------+--------+------------+-----------------------+------------------');
  for (const e of ledger) {
    console.log(
      `${String(e.round).padEnd(5)} | ${e.kind.padEnd(10)} | ${e.from.padEnd(6)} | ${e.to.padEnd(6)} | ` +
        `${String(e.amount).padEnd(10)} | ${e.memo.padEnd(21)} | ${e.hash}`,
    );
  }

  console.log('\nFinal testnet balances (XLM, includes Friendbot funding minus fees):');
  console.log(`  escrow: ${(await balanceXlm(escrow.publicKey())).toFixed(7)}`);
  for (const m of MEMBERS) {
    console.log(`  ${m.padEnd(6)}: ${(await balanceXlm(memberKeys[m].publicKey())).toFixed(7)}`);
  }
  console.log(`\nDone: ${ROUNDS_TO_RUN} rounds, ${ledger.length} transactions, all on Stellar testnet.`);

  // Persist public evidence only (public keys, hashes, amounts). No secrets.
  const stamp = new Date().toISOString().slice(0, 10).replaceAll('-', '');
  const file = new URL(`../DEMO-RUN-${stamp}.md`, import.meta.url);
  const lines = [
    `# ArisanChain demo run — ${new Date().toISOString()}`,
    '',
    'Stellar **testnet** only. Accounts were generated ephemerally for this run',
    'and funded by Friendbot; secret keys were never written to disk.',
    '',
    `- Circle: ${circle.name}, ${MEMBERS.length} members (${MEMBERS.join(', ')})`,
    `- Contribution: ${CONTRIBUTION_XLM} XLM/member/round, pot ${circle.potSize()} XLM`,
    `- Rounds run: ${ROUNDS_TO_RUN} (recipients: ${circle.payouts.map((p) => `R${p.round}=${p.recipient}`).join(', ')})`,
    `- Transactions: ${ledger.length}`,
    '',
    '## Accounts (public keys only)',
    '',
    `- escrow (organizer): \`${escrow.publicKey()}\` — ${EXPLORER}/account/${escrow.publicKey()}`,
    ...MEMBERS.map(
      (m) => `- ${m}: \`${memberKeys[m].publicKey()}\` — ${EXPLORER}/account/${memberKeys[m].publicKey()}`,
    ),
    '',
    '## Transactions',
    '',
    '| round | kind | from | to | amount XLM | memo | tx |',
    '|---|---|---|---|---|---|---|',
    ...ledger.map(
      (e) =>
        `| ${e.round} | ${e.kind} | ${e.from} | ${e.to} | ${e.amount} | \`${e.memo}\` | [${e.hash.slice(0, 12)}…](${EXPLORER}/tx/${e.hash}) |`,
    ),
    '',
    'Full hashes:',
    '',
    ...ledger.map((e) => `- R${e.round} ${e.kind} ${e.from}->${e.to}: \`${e.hash}\``),
    '',
  ];
  writeFileSync(file, lines.join('\n'));
  console.log(`Evidence saved to DEMO-RUN-${stamp}.md`);
}

main().catch((err) => {
  console.error(`\nDEMO FAILED: ${err.message}`);
  process.exit(1);
});
