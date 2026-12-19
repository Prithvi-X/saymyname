export interface GoogleOAuthConfig {
  enabled: boolean;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  birthdayScopeEnabled: boolean;
  oauthHdHint: string | null;
  allowedDomains: string[];
  allowedHostedDomains: string[];
  provisionalTermsEnabled: boolean;
  configError: string | null;
}

function parseCsvEnv(raw?: string): string[] {
  return String(raw || '')
    .split(',')
    .map((s) => s.toLowerCase().trim())
    .filter(Boolean);
}

const GOOGLE_CALLBACK_PATH = '/api/auth/google/callback';

export function isValidGoogleRedirectUri(
  rawUri: string,
  nodeEnv: string | undefined = process.env.NODE_ENV,
): boolean {
  if (!rawUri) return false;
  let parsed: URL;
  try {
    parsed = new URL(rawUri.trim());
  } catch {
    return false;
  }

  if (parsed.pathname !== GOOGLE_CALLBACK_PATH) {
    return false;
  }

  const isLocalHost =
    parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  if (nodeEnv === 'production') {
    return parsed.protocol === 'https:';
  }
  return parsed.protocol === 'https:' || (parsed.protocol === 'http:' && isLocalHost);
}

export function resolveGoogleOAuthConfig(
  env: NodeJS.ProcessEnv = process.env,
): GoogleOAuthConfig {
  const flagEnabled = (env.GOOGLE_OAUTH_ENABLED || '').trim().toLowerCase() === 'true';
  const clientId = (env.GOOGLE_OAUTH_CLIENT_ID || '').trim();
  const clientSecret = (env.GOOGLE_OAUTH_CLIENT_SECRET || '').trim();
  const redirectUri = (env.GOOGLE_OAUTH_REDIRECT_URI || '').trim();
  const birthdayScopeEnabled =
    (env.GOOGLE_BIRTHDAY_SCOPE_ENABLED || 'true').trim().toLowerCase() !== 'false';
  const oauthHdHint = (env.GOOGLE_OAUTH_HD_HINT || '').trim().toLowerCase() || null;
  const allowedDomains = parseCsvEnv(env.APPROVED_IITM_BS_EXTRA_DOMAINS);
  const allowedHostedDomains = parseCsvEnv(env.GOOGLE_ALLOWED_HOSTED_DOMAINS);
  const provisionalTermsEnabled =
    (env.IITM_PARSER_ENABLE_PROVISIONAL_TERMS || '').trim().toLowerCase() === 'true';

  if (!flagEnabled) {
    return {
      enabled: false,
      clientId: '',
      clientSecret: '',
      redirectUri: '',
      birthdayScopeEnabled: false,
      oauthHdHint: null,
      allowedDomains,
      allowedHostedDomains,
      provisionalTermsEnabled,
      configError: null,
    };
  }

  const missing: string[] = [];
  if (!clientId) missing.push('GOOGLE_OAUTH_CLIENT_ID');
  if (!clientSecret) missing.push('GOOGLE_OAUTH_CLIENT_SECRET');
  if (!redirectUri) missing.push('GOOGLE_OAUTH_REDIRECT_URI');

  if (missing.length > 0) {
    return {
      enabled: false,
      clientId: '',
      clientSecret: '',
      redirectUri: '',
      birthdayScopeEnabled: false,
      oauthHdHint: null,
      allowedDomains,
      allowedHostedDomains,
      provisionalTermsEnabled,
      configError: `GOOGLE_OAUTH_ENABLED=true is missing required environment variable(s): ${missing.join(', ')}.`,
    };
  }

  if (!isValidGoogleRedirectUri(redirectUri, env.NODE_ENV)) {
    return {
      enabled: false,
      clientId: '',
      clientSecret: '',
      redirectUri: '',
      birthdayScopeEnabled: false,
      oauthHdHint: null,
      allowedDomains,
      allowedHostedDomains,
      provisionalTermsEnabled,
      configError:
        'GOOGLE_OAUTH_REDIRECT_URI must use HTTPS in production (or http://localhost|127.0.0.1 locally) and end with /api/auth/google/callback.',
    };
  }

  return {
    enabled: true,
    clientId,
    clientSecret,
    redirectUri,
    birthdayScopeEnabled,
    oauthHdHint,
    allowedDomains,
    allowedHostedDomains,
    provisionalTermsEnabled,
    configError: null,
  };
}

export function maskExternalEmail(rawEmail?: string | null): string | null {
  if (!rawEmail || !rawEmail.includes('@')) return null;
  const normalized = rawEmail.toLowerCase().trim();
  const atIdx = normalized.indexOf('@');
  if (atIdx <= 0) return null;
  const local = normalized.slice(0, atIdx);
  const domain = normalized.slice(atIdx + 1);
  if (!domain) return null;
  const prefix = local.slice(0, Math.min(2, local.length));
  return `${prefix}***@${domain}`;
}
