import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import type { UserRole } from '@/lib/forms'
import { getAuthCallbackUrl } from '@/lib/auth-routes'
import { fetchGitHubStats } from '@/lib/github'
import type { GitHubStats } from '@/lib/github'

// localStorage key written before the GitHub OAuth redirect so we can detect
// on return that this was a "connect GitHub" flow rather than a fresh sign-in.
const GITHUB_CONNECT_PENDING_KEY = 'bridgr_github_connect_pending'

// Key used to pass synced GitHub stats from the auth callback to the profile
// form without a round-trip fetch to Supabase.
const GITHUB_STATS_PENDING_KEY = 'bridgr_pending_github_stats'

interface ProfileRow {
  user_id: string
  role: UserRole
  full_name: string
}

interface AuthContextValue {
  session: Session | null
  profile: ProfileRow | null
  loading: boolean
  dialogOpen: boolean
  dialogMode: 'login' | 'signup'
  preferredRole: UserRole
  // Stats that have been fetched from GitHub but not yet saved to Supabase
  // (i.e., between the OAuth redirect return and the freelancer form submit).
  pendingGitHubStats: GitHubStats | null
  pendingConfirmationEmail: string | null
  openLogin: () => void
  openSignup: (role?: UserRole) => void
  closeDialog: () => void
  signIn: (email: string, password: string) => Promise<void>
  signUp: (input: { fullName: string; email: string; password: string; role: UserRole }) => Promise<void>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
  connectGitHub: () => Promise<void>
  clearPendingGitHubStats: () => void
  resendConfirmation: (email: string) => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function readPendingStats(): GitHubStats | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(GITHUB_STATS_PENDING_KEY)
    return raw ? (JSON.parse(raw) as GitHubStats) : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<ProfileRow | null>(null)
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [dialogMode, setDialogMode] = useState<'login' | 'signup'>('login')
  const [preferredRole, setPreferredRole] = useState<UserRole>('client')
  const [pendingGitHubStats, setPendingGitHubStats] = useState<GitHubStats | null>(readPendingStats)
  // Non-null when signUp() was called and Supabase returned null session (email confirm is ON).
  // Cleared when the user clicks resend or the dialog is closed.
  const [pendingConfirmationEmail, setPendingConfirmationEmail] = useState<string | null>(null)

  const refreshProfile = async () => {
    if (!session?.user) {
      setProfile(null)
      return
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('user_id, role, full_name')
      .eq('user_id', session.user.id)
      .maybeSingle()

    if (error) {
      setProfile(null)
      return
    }

    setProfile(data ?? null)
  }

  // Sync GitHub stats into freelancer_profiles when returning from the
  // GitHub OAuth redirect. Only fires when the localStorage flag is set,
  // meaning connectGitHub() initiated the flow.
  const syncGitHubVerification = async (currentSession: Session) => {
    const isPending =
      typeof window !== 'undefined' && window.localStorage.getItem(GITHUB_CONNECT_PENDING_KEY) === '1'
    if (!isPending) return
    if (!currentSession.provider_token) return

    try {
      const stats = await fetchGitHubStats(currentSession.provider_token)

      // Persist stats into the DB if the freelancer_profile row already exists.
      const { error } = await supabase
        .from('freelancer_profiles')
        .update({ github_stats: stats })
        .eq('user_id', currentSession.user.id)

      // Whether or not the DB update succeeded (profile row may not exist yet),
      // surface the stats to the profile form via state + localStorage so the
      // user can save them when they submit the form.
      setPendingGitHubStats(stats)
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(GITHUB_STATS_PENDING_KEY, JSON.stringify(stats))
        window.localStorage.removeItem(GITHUB_CONNECT_PENDING_KEY)
      }

      if (error && error.code !== 'PGRST116') {
        // PGRST116 = "no rows updated" — this is fine if the profile doesn't exist yet.
        console.warn('GitHub stats DB update failed:', error.message)
      }
    } catch (err) {
      // GitHub stat fetch failures should not block auth.
      console.warn('GitHub stats fetch failed:', err)
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem(GITHUB_CONNECT_PENDING_KEY)
      }
    }
  }

  useEffect(() => {
    let mounted = true

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return
      setSession(data.session)
      if (data.session) {
        const { data: profileData } = await supabase
          .from('profiles')
          .select('user_id, role, full_name')
          .eq('user_id', data.session.user.id)
          .maybeSingle()
        if (mounted) setProfile(profileData ?? null)

        // If we returned from a GitHub connect redirect, sync the stats now.
        await syncGitHubVerification(data.session)
      } else {
        setProfile(null)
      }
      if (mounted) setLoading(false)
    })

    const { data } = supabase.auth.onAuthStateChange(async (event, nextSession) => {
      setSession(nextSession)
      if (!nextSession) {
        setProfile(null)
        return
      }

      if (event === 'SIGNED_IN') {
        setPendingConfirmationEmail(null)
      }

      // Sync GitHub stats on any new session that carries a provider_token,
      // but only if the pending flag was set (i.e., user clicked Connect GitHub).
      if (nextSession.provider_token) {
        await syncGitHubVerification(nextSession)
      }

      const { data: profileData } = await supabase
        .from('profiles')
        .select('user_id, role, full_name')
        .eq('user_id', nextSession.user.id)
        .maybeSingle()

      setProfile(profileData ?? null)
    })

    return () => {
      mounted = false
      data.subscription.unsubscribe()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const openLogin = () => {
    setDialogMode('login')
    setDialogOpen(true)
  }

  const openSignup = (role: UserRole = 'client') => {
    setDialogMode('signup')
    setPreferredRole(role)
    setDialogOpen(true)
  }

  const closeDialog = () => {
    setDialogOpen(false)
    setPendingConfirmationEmail(null)
  }

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    setDialogOpen(false)
  }

  // connectGitHub uses signInWithOAuth (not linkIdentity) because:
  //   1. linkIdentity does not reliably expose provider_token after the redirect.
  //   2. signInWithOAuth always returns provider_token in the session, giving us
  //      the GitHub access token we need to call the REST API.
  // The GITHUB_CONNECT_PENDING_KEY flag ensures that on return, the auth handler
  // treats this as a stat-sync operation, not a new login.
  const connectGitHub = async () => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(GITHUB_CONNECT_PENDING_KEY, '1')
    }

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'github',
      options: {
        redirectTo: window.location.href,
        scopes: 'read:user public_repo',
        // queryParams can pass state if needed; Supabase handles CSRF itself.
      },
    })

    if (error) {
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem(GITHUB_CONNECT_PENDING_KEY)
      }
      throw error
    }
    // signInWithOAuth triggers a redirect — execution stops here.
  }

  const clearPendingGitHubStats = () => {
    setPendingGitHubStats(null)
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(GITHUB_STATS_PENDING_KEY)
    }
  }

  const signUp = async ({ fullName, email, password, role }: { fullName: string; email: string; password: string; role: UserRole }) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: getAuthCallbackUrl(),
        data: {
          full_name: fullName,
          role,
        },
      },
    })

    if (error) throw error

    if (data.session && data.user) {
      // Email confirmation is OFF — session is returned immediately.
      const { error: profileError } = await supabase.from('profiles').upsert(
        { user_id: data.user.id, role, full_name: fullName },
        { onConflict: 'user_id' }
      )
      if (profileError) throw profileError
      setDialogOpen(false)
    } else if (data.user && !data.session) {
      // Email confirmation is ON — session is null until the user clicks the link.
      // Surface a "check your email" state instead of closing the dialog.
      // The profiles row is created immediately by handle_new_user on auth.users INSERT.
      setPendingConfirmationEmail(email)
    } else {
      // Unexpected state — close and let the user retry.
      setDialogOpen(false)
    }
  }

  const signOut = async () => {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
    setProfile(null)
    setSession(null)
    setPendingConfirmationEmail(null)
  }

  const resendConfirmation = async (email: string) => {
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: getAuthCallbackUrl() },
    })
    if (error) throw error
  }

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      profile,
      loading,
      dialogOpen,
      dialogMode,
      preferredRole,
      pendingGitHubStats,
      pendingConfirmationEmail,
      openLogin,
      openSignup,
      closeDialog,
      signIn,
      signUp,
      signOut,
      refreshProfile,
      connectGitHub,
      clearPendingGitHubStats,
      resendConfirmation,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dialogMode, dialogOpen, loading, pendingConfirmationEmail, pendingGitHubStats, preferredRole, profile, session]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }

  return context
}
