import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { navigationConfig } from '../config'
import { useAuth } from '@/lib/auth-context'
import { getDashboardPath, resolveUserRole } from '@/lib/auth-routes'

export default function Navigation() {
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const navRef = useRef<HTMLElement>(null)
  const { session, profile, openLogin, openSignup, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const userRole = resolveUserRole(profile, session?.user.user_metadata)
  const dashboardHref = getDashboardPath(userRole)

  const isLanding = location.pathname === '/'
  const isDashboard = location.pathname.startsWith('/dashboard')

  // On authenticated app routes, DashboardShell renders its own top bar.
  // Return null here to avoid duplicate/overlapping navigation headers.
  const isAppRoute =
    location.pathname.startsWith('/dashboard') ||
    location.pathname.startsWith('/contracts') ||
    location.pathname === '/payout-details' ||
    location.pathname === '/auth/callback'

  useEffect(() => {
    const onScroll = () => { setScrolled(window.scrollY > 40) }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Smooth-scroll to section IDs on the landing page, navigate there first if on another route.
  const handleNavClick = (targetId: string) => {
    setMobileOpen(false)
    if (!isLanding) {
      navigate('/')
      // Wait for navigation to settle, then scroll.
      setTimeout(() => {
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' })
      }, 100)
    } else {
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' })
    }
  }

  const handleSignOut = async () => {
    setMobileOpen(false)
    await signOut()
    navigate('/')
  }

  if (!navigationConfig.brandMark && navigationConfig.links.length === 0) return null
  // Defer to DashboardShell's header on authenticated app routes.
  if (isAppRoute) return null

  return (
    <>
      <nav
        ref={navRef}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          zIndex: 100,
          padding: '16px 4vw',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
          backgroundColor: (scrolled || isDashboard) ? 'rgba(12, 13, 17, 0.85)' : 'transparent',
          backdropFilter: (scrolled || isDashboard) ? 'blur(16px)' : 'none',
          WebkitBackdropFilter: (scrolled || isDashboard) ? 'blur(16px)' : 'none',
          borderBottom: '1px solid transparent',
        }}
      >
        {/* Amber gradient line under nav */}
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            width: '100%',
            height: '1px',
            background: 'linear-gradient(90deg, transparent 0%, rgba(232,160,69,0.6) 50%, transparent 100%)',
            opacity: (scrolled || isDashboard) ? 1 : 0,
            transition: 'opacity 0.4s ease',
            pointerEvents: 'none',
          }}
        />

        {/* Logo */}
        <Link
          to="/"
          className="font-display flex items-center gap-2"
          style={{
            fontFamily: "'Sora', sans-serif",
            fontSize: '18px',
            fontWeight: 700,
            letterSpacing: '-0.02em',
            color: '#F0EEE8',
            textDecoration: 'none',
          }}
        >
          <span style={{ color: '#E8A045', fontSize: '14px' }}>◆</span>
          {navigationConfig.brandMark}
        </Link>

        {/* Desktop links */}
        <div className="nav-desktop" style={{ display: 'flex', gap: '32px', alignItems: 'center' }}>
          {/* Desktop links — shown only to unauthenticated users on the landing/public pages */}
          {!session && navigationConfig.links.map((item) => (
            <button
              key={item.targetId}
              onClick={() => handleNavClick(item.targetId)}
              className="font-body"
              style={{
                background: 'none',
                border: 'none',
                color: '#8A8780',
                fontSize: '14px',
                fontFamily: "'DM Sans', sans-serif",
                letterSpacing: '0.01em',
                cursor: 'pointer',
                transition: 'color 0.2s ease',
                padding: '6px 0',
              }}
              onMouseEnter={(e) => { (e.target as HTMLElement).style.color = '#F0EEE8' }}
              onMouseLeave={(e) => { (e.target as HTMLElement).style.color = '#8A8780' }}
            >
              {item.label}
            </button>
          ))}

          {/* CTA buttons */}
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginLeft: '16px' }}>
            {session ? (
              <>
                {/* Dashboard link */}
                <Link
                  to={dashboardHref}
                  className="font-body"
                  style={{
                    background: 'transparent',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '8px',
                    padding: '8px 18px',
                    color: '#F0EEE8',
                    fontSize: '13px',
                    fontFamily: "'DM Sans', sans-serif",
                    fontWeight: 500,
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    textDecoration: 'none',
                    display: 'inline-block',
                  }}
                >
                  Dashboard
                </Link>
                {/* Sign out */}
                <button
                  className="font-body"
                  style={{
                    background: 'transparent',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '8px',
                    padding: '8px 18px',
                    color: '#8A8780',
                    fontSize: '13px',
                    fontFamily: "'DM Sans', sans-serif",
                    fontWeight: 500,
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                  }}
                  onClick={handleSignOut}
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <button
                  className="font-body"
                  style={{
                    background: 'transparent',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '8px',
                    padding: '8px 18px',
                    color: '#F0EEE8',
                    fontSize: '13px',
                    fontFamily: "'DM Sans', sans-serif",
                    fontWeight: 500,
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                  }}
                  onClick={openLogin}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(232,160,69,0.12)'
                    e.currentTarget.style.borderColor = 'rgba(232,160,69,0.3)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'transparent'
                    e.currentTarget.style.borderColor = 'rgba(255,255,255,0.12)'
                  }}
                >
                  Sign in
                </button>
                <button
                  className="font-body"
                  style={{
                    background: '#E8A045',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '8px 18px',
                    color: '#0C0D11',
                    fontSize: '13px',
                    fontFamily: "'DM Sans', sans-serif",
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                  onClick={() => openSignup('client')}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.filter = 'brightness(1.1)'
                    e.currentTarget.style.transform = 'translateX(2px)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.filter = 'brightness(1)'
                    e.currentTarget.style.transform = 'translateX(0)'
                  }}
                >
                  Post a Project <span style={{ fontSize: '14px' }}>→</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Mobile hamburger */}
        <button
          className="nav-mobile-btn"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle navigation"
          style={{ display: 'none', background: 'none', border: 'none', color: '#F0EEE8', fontSize: '24px', cursor: 'pointer', padding: '4px' }}
        >
          {mobileOpen ? '✕' : '☰'}
        </button>
      </nav>

      {/* Mobile overlay */}
      <div
        className="nav-mobile-overlay"
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(12,13,17,0.98)',
          backdropFilter: 'blur(20px)',
          zIndex: 99,
          display: mobileOpen ? 'flex' : 'none',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '28px',
        }}
      >
        {/* Mobile links — shown only to unauthenticated users */}
        {!session && navigationConfig.links.map((item) => (
          <button
            key={item.targetId}
            onClick={() => handleNavClick(item.targetId)}
            className="font-display"
            style={{ background: 'none', border: 'none', color: '#F0EEE8', fontSize: '24px', fontFamily: "'Sora', sans-serif", fontWeight: 600, cursor: 'pointer' }}
          >
            {item.label}
          </button>
        ))}

        <div style={{ display: 'flex', gap: '16px', marginTop: '24px' }}>
          {session ? (
            <>
              <Link
                to={dashboardHref}
                onClick={() => setMobileOpen(false)}
                style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '8px', padding: '12px 24px', color: '#F0EEE8', fontSize: '14px', textDecoration: 'none' }}
              >
                Dashboard
              </Link>
              <button
                onClick={handleSignOut}
                style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '8px', padding: '12px 24px', color: '#8A8780', fontSize: '14px', cursor: 'pointer' }}
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => { setMobileOpen(false); openLogin() }}
                style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '8px', padding: '12px 24px', color: '#F0EEE8', fontSize: '14px', cursor: 'pointer' }}
              >
                Sign in
              </button>
              <button
                onClick={() => { setMobileOpen(false); openSignup('client') }}
                style={{ background: '#E8A045', border: 'none', borderRadius: '8px', padding: '12px 24px', color: '#0C0D11', fontSize: '14px', fontWeight: 600, cursor: 'pointer' }}
              >
                Post a Project →
              </button>
            </>
          )}
        </div>
      </div>
    </>
  )
}
