/**
 * Explicit Shell Route Classification for SayMyName.in
 * Centralizes navigation shell selection (public, auth, member, dev)
 * without fragile ad-hoc substring checks.
 */

export type ShellRouteKind = 'public' | 'auth' | 'member' | 'dev';

export const PUBLIC_SHELL_ROUTES = [
  '/',
  '/eligibility',
  '/safety',
  '/privacy',
  '/terms',
  '/support',
] as const;

export const AUTH_SHELL_ROUTES = [
  '/login',
  '/register',
  '/onboarding',
  '/forgot-password',
  '/reset-password',
] as const;

export const MEMBER_SHELL_ROUTES = [
  '/discover',
  '/likes',
  '/matches',
  '/chats',
  '/profile',
] as const;

export const DEV_SHELL_PREFIXES = ['/__dev'] as const;

function matchesRoutePrefix(pathname: string, route: string): boolean {
  if (route === '/') {
    return pathname === '/';
  }
  return pathname === route || pathname.startsWith(`${route}/`);
}

export function isDevPreviewRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return DEV_SHELL_PREFIXES.some((prefix) => matchesRoutePrefix(pathname, prefix));
}

export function isMemberWorkspaceRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return MEMBER_SHELL_ROUTES.some((route) => matchesRoutePrefix(pathname, route));
}

export function isAuthRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return AUTH_SHELL_ROUTES.some((route) => matchesRoutePrefix(pathname, route));
}

export function isPublicRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return true;
  return PUBLIC_SHELL_ROUTES.some((route) => matchesRoutePrefix(pathname, route));
}

/**
 * Classifies an application pathname into its deterministic chrome shell category.
 * Unknown non-dev paths (e.g., `/_not-found`) resolve safely to `'public'`.
 */
export function classifyShellRoute(pathname: string | null | undefined): ShellRouteKind {
  if (!pathname) return 'public';
  if (isDevPreviewRoute(pathname)) return 'dev';
  if (isMemberWorkspaceRoute(pathname)) return 'member';
  if (isAuthRoute(pathname)) return 'auth';
  return 'public';
}

/**
 * Determines whether the production public website footer should render for a pathname.
 * Shown only on eligible public website routes (and public 404 fallback), never on
 * auth/onboarding, authenticated member workspace, dev preview routes, or /design-system.
 */
export function shouldShowPublicFooter(pathname: string | null | undefined): boolean {
  if (!pathname) return true;
  if (isDevPreviewRoute(pathname)) return false;
  if (matchesRoutePrefix(pathname, '/design-system')) return false;
  if (isMemberWorkspaceRoute(pathname)) return false;
  if (isAuthRoute(pathname)) return false;
  return true;
}
