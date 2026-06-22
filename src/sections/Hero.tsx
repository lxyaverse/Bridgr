import { useEffect, useRef } from 'react';
import { heroConfig } from '../config';
import { useAuth } from '@/lib/auth-context';

export default function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const { openSignup } = useAuth();

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.querySelectorAll('.hero-word').forEach((el, i) => {
              (el as HTMLElement).style.animationDelay = `${i * 50}ms`;
            });
            entry.target.querySelectorAll('.hero-fade').forEach((el, i) => {
              (el as HTMLElement).style.transitionDelay = `${300 + i * 100}ms`;
              (el as HTMLElement).classList.add('revealed');
            });
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.2 }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => observer.disconnect();
  }, []);

  const titleWords1 = heroConfig.titleLine1.split(' ');
  const titleWords2 = heroConfig.titleLine2.split(' ');

  return (
    <section
      ref={sectionRef}
      id="hero"
      style={{
        position: 'relative',
        width: '100%',
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '120px 6vw 80px',
        overflow: 'hidden',
      }}
    >
      {/* Radial amber glow */}
      <div
        style={{
          position: 'absolute',
          bottom: '-20%',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '800px',
          height: '600px',
          background: 'radial-gradient(ellipse at center, rgba(232,160,69,0.08) 0%, transparent 70%)',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      {/* Dot grid */}
      <div
        className="dot-grid"
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0.6,
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      <div
        style={{
          position: 'relative',
          zIndex: 1,
          maxWidth: '720px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
        }}
      >
        {/* Eyebrow badge */}
        <div
          className="hero-fade reveal"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 14px',
            borderRadius: '999px',
            background: 'rgba(232,160,69,0.12)',
            border: '1px solid rgba(232,160,69,0.2)',
            marginBottom: '32px',
          }}
        >
          <span
            className="font-mono"
            style={{
              fontSize: '11px',
              fontWeight: 500,
              color: '#E8A045',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
            }}
          >
            {heroConfig.eyebrow}
          </span>
        </div>

        {/* H1 */}
        <h1
          style={{
            fontFamily: "'Sora', sans-serif",
            fontSize: 'clamp(52px, 7vw, 88px)',
            fontWeight: 700,
            lineHeight: 1.1,
            letterSpacing: '-0.03em',
            marginBottom: '24px',
            color: '#F0EEE8',
          }}
        >
          <span style={{ display: 'block' }}>
            {titleWords1.map((word, i) => (
              <span key={i} className="hero-word" style={{ marginRight: '0.25em' }}>
                {word}
              </span>
            ))}
          </span>
          <span style={{ display: 'block', color: '#E8A045' }}>
            {titleWords2.map((word, i) => (
              <span key={i} className="hero-word" style={{ marginRight: '0.25em' }}>
                {word}
              </span>
            ))}
          </span>
        </h1>

        {/* Subhead */}
        <p
          className="hero-fade reveal font-body"
          style={{
            fontSize: '18px',
            lineHeight: 1.6,
            color: '#8A8780',
            maxWidth: '520px',
            marginBottom: '36px',
          }}
        >
          {heroConfig.description}
        </p>

        {/* CTA Row */}
        <div
          className="hero-fade reveal"
          style={{
            display: 'flex',
            gap: '20px',
            alignItems: 'center',
            flexWrap: 'wrap',
            marginBottom: '48px',
          }}
        >
          <button
            className="font-body"
            style={{
              background: '#E8A045',
              border: 'none',
              borderRadius: '10px',
              padding: '14px 28px',
              color: '#0C0D11',
              fontSize: '15px',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.filter = 'brightness(1.1)';
              e.currentTarget.style.transform = 'translateX(2px)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.filter = 'brightness(1)';
              e.currentTarget.style.transform = 'translateX(0)';
            }}
            onClick={() => openSignup('client')}
          >
            {heroConfig.ctaPrimary}
          </button>
          <button
            className="font-body"
            style={{
              background: 'transparent',
              border: 'none',
              color: '#8A8780',
              fontSize: '15px',
              fontWeight: 500,
              cursor: 'pointer',
              transition: 'color 0.2s ease',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
            onMouseEnter={(e) => {
              (e.target as HTMLElement).style.color = '#F0EEE8';
            }}
            onMouseLeave={(e) => {
              (e.target as HTMLElement).style.color = '#8A8780';
            }}
            onClick={() => openSignup('freelancer')}
          >
            {heroConfig.ctaSecondary}
          </button>
        </div>

        {/* Stat strip */}
        <div
          className="hero-fade reveal"
          style={{
            display: 'flex',
            gap: '0',
            alignItems: 'center',
            flexWrap: 'wrap',
          }}
        >
          {['Supabase auth', 'Real profiles', 'Real briefs', 'RLS enabled'].map((stat, i) => (
            <span key={i} style={{ display: 'flex', alignItems: 'center' }}>
              <span
                className="font-mono"
                style={{
                  fontSize: '12px',
                  color: '#55534F',
                  letterSpacing: '0.02em',
                }}
              >
                {stat}
              </span>
              {i < 3 && (
                <span
                  style={{
                    color: '#55534F',
                    margin: '0 12px',
                    fontSize: '12px',
                  }}
                >
                  ·
                </span>
              )}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
