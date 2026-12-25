export type InterestValidationResult =
  | { ok: true; value: string }
  | { ok: false; reason: string };

const SAFE_INTEREST_CHARS_RE = /^[A-Za-z0-9 &'\-+/]+$/;
const URL_OR_DOMAIN_RE =
  /(https?:\/\/|www\.|\.(com|in|net|org|io|me|gg|co|xyz|info)\b|t\.me|wa\.me|@)/i;
const PHONE_DIGIT_RUN_RE = /(?:\d[\s\-().]*){6,}/;

// Multi-word or unambiguous contact-fishing / explicit phrases checked on normalized text
const BLOCKED_COMPACT_TOKENS = [
  'onlyfans',
  'sugardaddy',
  'sugarmommy',
  'sugarbaby',
  'sendnudes',
  'sendpics',
  'dmme',
  'hitmeup',
  'callme',
  'textme',
  'whatsapp',
  'telegram',
  'snapchat',
  'instagram',
  'friendswithbenefits',
  'onenightstand',
  'hookup',
  'hookups',
  'killyourself',
  'sexting',
  'blowjob',
  'handjob',
  'footjob',
  'threesome',
  'gangbang',
  'camgirl',
  'escort',
  'prostitut',
  'brothel',
  'stripper',
  'pornograph',
  'hardcore',
  'fetish',
  'horny',
  'nudes',
  'boobs',
  'boobies',
  'pussy',
  'penis',
  'vagina',
  'dildo',
  'incest',
  'rape',
  'rapist',
  'pedoph',
  'underage',
  'suicide',
  'nigger',
  'faggot',
];

// Short / ambiguous terms checked strictly on whole-word boundaries to avoid
// false positives on safe words like "Analytics", "Classical", "Password", "Passion".
const BLOCKED_WORD_TOKENS = new Set([
  'sex',
  'sexy',
  'nsfw',
  'porn',
  'xxx',
  'nude',
  'naked',
  'fwb',
  'ons',
  'kink',
  'kinky',
  'bdsm',
  'milf',
  'dilf',
  'slut',
  'whore',
  'bitch',
  'dick',
  'cock',
  'cunt',
  'ass',
  'boob',
  'tits',
  'anal',
  'oral',
  'fuck',
  'fucking',
  'kys',
  'insta',
  'snap',
  'discord',
  'weed',
  'cocaine',
  'heroin',
  'meth',
  'drugs',
  'dtf',
  'simp',
  'creep',
  'feet',
  'sugar',
]);

function normalizeLeetspeak(input: string): string {
  return input
    .toLowerCase()
    .replace(/0/g, 'o')
    .replace(/1/g, 'i')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/7/g, 't')
    .replace(/\$/g, 's')
    .replace(/@/g, 'a');
}

export function normalizeInterestLabel(raw: string): string {
  return String(raw || '')
    .trim()
    .replace(/\s+/g, ' ');
}

/**
 * Layers 1 + 2 safety validation for user-supplied custom interests.
 * - Length 2..24 chars
 * - Safe printable characters only (no control chars, Zalgo, emojis, handles, URLs, phones)
 * - Leetspeak + separator normalization against explicit/contact-fishing/harassment denylist
 */
export function validateCustomInterest(raw: string): InterestValidationResult {
  const value = normalizeInterestLabel(raw);

  if (value.length < 2) {
    return { ok: false, reason: 'Interest tags must be at least 2 characters.' };
  }
  if (value.length > 24) {
    return { ok: false, reason: 'Interest tags must be 24 characters or fewer.' };
  }
  if (URL_OR_DOMAIN_RE.test(value) || PHONE_DIGIT_RUN_RE.test(value)) {
    return {
      ok: false,
      reason: 'Links, handles, and phone numbers are not allowed in interest tags.',
    };
  }
  if (!SAFE_INTEREST_CHARS_RE.test(value)) {
    return {
      ok: false,
      reason: 'Use letters, numbers, spaces, or simple punctuation (&, -, +, /).',
    };
  }
  // Reject repeated single-character spam like "aaaaaa" or "------"
  if (/([A-Za-z0-9\-+&'/])\1{3,}/.test(value)) {
    return { ok: false, reason: 'Please enter a real hobby or interest.' };
  }

  const normalized = normalizeLeetspeak(value);
  const compact = normalized.replace(/[^a-z]/g, '');

  for (const token of BLOCKED_COMPACT_TOKENS) {
    if (compact.includes(token)) {
      return {
        ok: false,
        reason: "That interest tag isn't allowed. Please choose a hobby or activity instead.",
      };
    }
  }

  const words = normalized.split(/[^a-z]+/).filter(Boolean);
  for (const w of words) {
    if (BLOCKED_WORD_TOKENS.has(w)) {
      return {
        ok: false,
        reason: "That interest tag isn't allowed. Please choose a hobby or activity instead.",
      };
    }
  }
  // Catch dot/space/dash-separated single-letter evasions like "s e x" or "n.u.d.e"
  if (words.length >= 3 && words.every((w) => w.length === 1)) {
    const joined = words.join('');
    if (BLOCKED_WORD_TOKENS.has(joined) || BLOCKED_COMPACT_TOKENS.some((t) => joined.includes(t))) {
      return {
        ok: false,
        reason: "That interest tag isn't allowed. Please choose a hobby or activity instead.",
      };
    }
  }

  return { ok: true, value };
}
