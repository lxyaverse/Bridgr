import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/lib/auth-context'
import { getDashboardPath, resolveUserRole } from '@/lib/auth-routes'
import type { UserRole } from '@/lib/forms'

interface Props {
  children: React.ReactNode
  requiredRole?: UserRole
}

/**
 * Wraps a route so that:
 *  - Unauthenticated users are redirected to / (which opens the login dialog)
 *  - Authenticated users with the wrong role are redirected to their own dashboard
 *
 * While the auth context is still loading we show nothing (avoids flicker).
 */
export default function ProtectedRoute({ children, requiredRole }: Props) {
  const { session, profile, loading, openLogin } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0C0D11]">
        <span className="text-sm text-[#55534F]">Checking session…</span>
      </div>
    )
  }

  if (!session) {
    // Trigger the login dialog when the user lands directly on a protected URL,
    // then redirect home so they don't sit on a blank page.
    setTimeout(openLogin, 0)
    return <Navigate to="/" state={{ from: location }} replace />
  }

  if (requiredRole) {
    const userRole = resolveUserRole(profile, session.user.user_metadata)
    if (userRole !== requiredRole) {
      return <Navigate to={getDashboardPath(userRole)} replace />
    }
  }

  return <>{children}</>
}
