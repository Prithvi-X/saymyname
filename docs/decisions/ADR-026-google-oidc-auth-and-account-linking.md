# ADR-026: Google OIDC Authorization Code + PKCE Authentication & Explicit Account Linking

- **Status:** Accepted (Feature-Gated Behind `GOOGLE_OAUTH_ENABLED=false` Until Environment Credentials & Staging Verification Complete)
- **Date:** 2026-12-13
- **Decision owner:** Human Project Owner + Identity/Security Engineering (`D-P11-GOOGLE-AUTH`)
- **Reviewers:** Application Security, Backend, Frontend
- **Supersedes (scoped amendment):** Amends the "No third-party SSO / Zero Google OAuth" constraint in `ADR-018` and `PIXEL_SIGNAL_PHASE_6_AUTHENTICATION_SPECIFICATION.md` while preserving every password, institutional OTP, BFF `HttpOnly` cookie, CSRF, age-gate, and IITM BS eligibility invariant.

## Context
SayMyName Phase 1 previously supported institutional email + password authentication only. The product owner approved adding Google Sign In, Google Sign Up onboarding entry, explicit authenticated Google account linking/unlinking, and local password creation for Google-created accounts without weakening Phase 1 IIT Madras non-campus BS eligibility or creating automatic email-based account takeovers.

## Decision Drivers
1. Preserve strict separation between external authentication (`Google sub`) and IIT Madras non-campus BS eligibility (`@study.iitm.ac.in`, `@ds.study.iitm.ac.in`, `@es.study.iitm.ac.in`, 18+ age check, manual enrolment verification).
2. Prevent account takeover via automatic email-matching merges, client-supplied ID tokens, One Tap automatic sign-in, or browser-exposed tokens/secrets.
3. Support existing `HttpOnly; SameSite=Lax` BFF cookies, Redis/PostgreSQL session revocation, and passwordless (`passwordHash = null`) coexistence.

## Options Considered
1. **Backend-managed OAuth 2.0 Authorization Code + S256 PKCE via Next.js BFF + NestJS + `jose` JWKS ID-token verification + additive `identity.external_identities` / `identity.oauth_transactions`.**
2. Client-side Google Identity Services ID-token popup without PKCE or server-side authorization code exchange.

## Decision
Adopt **Option 1**:
- **Protocol:** Server-managed Authorization Code flow with PKCE (`S256`), minimal scopes (`openid email`), cryptographically random `state`, `nonce`, and `HttpOnly` browser transaction binding cookie (`smn_oauth_tx`).
- **Verification:** Exchange `code` + `code_verifier` + `client_secret` server-side in NestJS (`services/api/src/modules/identity/google-oidc-verifier.ts`) and cryptographically verify Google's ID token via JWKS (`jose.createRemoteJWKSet` + `jwtVerify`), checking `iss`, `aud`, `azp`, `exp`, `iat`, `nonce`, `sub`, and `email_verified === true`. Never use `tokeninfo` or trust `hd`.
- **Database Schema (`packages/database`):** Additive migration `20261213000000_google_oauth_external_identities` creating `identity.external_identities` (`@@unique([provider, providerSubject])`, `@@unique([accountId, provider])`) and `identity.oauth_transactions`. `accounts.password_hash` remains nullable (`String?`) cleanly without fake passwords.
- **Account Linking & Eligibility:** Unseen Google `sub` never auto-merges into existing `accounts` by email; instead, new Google signups enter a server-side `google_signup_pending` reservation and must enter + verify OTP on an approved IITM BS domain before Stage 3–5. Existing users connect Google only while authenticated + step-up verified via `/profile` (`Account` tab).
- **Safe Rollout Gate:** Disabled by default (`GOOGLE_OAUTH_ENABLED=false`) until valid client ID, secret, and redirect URI pass validation.

## Consequences & Trade-Offs
- No third-party Google SDK script runs in the browser, keeping CSP strict and keeping client secrets/tokens out of browser JS and `localStorage`/`sessionStorage`.
- Live end-to-end Google OAuth round-trip remains pending provisioning of Google Cloud OAuth credentials in `.env.local` / staging secret store.
