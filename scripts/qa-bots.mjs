/**
 * SayMyName.in — Isolated 50-Bot Live & Local QA Swarm CLI
 *
 * SAFETY & ETHICS INVARIANTS:
 * - Every bot uses the unmistakable synthetic prefix: qa.bot.XX@<track>.study.iitm.ac.in
 * - NEVER weakens OTP, auth, or production security.
 * - Uses ONLY locally generated stylized PNG avatar cards (zero real/scraped photos).
 * - Purge STRICTLY refuses any email not matching /^qa\.bot\.\d+@(ds|es|ae|mg)\.study\.iitm\.ac\.in$/i
 * - Reads secrets (DATABASE_URL, GEMINI_API_KEY, SMN_REVIEWER_KEY) strictly from env / .env.local.
 *
 * Commands:
 *   node scripts/qa-bots.mjs seed [--count 50] [--allow-remote] [--api-url https://...]
 *   node scripts/qa-bots.mjs act  [--target you@ds.study.iitm.ac.in] [--actions likes,matches,chat,swarm] [--loop] [--api-url https://...]
 *   node scripts/qa-bots.mjs list [--allow-remote]
 *   node scripts/qa-bots.mjs purge [--dry-run] [--allow-remote] [--confirm-purge] [--via-api] [--api-url https://...]
 *
 * Optional env vars:
 *   GEMINI_API_KEY      Enable natural persona-driven AI chat replies via Gemini API
 *   GEMINI_MODEL        Override Gemini model (default: gemini-2.0-flash)
 *   SMN_API_URL         Target API base URL (default: API_BACKEND_URL or http://127.0.0.1:4000)
 *   SMN_REVIEWER_KEY    Required only for --via-api purge via ReviewerGuard
 *   QA_BOT_PASSWORD     Optional fixed password for seeded bots (otherwise generated per run in manifest)
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { PrismaClient } = require('@prisma/client');

const BOT_EMAIL_RE = /^qa\.bot\.(\d+)@(ds|es|ae|mg)\.study\.iitm\.ac\.in$/i;
const MANIFEST_PATH = path.resolve(process.cwd(), 'scripts/.qa-bots.manifest.json');
const ASSET_DIR = path.resolve(process.cwd(), 'scripts/.qa-bots-assets');
const PURGE_CONFIRM_PHRASE = 'DELETE ALL USER DATA';

// ---------------------------------------------------------------------------
// Env loader (does not overwrite explicit shell env vars)
// ---------------------------------------------------------------------------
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
      if (!process.env[key]) process.env[key] = val;
    }
  }
}

loadEnvFallback();

// ---------------------------------------------------------------------------
// CLI arg parser
// ---------------------------------------------------------------------------
function parseArgs(argv) {
  const command = argv[0] && !argv[0].startsWith('--') ? argv[0] : 'help';
  const flags = new Set();
  const opts = {};
  for (let i = command === 'help' ? 0 : 1; i < argv.length; i++) {
    const token = argv[i];
    if (!token.startsWith('--')) continue;
    const eqIdx = token.indexOf('=');
    if (eqIdx !== -1) {
      opts[token.slice(2, eqIdx)] = token.slice(eqIdx + 1);
    } else if (argv[i + 1] && !argv[i + 1].startsWith('--')) {
      opts[token.slice(2)] = argv[++i];
    } else {
      flags.add(token.slice(2));
    }
  }
  return { command, flags, opts };
}

function getApiBase(opts) {
  const raw = opts['api-url'] || process.env.SMN_API_URL || process.env.API_BACKEND_URL || 'http://127.0.0.1:4000';
  const clean = raw.replace(/\/+$/, '');
  if (clean.endsWith('/api/v1')) return clean;
  if (clean.endsWith('/v1')) return `${clean.slice(0, -3)}/api/v1`;
  return `${clean}/api/v1`;
}

function assertDbSafety(flags, opts = {}) {
  const dbUrl = opts['db-url'] || process.env.DATABASE_URL;
  if (!dbUrl) {
    console.error('Error: DATABASE_URL is not set.');
    process.exit(1);
  }
  const parsed = new URL(dbUrl);
  const isLocal = ['localhost', '127.0.0.1'].includes(parsed.hostname.toLowerCase());
  if (!isLocal && !flags.has('allow-remote')) {
    console.error(
      `Refusing to touch non-local database (${parsed.hostname}${parsed.pathname}) without --allow-remote.`,
    );
    process.exit(1);
  }
  if (isLocal && flags.has('allow-remote') && !flags.has('allow-local')) {
    console.error(
      `Error: --allow-remote was passed, but DATABASE_URL is still pointing to local (${parsed.hostname}:${parsed.port || 5432}) from .env.local!\n` +
        `Set DATABASE_URL to your live Supabase URL (or pass --db-url "postgresql://...") before running.`,
    );
    process.exit(1);
  }
  return { dbUrl, isLocal, hostname: parsed.hostname };
}

// ---------------------------------------------------------------------------
// Password hashing (matches services/api CryptoService PBKDF2-SHA512 format)
// ---------------------------------------------------------------------------
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
  return `pbkdf2$100000$${salt}$${derived}`;
}

// ---------------------------------------------------------------------------
// Pure-Node PNG generator (zero external dependencies, stylized Pixel Signal card)
// ---------------------------------------------------------------------------
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function generateAvatarPng(seedStr, width = 360, height = 450) {
  const hash = crypto.createHash('sha256').update(seedStr).digest();
  const palettes = [
    ['#0B0D10', '#1677F2', '#35C8F4'],
    ['#0B0D10', '#8580C4', '#F2789F'],
    ['#12161B', '#6BB5FF', '#35C8F4'],
    ['#0B0D10', '#E18A62', '#F2789F'],
    ['#12161B', '#1677F2', '#8580C4'],
    ['#0B0D10', '#77C5A1', '#35C8F4'],
  ];
  const pal = palettes[hash[0] % palettes.length];
  const bg = hexToRgb(pal[0]);
  const c1 = hexToRgb(pal[1]);
  const c2 = hexToRgb(pal[2]);

  const cell = 30;
  const cols = Math.floor(width / cell);
  const rows = Math.floor(height / cell);
  const raw = Buffer.alloc((width * 3 + 1) * height);

  for (let y = 0; y < height; y++) {
    const rowStart = y * (width * 3 + 1);
    raw[rowStart] = 0; // no filter
    const gy = Math.floor(y / cell);
    for (let x = 0; x < width; x++) {
      const gx = Math.floor(x / cell);
      const symX = gx < cols / 2 ? gx : cols - 1 - gx;
      const bitIdx = (gy * 6 + symX) % 32;
      const active = ((hash[Math.floor(bitIdx / 8) + 1] >> (bitIdx % 8)) & 1) === 1;
      const isCenter = gy >= 4 && gy <= 10 && symX >= 2;
      const px = rowStart + 1 + x * 3;
      const distY = y / height;

      let r = bg[0] + Math.round(distY * 14);
      let g = bg[1] + Math.round(distY * 18);
      let b = bg[2] + Math.round(distY * 26);

      if (active && isCenter) {
        const mix = (gx + gy) % 3 === 0 ? c2 : c1;
        // subtle grid padding inside cell
        const inPad = x % cell >= 2 && x % cell < cell - 2 && y % cell >= 2 && y % cell < cell - 2;
        if (inPad) {
          r = mix[0];
          g = mix[1];
          b = mix[2];
        }
      } else if (active && gy >= 1 && gy <= rows - 2 && ((gx + gy) % 5 === 0)) {
        r = Math.round(bg[0] * 0.65 + c1[0] * 0.35);
        g = Math.round(bg[1] * 0.65 + c1[1] * 0.35);
        b = Math.round(bg[2] * 0.65 + c1[2] * 0.35);
      }

      raw[px] = Math.min(255, r);
      raw[px + 1] = Math.min(255, g);
      raw[px + 2] = Math.min(255, b);
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib.deflateSync(raw, { level: 6 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------
// Diverse 50-bot synthetic catalog (all 4 approved IITM BS tracks)
// ---------------------------------------------------------------------------
const TRACKS = [
  { code: 'data_science_applications', domain: 'ds', label: 'BS Data Science and Applications' },
  { code: 'electronic_systems', domain: 'es', label: 'BS Electronic Systems' },
  { code: 'aeronautics_space', domain: 'ae', label: 'BS Aeronautics and Space Technology' },
  { code: 'management_data_science', domain: 'mg', label: 'BS Management and Data Science' },
];

const FIRST_NAMES_WOMAN = [
  'Aanya', 'Meera', 'Kavya', 'Diya', 'Ananya', 'Riya', 'Ishita', 'Saanvi', 'Tanvi', 'Nandini',
  'Shruti', 'Aditi', 'Pooja', 'Sneha', 'Neha', 'Krithi', 'Bhavna', 'Tara', 'Maya', 'Zoya',
  'Rhea', 'Ira', 'Devika', 'Nidhi',
];
const FIRST_NAMES_MAN = [
  'Aarav', 'Rohan', 'Vihaan', 'Karthik', 'Arjun', 'Siddharth', 'Kabir', 'Ishaan', 'Pranav', 'Dhruv',
  'Rahul', 'Vikram', 'Nikhil', 'Advaith', 'Samarth', 'Kunal', 'Manav', 'Varun', 'Dev', 'Harsh',
  'Yash', 'Raghav', 'Omkar', 'Tejas',
];
const FIRST_NAMES_NB = ['Sam', 'Kai'];
const LAST_NAMES = [
  'Nair', 'Iyer', 'Menon', 'Sharma', 'Patel', 'Reddy', 'Rao', 'Kulkarni', 'Verma', 'Das',
  'Gupta', 'Pillai', 'Joshi', 'Banerjee', 'Deshmukh', 'Krishnan', 'Kapoor', 'Sinha', 'Chatterjee', 'Bhat',
];
const CITIES = [
  ['Chennai', 'Tamil Nadu'],
  ['Bengaluru', 'Karnataka'],
  ['Mumbai', 'Maharashtra'],
  ['New Delhi', 'Delhi'],
  ['Hyderabad', 'Telangana'],
  ['Pune', 'Maharashtra'],
  ['Kolkata', 'West Bengal'],
  ['Kochi', 'Kerala'],
  ['Jaipur', 'Rajasthan'],
  ['Ahmedabad', 'Gujarat'],
  ['Coimbatore', 'Tamil Nadu'],
  ['Chandigarh', 'Chandigarh'],
  ['Lucknow', 'Uttar Pradesh'],
  ['Indore', 'Madhya Pradesh'],
  ['Bhubaneswar', 'Odisha'],
];
const LEVELS = ['Foundation', 'Diploma in Programming', 'Diploma in Data Science', 'BSc', 'BS'];
const INTENTIONS = ['Long-term connection', 'Open to long-term', 'Seeing where it goes', 'Serious relationship'];
const INTEREST_POOL = [
  'Machine Learning', 'Coffee', 'Indie Music', 'Photography', 'Hiking', 'Chess',
  'Reading', 'Badminton', 'Cinema', 'Running', 'Cooking', 'Podcasts', 'Travel',
  'Arduino', 'Spaceflight', 'Open Source', 'Sketching', 'Cycling', 'Stand-up Comedy',
];
const PROMPTS = [
  'What course from the BS degree surprised you most?',
  'A Sunday well spent looks like...',
  'The quickest way to win me over is...',
  'Something I am quietly obsessing over right now...',
];
const PROMPT_ANSWERS = [
  'Linear algebra finally clicked at 1 AM with way too much filter coffee.',
  'Slow morning run, South Indian breakfast, and zero notification badges.',
  'Good playlist recommendations and honest conversations about half-finished projects.',
  'Building tiny side projects I actually finish and late-night sci-fi movies.',
  'Debugging circuits by day and baking questionable sourdough on weekends.',
  'Planning a solo train trip across the Western Ghats before finals.',
];

function buildBotPersona(index) {
  const num = String(index + 1).padStart(2, '0');
  const track = TRACKS[index % TRACKS.length];
  const email = `qa.bot.${num}@${track.domain}.study.iitm.ac.in`;

  let gender = 'MAN';
  let firstName = FIRST_NAMES_MAN[index % FIRST_NAMES_MAN.length];
  let pronouns = 'he/him';
  if (index < 24) {
    gender = 'WOMAN';
    firstName = FIRST_NAMES_WOMAN[index % FIRST_NAMES_WOMAN.length];
    pronouns = 'she/her';
  } else if (index >= 48) {
    gender = 'NON_BINARY';
    firstName = FIRST_NAMES_NB[(index - 48) % FIRST_NAMES_NB.length];
    pronouns = 'they/them';
  } else {
    gender = 'MAN';
    firstName = FIRST_NAMES_MAN[(index - 24) % FIRST_NAMES_MAN.length];
    pronouns = 'he/him';
  }

  const lastName = LAST_NAMES[(index * 7 + 3) % LAST_NAMES.length];
  const [city, state] = CITIES[(index * 5) % CITIES.length];
  const age = 18 + ((index * 3) % 12); // 18..29
  const dobYear = new Date().getUTCFullYear() - age;
  const dobMonth = String((index % 12) + 1).padStart(2, '0');
  const dobDay = String(((index * 5) % 27) + 1).padStart(2, '0');
  const dateOfBirth = `${dobYear}-${dobMonth}-${dobDay}`;

  const interests = [
    INTEREST_POOL[index % INTEREST_POOL.length],
    INTEREST_POOL[(index + 4) % INTEREST_POOL.length],
    INTEREST_POOL[(index + 9) % INTEREST_POOL.length],
    INTEREST_POOL[(index + 13) % INTEREST_POOL.length],
  ];

  const isPaused = index === 45 || index === 46;
  const isDraft = index === 47;
  const minAge = 18 + (index % 4);
  const maxAge = Math.min(35, Math.max(minAge + 5, 24 + (index % 7)));
  const allowedProgrammes =
    index % 3 === 0
      ? [track.code]
      : index % 3 === 1
        ? [track.code, TRACKS[(index + 1) % 4].code]
        : TRACKS.map((t) => t.code);

  const interestedIn =
    index % 5 === 0
      ? ['WOMAN', 'MAN', 'NON_BINARY']
      : gender === 'WOMAN'
        ? ['MAN']
        : gender === 'MAN'
          ? ['WOMAN']
          : ['WOMAN', 'MAN', 'NON_BINARY'];

  return {
    num,
    email,
    displayName: `${firstName} ${lastName}`,
    track: track.code,
    trackLabel: track.label,
    level: LEVELS[index % LEVELS.length],
    gender,
    pronouns,
    city,
    state,
    age,
    dateOfBirth,
    ageDisplayMode: index % 7 === 0 ? 'hidden' : 'show_calculated_age',
    intention: INTENTIONS[index % INTENTIONS.length],
    bio: `[QA Synthetic] ${track.label} learner in ${city}. Into ${interests[0].toLowerCase()}, ${interests[1].toLowerCase()}, and thoughtful conversations.`,
    interests,
    promptAnswers: [
      { promptText: PROMPTS[index % PROMPTS.length], answerText: PROMPT_ANSWERS[index % PROMPT_ANSWERS.length] },
      { promptText: PROMPTS[(index + 2) % PROMPTS.length], answerText: PROMPT_ANSWERS[(index + 3) % PROMPT_ANSWERS.length] },
    ],
    preferences: {
      minAge,
      maxAge,
      allowedProgrammes,
      maxDistanceKm: 150 + (index % 6) * 200,
      showInDiscovery: !isPaused,
      interestedIn,
      strictIntentionFilter: index % 6 === 0,
    },
    isPaused,
    isDraft,
  };
}

// ---------------------------------------------------------------------------
// Manifest helpers
// ---------------------------------------------------------------------------
function loadManifest() {
  if (!fs.existsSync(MANIFEST_PATH)) return { bots: [] };
  return JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
}

function saveManifest(manifest) {
  fs.mkdirSync(path.dirname(MANIFEST_PATH), { recursive: true });
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2), 'utf8');
}

// ---------------------------------------------------------------------------
// API helpers
// ---------------------------------------------------------------------------
async function apiFetch(base, route, { method = 'GET', token, body, headers = {}, retries429 = 4 } = {}) {
  for (let attempt = 0; attempt <= retries429; attempt++) {
    const res = await fetch(`${base}${route}`, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = { raw: text };
    }
    if (res.status === 429 && attempt < retries429) {
      const retryAfter = Number(res.headers.get('retry-after'));
      const waitSec = Number.isFinite(retryAfter) && retryAfter > 0 ? Math.min(180, retryAfter + 2) : 65;
      console.log(`  [rate-limit] 429 on ${method} ${route}; waiting ${waitSec}s before retrying...`);
      await new Promise((r) => setTimeout(r, waitSec * 1000));
      continue;
    }
    if (!res.ok) {
      const err = new Error(`${method} ${route} -> ${res.status}: ${json?.message || text}`);
      err.status = res.status;
      err.body = json;
      throw err;
    }
    return json;
  }
}

async function loginBot(apiBase, bot, { spacingMs = 3200 } = {}) {
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await apiFetch(apiBase, '/identity/login', {
        method: 'POST',
        body: { email: bot.email, password: bot.password },
      });
      if (spacingMs > 0) await new Promise((r) => setTimeout(r, spacingMs));
      return res?.accessToken || res?.tokens?.accessToken || null;
    } catch (err) {
      if (err.status === 429 && attempt < 3) {
        const waitSec = 65;
        console.log(`  [rate-limit] Hit 429 on login; waiting ${waitSec}s before retrying...`);
        await new Promise((r) => setTimeout(r, waitSec * 1000));
        continue;
      }
      throw err;
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Gemini reply generator (with clean fallback to scripted persona replies)
// ---------------------------------------------------------------------------
function scriptedReply(bot, incomingText) {
  const lower = (incomingText || '').toLowerCase();
  if (lower.includes('hi') || lower.includes('hey') || lower.includes('hello')) {
    return `Hey! Always nice meeting another BS student. How's your term going over there?`;
  }
  if (lower.includes('city') || lower.includes('where')) {
    return `I'm based in ${bot.city}, ${bot.state} — mostly studying from cafes when the Wi-Fi behaves.`;
  }
  if (lower.includes('course') || lower.includes('study') || lower.includes('exam') || lower.includes('iitm')) {
    return `Doing ${bot.level} in ${bot.trackLabel}. Assignments keep sneaking up, but it's fun overall!`;
  }
  return `That's a fun take! Also I'm curious — between ${bot.interests[0].toLowerCase()} and ${bot.interests[1].toLowerCase()}, which one would you pick for a weekend?`;
}

async function generateChatReply(bot, historyMessages) {
  const apiKey = process.env.GEMINI_API_KEY;
  const lastIncoming = [...historyMessages].reverse().find((m) => m.isIncoming)?.bodyText || '';
  if (!apiKey) return scriptedReply(bot, lastIncoming);

  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
  const transcript = historyMessages
    .slice(-8)
    .map((m) => `${m.isIncoming ? 'Them' : 'You'}: ${m.bodyText}`)
    .join('\n');

  const prompt = [
    `You are playing ${bot.displayName}, a synthetic QA test persona on SayMyName (a dating app for 18+ IIT Madras non-campus BS students).`,
    `Track: ${bot.trackLabel} (${bot.level}). City: ${bot.city}, ${bot.state}. Interests: ${bot.interests.join(', ')}.`,
    `Keep your reply natural, warm, concise (1-2 short sentences), respectful, and safe. Never ask for personal contact info, OTPs, or money.`,
    `Conversation so far:\n${transcript}\n\nReply as ${bot.displayName}:`,
  ].join('\n');

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { maxOutputTokens: 120, temperature: 0.8 },
        }),
      },
    );
    if (!res.ok) return scriptedReply(bot, lastIncoming);
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    return text ? text.slice(0, 480) : scriptedReply(bot, lastIncoming);
  } catch {
    return scriptedReply(bot, lastIncoming);
  }
}

// ---------------------------------------------------------------------------
// Command: SEED
// ---------------------------------------------------------------------------
async function cmdSeed(flags, opts) {
  const { dbUrl, hostname } = assertDbSafety(flags, opts);
  const count = Math.max(1, Math.min(50, Number(opts.count || 50)));
  const apiBase = getApiBase(opts);
  const prisma = new PrismaClient({ datasources: { db: { url: dbUrl } } });
  const sharedPassword = process.env.QA_BOT_PASSWORD || `QaBot!${crypto.randomBytes(9).toString('base64url')}`;

  fs.mkdirSync(ASSET_DIR, { recursive: true });
  console.log(`Seeding ${count} synthetic QA bots against DB=${hostname} & API=${apiBase}...`);

  const manifest = loadManifest();
  const byEmail = new Map(manifest.bots.map((b) => [b.email, b]));
  let created = 0;
  let updated = 0;
  let photosUploaded = 0;

  try {
    for (let i = 0; i < count; i++) {
      const persona = buildBotPersona(i);
      const pwHash = hashPassword(sharedPassword);

      // 1. Upsert verified synthetic Account + AccountEligibility via Prisma (exact schema fields)
      const now = new Date();
      const pathwayCode = persona.level.toLowerCase().includes('foundation')
        ? 'foundation'
        : persona.level.toLowerCase().includes('diploma')
          ? 'diploma'
          : 'degree';
      let account = await prisma.account.findUnique({ where: { email: persona.email } });
      if (!account) {
        account = await prisma.account.create({
          data: {
            authSubject: `qa-bot:${persona.email}`,
            email: persona.email,
            displayName: persona.displayName,
            passwordHash: pwHash,
            emailVerifiedAt: now,
            emailVerificationMethod: 'qa_bot_seeder',
            accountStatus: 'active',
            eligibility: {
              create: {
                ageStatus: 'approved',
                studentStatus: 'approved',
                programmeFamily: persona.track,
                pathwayCode,
                dateOfBirth: new Date(`${persona.dateOfBirth}T00:00:00.000Z`),
                dobSource: 'USER_DECLARED_DOB',
                discoveryEligible: true,
                ageVerifiedAt: now,
                studentVerifiedAt: now,
                verifiedAt: now,
                verifiedBy: 'qa_bot_seeder',
              },
            },
          },
        });
        created++;
      } else {
        await prisma.account.update({
          where: { id: account.id },
          data: {
            passwordHash: pwHash,
            displayName: persona.displayName,
            emailVerifiedAt: now,
            accountStatus: 'active',
          },
        });
        await prisma.accountEligibility.upsert({
          where: { accountId: account.id },
          update: {
            ageStatus: 'approved',
            studentStatus: 'approved',
            programmeFamily: persona.track,
            pathwayCode,
            dateOfBirth: new Date(`${persona.dateOfBirth}T00:00:00.000Z`),
            dobSource: 'USER_DECLARED_DOB',
            discoveryEligible: true,
            ageVerifiedAt: now,
            studentVerifiedAt: now,
            verifiedAt: now,
            verifiedBy: 'qa_bot_seeder',
          },
          create: {
            accountId: account.id,
            ageStatus: 'approved',
            studentStatus: 'approved',
            programmeFamily: persona.track,
            pathwayCode,
            dateOfBirth: new Date(`${persona.dateOfBirth}T00:00:00.000Z`),
            dobSource: 'USER_DECLARED_DOB',
            discoveryEligible: true,
            ageVerifiedAt: now,
            studentVerifiedAt: now,
            verifiedAt: now,
            verifiedBy: 'qa_bot_seeder',
          },
        });
        updated++;
      }

      // 2. Drive real API endpoints for profile, preferences, photo upload, and publish
      let token = null;
      try {
        token = await loginBot(apiBase, { email: persona.email, password: sharedPassword });
      } catch (err) {
        console.warn(`  [${persona.num}] API login failed (${err.message}); skipping HTTP profile setup.`);
      }

      if (token) {
        await apiFetch(apiBase, '/profiles/me', {
          method: 'PUT',
          token,
          body: {
            displayName: persona.displayName,
            bio: persona.bio,
            termOrYear: persona.level,
            locationCity: persona.city,
            locationState: persona.state,
            intention: persona.intention,
            ageDisplayMode: persona.ageDisplayMode,
            gender: persona.gender,
            showGenderOnProfile: true,
            pronouns: persona.pronouns,
            showPronounsOnProfile: true,
            interests: persona.interests,
            promptAnswers: persona.promptAnswers,
          },
        });

        await apiFetch(apiBase, '/profiles/me/preferences', {
          method: 'PUT',
          token,
          body: persona.preferences,
        });

        // Upload stylized PNG avatar through real presign -> R2 PUT -> register flow (skip if already has one)
        if (!persona.isDraft) {
          const existingPhotos = await prisma.profilePhoto.count({
            where: { profile: { accountId: account.id }, deletedAt: null },
          });
          if (existingPhotos === 0) {
            try {
              const png = generateAvatarPng(persona.email);
              const filename = `qa-bot-${persona.num}.png`;
              fs.writeFileSync(path.join(ASSET_DIR, filename), png);

              const presign = await apiFetch(apiBase, '/profiles/me/photos/presign', {
                method: 'POST',
                token,
                body: { filename, mimeType: 'image/png', fileSizeBytes: png.length },
              });

              if (presign?.uploadUrl && presign?.s3Key) {
                const putRes = await fetch(presign.uploadUrl, {
                  method: 'PUT',
                  headers: { 'Content-Type': 'image/png' },
                  body: png,
                });
                if (putRes.ok) {
                  await apiFetch(apiBase, '/profiles/me/photos', {
                    method: 'POST',
                    token,
                    body: {
                      s3Key: presign.s3Key,
                      mimeType: 'image/png',
                      displayOrder: 0,
                      isPrimary: true,
                      widthPx: 360,
                      heightPx: 450,
                      fileSizeBytes: png.length,
                    },
                  });
                  photosUploaded++;
                }
              }
            } catch (photoErr) {
              console.warn(`  [${persona.num}] Photo upload skipped: ${photoErr.message}`);
            }
          }

          await apiFetch(apiBase, '/profiles/me/publish', {
            method: 'POST',
            token,
            body: { isPublished: true, acceptGuidelinesConsent: true, consentVersion: 'v1.0' },
          });
        }
      }

      byEmail.set(persona.email, {
        ...persona,
        accountId: account.id,
        password: sharedPassword,
        accessToken: token || undefined,
        seededAt: new Date().toISOString(),
      });

      if ((i + 1) % 10 === 0 || i + 1 === count) {
        console.log(`  Progress: ${i + 1}/${count} bots ready`);
      }
    }

    saveManifest({
      updatedAt: new Date().toISOString(),
      apiBase,
      bots: [...byEmail.values()],
    });
    console.log(
      `Done! Created: ${created}, Updated: ${updated}, Photos uploaded: ${photosUploaded}. Manifest saved to scripts/.qa-bots.manifest.json`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

// ---------------------------------------------------------------------------
// Command: ACT (likes, matches, chat replies with optional Gemini, swarm)
// ---------------------------------------------------------------------------
async function cmdAct(flags, opts) {
  const apiBase = getApiBase(opts);
  const manifest = loadManifest();
  if (manifest.bots.length === 0) {
    console.error('No bots found in scripts/.qa-bots.manifest.json. Run "seed" first.');
    process.exit(1);
  }

  const targetEmail = (opts.target || '').trim().toLowerCase();
  const actions = new Set((opts.actions || 'likes,matches,chat,swarm').split(',').map((s) => s.trim().toLowerCase()));
  const loop = flags.has('loop');
  const intervalMs = Math.max(4000, Number(opts['interval-ms'] || 10000));
  const hasGemini = Boolean(process.env.GEMINI_API_KEY);
  console.log(
    `Running QA bot actions [${[...actions].join(', ')}] on ${apiBase} | bots=${manifest.bots.length} | gemini=${hasGemini ? 'ON' : 'scripted fallback'} | loop=${loop}`,
  );

  // Cache tokens per bot (reuse seeded accessToken when present to avoid login burst)
  const tokens = new Map();
  for (const bot of manifest.bots) {
    if (bot.accessToken) tokens.set(bot.email, bot.accessToken);
  }
  async function getToken(bot, forceRefresh = false) {
    if (!forceRefresh && tokens.has(bot.email)) return tokens.get(bot.email);
    const t = await loginBot(apiBase, bot);
    if (t) tokens.set(bot.email, t);
    return t;
  }

  // Wrapper that auto-re-logs in once on 401 (expired JWT)
  async function botFetch(bot, route, optsObj = {}) {
    let token = await getToken(bot, false);
    try {
      return await apiFetch(apiBase, route, { ...optsObj, token });
    } catch (err) {
      if (err.status === 401) {
        token = await getToken(bot, true);
        return await apiFetch(apiBase, route, { ...optsObj, token });
      }
      throw err;
    }
  }

  // Optional target account lookup via DB when targetEmail provided
  let targetProfileId = null;
  const dbUrlForTarget = opts['db-url'] || process.env.DATABASE_URL;
  const isRemoteApi = !/localhost|127\.0\.0\.1/i.test(apiBase);
  const dbIsLocal = dbUrlForTarget ? /localhost|127\.0\.0\.1/i.test(dbUrlForTarget) : true;
  if (targetEmail && dbUrlForTarget && !(isRemoteApi && dbIsLocal && !opts['db-url'])) {
    const prisma = new PrismaClient({ datasources: { db: { url: dbUrlForTarget } } });
    try {
      const acc = await prisma.account.findUnique({ where: { email: targetEmail }, include: { profile: true } });
      targetProfileId = acc?.profile?.id || null;
      if (!targetProfileId) {
        console.warn(`Target profile for ${targetEmail} not found in DB.`);
      } else {
        console.log(`Target profile resolved for ${targetEmail}`);
      }
    } catch (err) {
      console.warn(`Target DB lookup skipped (${err.message.split('\n')[0]}); continuing with matches/chat/swarm.`);
    } finally {
      await prisma.$disconnect();
    }
  } else if (targetEmail && isRemoteApi && dbIsLocal) {
    console.warn(
      `Note: --db-url was omitted, so skipping local DB lookup for ${targetEmail}. ` +
        `Matches, Gemini chat replies, and swarm will run normally. Pass --db-url "..." to also send fresh likes to ${targetEmail}.`,
    );
  }

  async function runCycle() {
    let errorsThisCycle = 0;

    // 1. Likes toward target
    if (actions.has('likes') && targetProfileId) {
      const likers = manifest.bots.slice(0, Math.min(15, manifest.bots.length));
      let liked = 0;
      for (const bot of likers) {
        if (bot.isDraft || bot.isPaused) continue;
        try {
          await botFetch(bot, '/dating/likes', {
            method: 'POST',
            body: { targetProfileId },
          });
          liked++;
        } catch (err) {
          if (err.status !== 409 && err.status !== 400) {
            errorsThisCycle++;
            console.warn(`  [likes:${bot.num}] ${err.message}`);
          }
        }
      }
      if (liked > 0) console.log(`  [likes] Sent ${liked} like(s) to ${targetEmail}`);
    }

    // 2. Mutual match back (bots check received likes and like back)
    if (actions.has('matches')) {
      let matched = 0;
      for (const bot of manifest.bots.slice(0, 48)) {
        if (bot.isDraft || bot.isPaused) continue;
        try {
          const received = await botFetch(bot, '/dating/likes/received?limit=10');
          const items = Array.isArray(received)
            ? received
            : received?.items || received?.likes || [];
          for (const item of items.slice(0, 3)) {
            const likeId = item?.likeId || item?.id;
            if (!likeId) continue;
            await botFetch(bot, `/dating/likes/received/${likeId}/like-back`, {
              method: 'POST',
            });
            matched++;
          }
        } catch (err) {
          errorsThisCycle++;
          console.warn(`  [matches:${bot.num}] ${err.message}`);
        }
      }
      if (matched > 0) console.log(`  [matches] Bots liked back ${matched} received like(s)`);
    }

    // 3. Chat replies (Gemini API if GEMINI_API_KEY set, else persona-scripted)
    if (actions.has('chat')) {
      let repliesSent = 0;
      for (const bot of manifest.bots.slice(0, 48)) {
        if (bot.isDraft) continue;
        try {
          const convRes = await botFetch(bot, '/messaging/conversations?limit=10');
          const convs = Array.isArray(convRes)
            ? convRes
            : convRes?.items || convRes?.conversations || [];
          for (const c of convs) {
            const convId = c?.conversationId || c?.id;
            if (!convId) continue;
            const msgRes = await botFetch(bot, `/messaging/conversations/${convId}/messages?limit=10`);
            const msgs = Array.isArray(msgRes)
              ? msgRes
              : msgRes?.items || msgRes?.messages || [];
            const mapped = msgs.map((m) => ({
              bodyText: m.bodyText || '',
              isIncoming: typeof m.isOwn === 'boolean' ? !m.isOwn : m.senderAccountId !== bot.accountId,
            }));
            const last = mapped[mapped.length - 1];
            if (!last || !last.isIncoming) continue;

            const reply = await generateChatReply(bot, mapped);
            await botFetch(bot, `/messaging/conversations/${convId}/messages`, {
              method: 'POST',
              body: { bodyText: reply, clientAssignedUuid: crypto.randomUUID() },
            });
            repliesSent++;
          }
        } catch (err) {
          errorsThisCycle++;
          console.warn(`  [chat:${bot.num}] ${err.message}`);
        }
      }
      if (repliesSent > 0) console.log(`  [chat] Sent ${repliesSent} reply message(s)`);
    }

    // 4. Bot-to-bot background swarm
    if (actions.has('swarm')) {
      let swarmActions = 0;
      const sample = manifest.bots.slice(0, 12);
      for (const bot of sample) {
        if (bot.isDraft || bot.isPaused) continue;
        try {
          const feed = await botFetch(bot, '/dating/candidates?limit=3');
          const candidates = Array.isArray(feed)
            ? feed
            : feed?.items || feed?.candidates || [];
          for (const cand of candidates.slice(0, 1)) {
            const pid = cand?.profileId || cand?.id;
            if (!pid) continue;
            const doLike = Math.random() < 0.7;
            await botFetch(bot, doLike ? '/dating/likes' : '/dating/passes', {
              method: 'POST',
              body: { targetProfileId: pid },
            });
            swarmActions++;
          }
        } catch (err) {
          if (err.status !== 409 && err.status !== 400) {
            errorsThisCycle++;
            console.warn(`  [swarm:${bot.num}] ${err.message}`);
          }
        }
      }
      if (swarmActions > 0) console.log(`  [swarm] Executed ${swarmActions} bot-to-bot swipe(s)`);
    }

    console.log(`  [cycle done] errors=${errorsThisCycle}`);
  }

  do {
    await runCycle();
    if (loop) await new Promise((r) => setTimeout(r, intervalMs));
  } while (loop);
}

// ---------------------------------------------------------------------------
// Command: LIST
// ---------------------------------------------------------------------------
async function cmdList(flags, opts) {
  const { dbUrl } = assertDbSafety(flags, opts);
  const prisma = new PrismaClient({ datasources: { db: { url: dbUrl } } });
  try {
    const accounts = await prisma.account.findMany({
      where: { email: { startsWith: 'qa.bot.' } },
      select: { email: true, accountStatus: true, profile: { select: { displayName: true, programmeFamily: true, isPublished: true, isPaused: true } } },
      orderBy: { email: 'asc' },
    });
    const botsOnly = accounts.filter((a) => BOT_EMAIL_RE.test(a.email));
    console.log(`Found ${botsOnly.length} QA bot account(s):`);
    for (const b of botsOnly) {
      console.log(
        `  - ${b.email} | ${b.profile?.displayName || '(no profile)'} | ${b.profile?.programmeFamily || '-'} | published=${b.profile?.isPublished ?? false} | paused=${b.profile?.isPaused ?? false}`,
      );
    }
  } finally {
    await prisma.$disconnect();
  }
}

// ---------------------------------------------------------------------------
// Command: PURGE (strictly ONLY qa.bot.XX@<track>.study.iitm.ac.in)
// ---------------------------------------------------------------------------
async function cmdPurge(flags, opts) {
  const dryRun = flags.has('dry-run');
  const viaApi = flags.has('via-api');
  const apiBase = getApiBase(opts);

  if (viaApi) {
    const reviewerKey = process.env.SMN_REVIEWER_KEY || process.env.REVIEWER_API_KEY;
    if (!reviewerKey) {
      console.error('Error: SMN_REVIEWER_KEY is required for --via-api purge.');
      process.exit(1);
    }
    if (!dryRun && !flags.has('confirm-purge')) {
      console.error('Refusing to purge via API without --confirm-purge (or use --dry-run first).');
      process.exit(1);
    }
    const manifest = loadManifest();
    const targets = manifest.bots.map((b) => b.email).filter((e) => BOT_EMAIL_RE.test(e));
    console.log(`${dryRun ? '[DRY RUN] ' : ''}Targets (${targets.length}):`);
    for (const email of targets) {
      console.log(`  - ${email}`);
      if (!dryRun) {
        await apiFetch(apiBase, '/verification-cases/accounts/purge', {
          method: 'POST',
          headers: { 'x-smn-reviewer-key': reviewerKey, 'x-smn-reviewer-id': 'qa-bot-cleaner' },
          body: { email, confirmPhrase: PURGE_CONFIRM_PHRASE },
        });
      }
    }
    if (!dryRun) {
      saveManifest({ updatedAt: new Date().toISOString(), apiBase, bots: [] });
      console.log('Purge complete.');
    }
    return;
  }

  const { dbUrl, isLocal, hostname } = assertDbSafety(flags, opts);
  if (!isLocal && !dryRun && !flags.has('confirm-purge')) {
    console.error(`Refusing to purge remote DB (${hostname}) without --confirm-purge.`);
    process.exit(1);
  }
  const prisma = new PrismaClient({ datasources: { db: { url: dbUrl } } });
  try {
    const found = await prisma.account.findMany({
      where: { email: { startsWith: 'qa.bot.' } },
      select: { id: true, email: true },
      orderBy: { email: 'asc' },
    });
    const safeTargets = found.filter((a) => BOT_EMAIL_RE.test(a.email));
    console.log(`${dryRun ? '[DRY RUN] ' : ''}Matched ${safeTargets.length} strict qa.bot.* account(s):`);
    for (const t of safeTargets) console.log(`  - ${t.email}`);

    if (dryRun || safeTargets.length === 0) return;

    const ids = safeTargets.map((t) => t.id);
    const res = await prisma.account.deleteMany({ where: { id: { in: ids } } });
    if (fs.existsSync(MANIFEST_PATH)) fs.unlinkSync(MANIFEST_PATH);
    if (fs.existsSync(ASSET_DIR)) fs.rmSync(ASSET_DIR, { recursive: true, force: true });
    console.log(`Deleted ${res.count} QA bot account(s) and cascaded relational history. Local manifest cleared.`);
  } finally {
    await prisma.$disconnect();
  }
}

// ---------------------------------------------------------------------------
// Entrypoint
// ---------------------------------------------------------------------------
const { command, flags, opts } = parseArgs(process.argv.slice(2));
try {
  if (command === 'seed') await cmdSeed(flags, opts);
  else if (command === 'act' || command === 'run') await cmdAct(flags, opts);
  else if (command === 'list') await cmdList(flags, opts);
  else if (command === 'purge') await cmdPurge(flags, opts);
  else {
    console.log(`
SayMyName QA Bot Swarm CLI

Usage:
  node scripts/qa-bots.mjs seed  [--count 50] [--allow-remote] [--api-url URL]
  node scripts/qa-bots.mjs act   [--target EMAIL] [--actions likes,matches,chat,swarm] [--loop] [--api-url URL]
  node scripts/qa-bots.mjs list  [--allow-remote]
  node scripts/qa-bots.mjs purge [--dry-run] [--allow-remote] [--confirm-purge] [--via-api] [--api-url URL]
`.trim());
  }
} catch (err) {
  console.error('QA bot command failed:', err.message);
  process.exit(1);
}
