import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiRequest, clearInFlightGetRequests, setOnSessionExpired } from './api-client';
import { offlineOutbox } from './offline-outbox';
import { unregisterPushDevice } from './push-notifications';
import {
  clearSessionTokens,
  getAccessToken,
  getRefreshToken,
  saveSessionTokens,
} from './secure-storage';

export type MemberRouteStage =
  | 'loading'
  | 'unauthenticated'
  | 'age_verification'
  | 'student_verification'
  | 'profile_setup'
  | 'active';

export interface MemberAccountSummary {
  id: string;
  email: string;
  displayName: string | null;
  lifecycleState: string;
  discoveryEligible: boolean;
  programmeFamily: string | null;
  primaryPhotoUrl?: string | null;
}

interface AuthContextValue {
  stage: MemberRouteStage;
  account: MemberAccountSummary | null;
  isBusy: boolean;
  refreshSession: () => Promise<void>;
  completeSignIn: (payload: {
    accessToken: string;
    refreshToken: string;
  }) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function deriveStage(me: Record<string, unknown> | null): MemberRouteStage {
  if (!me) return 'unauthenticated';
  const lifecycle = String(me.lifecycleState || '').toUpperCase();
  const eligibility = (me.eligibility ?? {}) as Record<string, unknown>;
  const ageStatus = String(eligibility.ageStatus || '').toLowerCase();
  const studentStatus = String(eligibility.studentStatus || '').toLowerCase();

  if (lifecycle === 'UNAUTHENTICATED' || lifecycle === 'SUSPENDED' || lifecycle === 'EMAIL_PENDING') {
    return 'unauthenticated';
  }
  if (lifecycle === 'AGE_VERIFICATION' || ageStatus === 'not_started') {
    return 'age_verification';
  }
  if (
    lifecycle === 'STUDENT_VERIFICATION' ||
    lifecycle === 'VERIFICATION_PENDING' ||
    lifecycle === 'VERIFICATION_NEEDS_INFORMATION' ||
    studentStatus === 'not_started'
  ) {
    return 'student_verification';
  }
  if (lifecycle === 'ACTIVE_MEMBER') {
    return 'active';
  }
  if (
    lifecycle === 'PROFILE_INCOMPLETE' ||
    lifecycle === 'PROFILE_COMPLETION' ||
    lifecycle === 'ONBOARDING'
  ) {
    return 'profile_setup';
  }
  return eligibility.discoveryEligible === true || me.discoveryEligible === true
    ? 'active'
    : 'profile_setup';
}

function normalizeMe(raw: Record<string, unknown>): MemberAccountSummary {
  const account = (raw.account ?? raw) as Record<string, unknown>;
  const eligibility = (raw.eligibility ?? account.eligibility ?? {}) as Record<string, unknown>;
  const profile = (raw.profile ?? account.profile ?? {}) as Record<string, unknown>;

  return {
    id: String(account.id ?? ''),
    email: String(account.email ?? ''),
    displayName:
      typeof profile.displayName === 'string'
        ? profile.displayName
        : typeof account.displayName === 'string'
          ? account.displayName
          : null,
    lifecycleState: String(raw.lifecycleState ?? account.lifecycleState ?? ''),
    discoveryEligible: Boolean(eligibility.discoveryEligible ?? raw.discoveryEligible),
    programmeFamily:
      typeof eligibility.programmeFamily === 'string'
        ? eligibility.programmeFamily
        : typeof profile.programmeFamily === 'string'
          ? profile.programmeFamily
          : null,
    primaryPhotoUrl:
      typeof profile.primaryPhotoUrl === 'string' ? profile.primaryPhotoUrl : null,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [stage, setStage] = useState<MemberRouteStage>('loading');
  const [account, setAccount] = useState<MemberAccountSummary | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const resetToSignedOut = useCallback(() => {
    clearInFlightGetRequests();
    offlineOutbox.setActiveAccount(null);
    setAccount((prev) => {
      if (prev?.id) {
        offlineOutbox.clearAccount(prev.id);
      }
      return null;
    });
    setStage('unauthenticated');
  }, []);

  const refreshSession = useCallback(async () => {
    const [access, refresh] = await Promise.all([getAccessToken(), getRefreshToken()]);
    if (!access && !refresh) {
      resetToSignedOut();
      return;
    }

    try {
      const me = await apiRequest<Record<string, unknown>>('/identity/me', {
        method: 'GET',
        auth: true,
      });
      const summary = normalizeMe(me);
      offlineOutbox.setActiveAccount(summary.id || null);
      setAccount(summary);
      setStage(deriveStage(me));
    } catch {
      resetToSignedOut();
    }
  }, [resetToSignedOut]);

  useEffect(() => {
    setOnSessionExpired(() => {
      resetToSignedOut();
    });
    void refreshSession();
    return () => setOnSessionExpired(null);
  }, [refreshSession, resetToSignedOut]);

  const completeSignIn = useCallback(
    async (tokens: { accessToken: string; refreshToken: string }) => {
      setIsBusy(true);
      try {
        clearInFlightGetRequests();
        await saveSessionTokens(tokens);
        await refreshSession();
      } finally {
        setIsBusy(false);
      }
    },
    [refreshSession],
  );

  const signOut = useCallback(async () => {
    setIsBusy(true);
    try {
      await unregisterPushDevice();
      await apiRequest('/identity/logout', { method: 'POST', auth: true }).catch(() => undefined);
    } finally {
      await clearSessionTokens();
      resetToSignedOut();
      setIsBusy(false);
    }
  }, [resetToSignedOut]);

  const value = useMemo<AuthContextValue>(
    () => ({
      stage,
      account,
      isBusy,
      refreshSession,
      completeSignIn,
      signOut,
    }),
    [stage, account, isBusy, refreshSession, completeSignIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>.');
  }
  return ctx;
}
