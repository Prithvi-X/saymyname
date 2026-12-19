# Google Cloud Console Setup Guide (SayMyName.in)

This guide covers exact configuration required for SayMyName's backend-managed Google OAuth 2.0 Authorization Code + PKCE integration. **Never commit secrets or real client credentials into Git.**

---

## 1. Google Cloud Project Setup

1. Open [Google Cloud Console](https://console.cloud.google.com/) and select or create dedicated projects per environment (`saymyname-dev`, `saymyname-staging`, `saymyname-prod`).
2. Navigate to **APIs & Services -> Google Auth platform** (or **OAuth consent screen**).

---

## 2. OAuth Consent Screen & Branding

1. **User Type:** `External` (public Google accounts, including personal `@gmail.com` and student Google Workspace accounts).
2. **App Information:**
   - **App name:** `SayMyName`
   - **User support email:** Valid SayMyName support mailbox (`SUPPORT_EMAIL`)
   - **App domain / Home page:**
     - Production: `https://saymyname.in`
     - Staging: `https://<staging-domain>`
   - **Privacy Policy URL:** `https://saymyname.in/privacy`
   - **Terms of Service URL:** `https://saymyname.in/terms`
   - **Authorized domains:** `saymyname.in` (and staging root domain where applicable).
3. **Data Access / Scopes:**
   - Add **only non-sensitive OpenID Connect scopes**:
     - `openid`
     - `email` (specifically `.../auth/userinfo.email`)
   - Do **not** add `profile`, Gmail, Drive, Calendar, or Contacts scopes. Keeping solely `openid` + `email` avoids sensitive/restricted scope verification delays.

---

## 3. Create Web OAuth Client Credentials

Navigate to **Clients -> Create Client -> Web application** separately for each environment:

### Authorized JavaScript Origins
*(Not strictly needed for server redirect code exchange, but recommended cleanly for console hygiene)*
- **Local Dev:** `http://localhost:3005` (and `http://127.0.0.1:3005` if used locally — remember `redirect_uri` origin must match browser address bar origin for `SameSite=Lax` cookie binding)
- **Staging:** `https://<staging-web-origin>`
- **Production:** `https://saymyname.in`

### Authorized Redirect URIs (Exact BFF Callback Route)
SayMyName handles OAuth callbacks at `/api/auth/google/callback` on the **web origin**:
- **Local Dev:** `http://localhost:3005/api/auth/google/callback` (add `http://127.0.0.1:3005/api/auth/google/callback` separately only if accessing via loopback IP)
- **Staging:** `https://<staging-web-origin>/api/auth/google/callback`
- **Production:** `https://saymyname.in/api/auth/google/callback`

---

## 4. Environment Variables

Configure these variables on **`@saymyname/api`** (via `.env.local` locally or secret manager in staging/production — never prefixed with `NEXT_PUBLIC_`):

```bash
GOOGLE_OAUTH_ENABLED="true"
GOOGLE_OAUTH_CLIENT_ID="<environment-specific-google-client-id>"
GOOGLE_OAUTH_CLIENT_SECRET="<environment-specific-google-client-secret>"
GOOGLE_OAUTH_REDIRECT_URI="https://saymyname.in/api/auth/google/callback"
```

### Important Operational Notes
- **Never expose `GOOGLE_OAUTH_CLIENT_SECRET` to Next.js client bundles.** Next.js BFF only reads `API_BACKEND_URL`.
- **Mismatch Protection:** The origin in `GOOGLE_OAUTH_REDIRECT_URI` must match the origin in your browser address bar so `HttpOnly` `smn_oauth_tx` / `smn_google_signup` cookies set on `/api/auth/google/start` are sent back on `/api/auth/google/callback`.
- **Startup Guard:** Setting `GOOGLE_OAUTH_ENABLED="true"` without a valid client ID, secret, and callback URI ending in `/api/auth/google/callback` causes `@saymyname/api` to fail fast at startup. Leave `GOOGLE_OAUTH_ENABLED="false"` wherever credentials are not provisioned.

---

## 5. Testing & Publishing Checklist

1. While consent screen Publishing Status is **Testing**, add test Google accounts explicitly under **Audience -> Test users**.
2. Verify `/api/auth/google/status` returns `{ "enabled": true }`, then exercise `/login`, `/onboarding`, and `/profile` linking with a test Google account.
3. Before opening to general users in production, publish the OAuth consent screen to **In production** and verify branding/privacy/terms domain ownership in Google Search Console.
