import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/lib/auth-context'
import { getDashboardPath, resolveUserRole } from '@/lib/auth-routes'

interface Props {
  children: React.ReactNode
  title: string
  subtitle?: string
}

export default function DashboardShell({ children, title, subtitle }: Props) {
  const { profile, session, signOut } = useAuth()
  const navigate = useNavigate()

  const handleSignOut = async () => {
    await signOut()
    navigate('/')
  }

  const userRole = resolveUserRole(profile, session?.user.user_metadata)
  const dashboardLink = getDashboardPath(userRole)

  return (
    <div className="min-h-screen bg-[#0C0D11]">
      {/* Top bar */}
      <header className="sticky top-0 z-50 border-b border-white/[0.07] bg-[#0C0D11]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          {/* Logo */}
          <Link
            to="/"
            className="flex items-center gap-2 font-display text-[17px] font-bold tracking-tight text-[#F0EEE8] transition-opacity hover:opacity-80"
          >
            <span className="text-[#E8A045] text-sm">◆</span>
            BRIDGR
          </Link>

          {/* Right side */}
          <div className="flex items-center gap-4">
            <Link
              to={dashboardLink}
              className="text-sm text-[#8A8780] transition-colors hover:text-[#F0EEE8]"
            >
              Dashboard
            </Link>
            {profile && (
              <span className="hidden rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-[#8A8780] sm:inline">
                {profile.full_name} · {profile.role}
              </span>
            )}
            <button
              onClick={handleSignOut}
              className="rounded-lg border border-white/10 px-4 py-1.5 text-sm text-[#8A8780] transition hover:border-white/20 hover:text-[#F0EEE8]"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      {/* Page header */}
      <div className="border-b border-white/[0.07] bg-[#11131a]">
        <div className="mx-auto max-w-7xl px-6 py-8">
          <p className="mb-1 font-mono text-xs uppercase tracking-[0.15em] text-[#E8A045]">
            {userRole === 'client' ? 'Client Dashboard' : 'Freelancer Dashboard'}
          </p>
          <h1 className="font-display text-3xl font-bold text-[#F0EEE8]">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-[#8A8780]">{subtitle}</p>}
        </div>
      </div>

      {/* Content */}
      <main className="mx-auto max-w-7xl px-6 py-10">{children}</main>
    </div>
  )
}
