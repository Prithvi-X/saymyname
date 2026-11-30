/**
 * Reset the interaction state between ONLY two specific test accounts so they can
 * see each other in Discover (/discover) and re-match during QA testing.
 *
 * Usage (by email):
 *   node scripts/reset-test-pair.mjs alice@ds.study.iitm.ac.in bob@es.study.iitm.ac.in
 *
 * Against an authorized remote dev/staging DB (blocked by default for safety):
 *   DATABASE_URL="postgresql://..." node scripts/reset-test-pair.mjs a@... b@... --allow-remote
 */

import fs from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { PrismaClient } = require('@prisma/client');

function loadEnvFallback() {
  for (const file of ['.env.local', '.env']) {
    if (!fs.existsSync(file)) continue;
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (!m) continue;
      const key = m[1];
      let val = m[2].trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

loadEnvFallback();

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith('--')));
const positional = args.filter((a) => !a.startsWith('--'));

if (flags.has('--help') || positional.length < 2) {
  console.log(`Usage: node scripts/reset-test-pair.mjs <emailA> <emailB> [--allow-remote] [--keep-deleted]`);
  process.exit(positional.length < 2 && !flags.has('--help') ? 1 : 0);
}

const emailA = positional[0].trim().toLowerCase();
const emailB = positional[1].trim().toLowerCase();

if (emailA === emailB) {
  console.error('Error: Provide two distinct test account emails.');
  process.exit(1);
}

const dbUrl = process.env.DATABASE_URL;
if (!dbUrl) {
  console.error('Error: DATABASE_URL is not set.');
  process.exit(1);
}

const parsedDb = new URL(dbUrl);
const isLocal = ['localhost', '127.0.0.1'].includes(parsedDb.hostname.toLowerCase());
if (!isLocal && !flags.has('--allow-remote')) {
  console.error(
    `Refusing to modify non-local database (${parsedDb.hostname}${parsedDb.pathname}) without --allow-remote.`,
  );
  process.exit(1);
}

const prisma = new PrismaClient({ datasources: { db: { url: dbUrl } } });

try {
  const [accA, accB] = await Promise.all([
    prisma.account.findUnique({
      where: { email: emailA },
      include: { eligibility: true, profile: true },
    }),
    prisma.account.findUnique({
      where: { email: emailB },
      include: { eligibility: true, profile: true },
    }),
  ]);

  if (!accA) throw new Error(`Account not found: ${emailA}`);
  if (!accB) throw new Error(`Account not found: ${emailB}`);

  const [lowId, highId] = [accA.id, accB.id].sort();

  const summary = await prisma.$transaction(async (tx) => {
    const delMatches = await tx.match.deleteMany({
      where: { userLowId: lowId, userHighId: highId },
    });
    const delLikes = await tx.like.deleteMany({
      where: {
        OR: [
          { fromAccountId: accA.id, toAccountId: accB.id },
          { fromAccountId: accB.id, toAccountId: accA.id },
        ],
      },
    });
    const delPasses = await tx.pass.deleteMany({
      where: {
        OR: [
          { fromAccountId: accA.id, toAccountId: accB.id },
          { fromAccountId: accB.id, toAccountId: accA.id },
        ],
      },
    });
    const delBlocks = await tx.userBlock.deleteMany({
      where: {
        OR: [
          { blockerId: accA.id, blockedId: accB.id },
          { blockerId: accB.id, blockedId: accA.id },
        ],
      },
    });

    const restoredAccounts = [];
    if (!flags.has('--keep-deleted')) {
      for (const acc of [accA, accB]) {
        if (acc.accountStatus === 'disabled' || acc.deletedAt) {
          await tx.account.update({
            where: { id: acc.id },
            data: { accountStatus: 'active', deletedAt: null },
          });
          if (acc.eligibility?.ageStatus === 'approved' && acc.eligibility?.studentStatus === 'approved') {
            await tx.accountEligibility.update({
              where: { accountId: acc.id },
              data: { discoveryEligible: true },
            });
          }
          if (acc.profile) {
            await tx.profile.update({
              where: { id: acc.profile.id },
              data: { isPaused: false, profileStatus: acc.profile.isPublished ? 'live' : 'draft' },
            });
          }
          restoredAccounts.push(acc.email);
        }
      }
    }

    return {
      database: `${parsedDb.hostname}:${parsedDb.port || 5432}${parsedDb.pathname}`,
      deletedMatches: delMatches.count,
      deletedLikes: delLikes.count,
      deletedPasses: delPasses.count,
      deletedBlocks: delBlocks.count,
      restoredAccounts,
    };
  });

  console.log('Test pair reset cleanly (all other accounts untouched):', JSON.stringify(summary, null, 2));
} finally {
  await prisma.$disconnect();
}
