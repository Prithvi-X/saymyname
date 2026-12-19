const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  cancelled: 'Google authentication was cancelled before completion. You can retry or use your institutional email.',
  state_invalid: 'Your Google sign-in session expired or could not be verified. Please start again.',
  tx_mismatch: 'Browser verification did not match this Google sign-in attempt. Please retry.',
  email_unverified: 'Google reports that this Google email is not verified. Verify it with Google or use institutional email sign-in.',
  institutional_required: 'SayMyName requires an official IIT Madras BS Google account (@study.iitm.ac.in branch domain). Personal Gmail and campus/faculty accounts are not eligible.',
  link_required: 'An account with this IITM institutional email already exists. Sign in with your institutional email and password to connect Google in Account Security.',
  email_mismatch: 'Connect the IITM Google account matching your registered SayMyName institutional email address.',
  already_linked: 'This Google account is already linked to another SayMyName account.',
  account_has_google: 'Your SayMyName account already has a Google identity connected.',
  suspended: 'This account is suspended or closed and cannot sign in.',
  rate_limited: 'Too many Google authentication attempts. Please wait a few minutes and try again.',
  unavailable: 'Google authentication is temporarily unavailable. Continue with your IITM BS email and password.',
  failed: 'Could not complete Google authentication. Please try again or use your institutional email.',
};

export function resolveGoogleOAuthErrorMessage(code: string | null | undefined): string {
  if (!code) return '';
  return OAUTH_ERROR_MESSAGES[code] || OAUTH_ERROR_MESSAGES.failed;
}
