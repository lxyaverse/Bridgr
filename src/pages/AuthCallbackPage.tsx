import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/lib/auth-context'
import { getDashboardPath, resolveUserRole } from '@/lib/auth-routes'

/**
 * Landing page for Supabase email-confirmation links (emailRedirectTo).
 * Waits for the client to exchange the URL hash for a session, then routes
 * the user to the correct role dashboard.
 */
export default function AuthCallbackPage() {
  const { session, profile, loading } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (loading) return

    if (!session) {
      // Hash may still be processing — give it a moment before bailing.
      const timeout = window.setTimeout(() => {
        setError('Confirmation link expired or invalid. Try signing in or request a new email.')
      }, 4000)
      return () => window.clearTimeout(timeout)
    }

    const role = resolveUserRole(profile, session.user.user_metadata)
    navigate(getDashboardPath(role), { replace: true })
  }, [loading, session, profile, navigate])

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0C0D11] px-4 text-center">
        <p className="font-display text-xl text-[#F0EEE8]">Could not confirm your email</p>
        <p className="mt-2 max-w-sm text-sm text-[#8A8780]">{error}</p>
        <a
          href="/"
          className="mt-8 inline-flex items-center rounded-lg border border-white/10 px-5 py-2.5 text-sm text-[#F0EEE8] transition hover:border-white/20"
        >
          Back to Bridgr
        </a>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#0C0D11]">
      <span className="text-sm text-[#55534F]">Confirming your email…</span>
    </div>
  )
}
