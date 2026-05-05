import { useEffect, useRef, useState } from 'react';
import { navigationConfig } from '../config';

export default function Navigation() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleNavClick = (id: string) => {
    setMobileOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  if (!navigationConfig.brandMark && navigationConfig.links.length === 0) {
    return null;
  }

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
          backgroundColor: scrolled ? 'rgba(12, 13, 17, 0.85)' : 'transparent',
          backdropFilter: scrolled ? 'blur(16px)' : 'none',
          WebkitBackdropFilter: scrolled ? 'blur(16px)' : 'none',
          borderBottom: scrolled ? '1px solid transparent' : '1px solid transparent',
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
            opacity: scrolled ? 1 : 0,
            transition: 'opacity 0.4s ease',
            pointerEvents: 'none',
          }}
        />

        {/* Logo */}
        <div
          className="font-display"
          style={{
            fontFamily: "'Sora', sans-serif",
            fontSize: '18px',
            fontWeight: 700,
            letterSpacing: '-0.02em',
            color: '#F0EEE8',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <span style={{ color: '#E8A045', fontSize: '14px' }}>◆</span>
          {navigationConfig.brandMark}
        </div>

        {/* Desktop Links */}
        <div
          className="nav-desktop"
          style={{
            display: 'flex',
            gap: '32px',
            alignItems: 'center',
          }}
        >
          {navigationConfig.links.map((item) => (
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
                transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                padding: '6px 0',
              }}
              onMouseEnter={(e) => {
                (e.target as HTMLElement).style.color = '#F0EEE8';
              }}
              onMouseLeave={(e) => {
                (e.target as HTMLElement).style.color = '#8A8780';
              }}
            >
              {item.label}
            </button>
          ))}

          {/* CTA Buttons */}
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginLeft: '16px' }}>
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
                transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(232,160,69,0.12)';
                e.currentTarget.style.borderColor = 'rgba(232,160,69,0.3)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.12)';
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
                transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.filter = 'brightness(1.1)';
                e.currentTarget.style.transform = 'translateX(2px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.filter = 'brightness(1)';
                e.currentTarget.style.transform = 'translateX(0)';
              }}
            >
              Post a Project <span style={{ fontSize: '14px' }}>→</span>
            </button>
          </div>
        </div>

        {/* Mobile Hamburger */}
        <button
          className="nav-mobile-btn"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle navigation"
          style={{
            display: 'none',
            background: 'none',
            border: 'none',
            color: '#F0EEE8',
            fontSize: '24px',
            cursor: 'pointer',
            padding: '4px',
          }}
        >
          {mobileOpen ? '✕' : '☰'}
        </button>
      </nav>

      {/* Mobile Nav Overlay */}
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
          gap: '32px',
          transition: 'opacity 0.3s ease',
          opacity: mobileOpen ? 1 : 0,
          pointerEvents: mobileOpen ? 'auto' : 'none',
        }}
      >
        {navigationConfig.links.map((item) => (
          <button
            key={item.targetId}
            onClick={() => handleNavClick(item.targetId)}
            className="font-display"
            style={{
              background: 'none',
              border: 'none',
              color: '#F0EEE8',
              fontSize: '24px',
              fontFamily: "'Sora', sans-serif",
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'color 0.2s ease',
            }}
          >
            {item.label}
          </button>
        ))}
        <div style={{ display: 'flex', gap: '16px', marginTop: '24px' }}>
          <button
            className="font-body"
            style={{
              background: 'transparent',
              border: '1px solid rgba(255,255,255,0.12)',
              borderRadius: '8px',
              padding: '12px 24px',
              color: '#F0EEE8',
              fontSize: '14px',
              fontFamily: "'DM Sans', sans-serif",
              fontWeight: 500,
              cursor: 'pointer',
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
              padding: '12px 24px',
              color: '#0C0D11',
              fontSize: '14px',
              fontFamily: "'DM Sans', sans-serif",
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Post a Project →
          </button>
        </div>
      </div>
    </>
  );
}
