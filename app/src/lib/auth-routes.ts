import type { UserRole } from '@/lib/forms'

export const AUTH_CALLBACK_PATH = '/auth/callback'

export function getAuthCallbackUrl(): string {
  if (typeof window === 'undefined') return AUTH_CALLBACK_PATH
  return `${window.location.origin}${AUTH_CALLBACK_PATH}`
}

export function getDashboardPath(role: UserRole | null | undefined): string {
  return role === 'freelancer' ? '/dashboard/freelancer' : '/dashboard/client'
}

export function readRoleFromSession(userMetadata: Record<string, unknown> | undefined): UserRole {
  return userMetadata?.role === 'freelancer' ? 'freelancer' : 'client'
}

/** Prefer the profiles row; fall back to auth user_metadata during profile load. */
export function resolveUserRole(
  profile: { role: UserRole } | null | undefined,
  userMetadata: Record<string, unknown> | undefined,
): UserRole {
  return profile?.role ?? readRoleFromSession(userMetadata)
}
