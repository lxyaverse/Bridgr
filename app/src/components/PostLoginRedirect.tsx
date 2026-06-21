import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/lib/auth-context'
import { getDashboardPath, resolveUserRole } from '@/lib/auth-routes'

/**
 * Sends authenticated users away from the public marketing landing page (`/`)
 * to their role-specific dashboard. Public routes like `/profile/:id` are untouched.
 */
export default function PostLoginRedirect() {
  const { session, profile, loading } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    if (loading || !session || location.pathname !== '/') return

    const role = resolveUserRole(profile, session.user.user_metadata)
    navigate(getDashboardPath(role), { replace: true })
  }, [loading, session, profile, location.pathname, navigate])

  return null
}
