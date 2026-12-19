'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { AccountLifecycleState } from '@saymyname/contracts';
import { api, sanitizeDisplayName } from './api';
import { clearAllConversationDrafts } from './chats-state';
import { clearAllQueryCache, setActiveCacheOwner } from './query-cache';
import {
  isAuthenticatedMePayload,
  shouldFetchAuthenticatedMe,
} from './auth-session-status';

export type AuthState =
  | 'LOADING'
  | 'UNAUTHENTICATED'
  | 'VERIFICATION_PENDING'
  | 'VERIFIED_MEMBER'
  | 'SUSPENDED';

export interface UserContext {
  id: string;
  email: string;
  displayName: string | null;
  accountStatus: string;
  emailVerified?: boolean;
  emailVerificationMethod?: string | null;
  hasPassword?: boolean;
  authMethods?: {
    hasPassword: boolean;
    googleLinked: boolean;
    googleEmailMasked?: string | null;
  };
  lifecycleState: AccountLifecycleState;
  eligibility?: {
    ageStatus: string;
    studentStatus: string;
    programmeFamily: string | null;
    programmeSource?: string | null;
    pathwayCode?: string | null;
    admissionYear?: number | null;
    entryTerm?: string | null;
    cohortSource?: string | null;
    dobSource?: string | null;
    dobPermissionStatus?: string | null;
    credentialSource?: string | null;
    discoveryEligible: boolean;
  };
  profile?: {
    id: string;
    displayName: string;
    profileStatus?: string;
    isPublished?: boolean;
    isPaused?: boolean;
    photos?: Array<{ id: string; photoUrl: string | null; isPrimary: boolean }>;
  } | null;
}

interface AuthContextType {
  authState: AuthState;
  lifecycleState: AccountLifecycleState;
  user: UserContext | null;
  isLoading: boolean;
  refreshUser: () => Promise<UserContext | null>;
  hydrateSessionUser: (userData: UserContext) => UserContext;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  authState: 'LOADING',
  lifecycleState: AccountLifecycleState.UNAUTHENTICATED,
  user: null,
  isLoading: true,
  refreshUser: async () => null,
  hydrateSessionUser: (userData) => userData,
  logout: async () => {},
});

function deriveAuthState(lifecycle: AccountLifecycleState): AuthState {
  if (lifecycle === AccountLifecycleState.SUSPENDED) return 'SUSPENDED';
  if (lifecycle === AccountLifecycleState.ACTIVE_MEMBER) return 'VERIFIED_MEMBER';
  if (lifecycle === AccountLifecycleState.UNAUTHENTICATED) return 'UNAUTHENTICATED';
  return 'VERIFICATION_PENDING';
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authState, setAuthState] = useState<AuthState>('LOADING');
  const [lifecycleState, setLifecycleState] = useState<AccountLifecycleState>(
    AccountLifecycleState.UNAUTHENTICATED,
  );
  const [user, setUser] = useState<UserContext | null>(null);
  const hydratedFromClientOrSsrRef = useRef(false);
  const router = useRouter();

  const applyUserContext = useCallback((data: UserContext): UserContext => {
    const cleanName = sanitizeDisplayName(data.displayName);
    const normalizedUser: UserContext = {
      ...data,
      displayName: cleanName || null,
    };
    const resolvedLifecycle =
      data.lifecycleState || AccountLifecycleState.VERIFICATION_PENDING;
    hydratedFromClientOrSsrRef.current = true;
    setActiveCacheOwner(normalizedUser.id);
    setUser(normalizedUser);
    setLifecycleState(resolvedLifecycle);
    setAuthState(deriveAuthState(resolvedLifecycle));
    return normalizedUser;
  }, []);

  const hydrateSessionUser = useCallback(
    (userData: UserContext): UserContext => {
      return applyUserContext(userData);
    },
    [applyUserContext],
  );

  const refreshUser = useCallback(async (): Promise<UserContext | null> => {
    try {
      const sessionProbe = await api.probeSessionHint().catch(() => null);
      if (!shouldFetchAuthenticatedMe(sessionProbe)) {
        setUser(null);
        setLifecycleState(AccountLifecycleState.UNAUTHENTICATED);
        setAuthState('UNAUTHENTICATED');
        return null;
      }

      const data = await api.getMe();
      if (!isAuthenticatedMePayload(data)) {
        setUser(null);
        setLifecycleState(AccountLifecycleState.UNAUTHENTICATED);
        setAuthState('UNAUTHENTICATED');
        return null;
      }
      return applyUserContext(data);
    } catch {
      setActiveCacheOwner(null);
      setUser(null);
      setLifecycleState(AccountLifecycleState.UNAUTHENTICATED);
      setAuthState('UNAUTHENTICATED');
      return null;
    }
  }, [applyUserContext]);

  useEffect(() => {
    if (hydratedFromClientOrSsrRef.current) {
      return;
    }
    refreshUser();
  }, [refreshUser]);

  const logout = async () => {
    try {
      await api.logout();
    } catch {
      // Clear local state regardless
    }
    hydratedFromClientOrSsrRef.current = false;
    clearAllQueryCache();
    setUser(null);
    setLifecycleState(AccountLifecycleState.UNAUTHENTICATED);
    setAuthState('UNAUTHENTICATED');
    clearAllConversationDrafts();
    router.push('/');
  };

  return (
    <AuthContext.Provider
      value={{
        authState,
        lifecycleState,
        user,
        isLoading: authState === 'LOADING',
        refreshUser,
        hydrateSessionUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
