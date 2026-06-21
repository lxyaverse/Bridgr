import { useEffect, useRef } from 'react';
import { finalCTAConfig } from '../config';
import { useAuth } from '@/lib/auth-context';

export default function FinalCTA() {
  const sectionRef = useRef<HTMLElement>(null);
  const { openSignup } = useAuth();

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.querySelectorAll('.reveal').forEach((el, i) => {
              (el as HTMLElement).style.transitionDelay = `${i * 100}ms`;
              el.classList.add('revealed');
            });
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.2 }
    );

    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="final-cta"
      style={{
        position: 'relative',
        width: '100%',
        padding: '140px 6vw',
        overflow: 'hidden',
        zIndex: 2,
      }}
    >
      {/* Radial amber glow */}
      <div
        style={{
          position: 'absolute',
          bottom: '-30%',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '900px',
          height: '700px',
          background: 'radial-gradient(ellipse at center, rgba(232,160,69,0.08) 0%, transparent 70%)',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      <div
        style={{
          position: 'relative',
          zIndex: 1,
          maxWidth: '680px',
          margin: '0 auto',
          textAlign: 'center',
        }}
      >
        <h2
          className="reveal font-display"
          style={{
            fontSize: 'clamp(36px, 5vw, 64px)',
            fontWeight: 700,
            color: '#F0EEE8',
            lineHeight: 1.15,
            letterSpacing: '-0.03em',
            marginBottom: '24px',
          }}
        >
          {finalCTAConfig.title}
        </h2>

        <p
          className="reveal font-body"
          style={{
            fontSize: '17px',
            lineHeight: 1.7,
            color: '#8A8780',
            marginBottom: '40px',
          }}
        >
          {finalCTAConfig.subtitle}
        </p>

        <div
          className="reveal"
          style={{
            display: 'flex',
            gap: '16px',
            alignItems: 'center',
            justifyContent: 'center',
            flexWrap: 'wrap',
          }}
        >
          <button
            className="font-body"
            style={{
              background: '#E8A045',
              border: 'none',
              borderRadius: '10px',
              padding: '14px 32px',
              color: '#0C0D11',
              fontSize: '15px',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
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
            {finalCTAConfig.ctaPrimary}
          </button>
          <button
            className="font-body"
            style={{
              background: 'transparent',
              border: '1px solid rgba(255,255,255,0.12)',
              borderRadius: '10px',
              padding: '14px 32px',
              color: '#F0EEE8',
              fontSize: '15px',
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
            onClick={() => openSignup('freelancer')}
          >
            {finalCTAConfig.ctaSecondary}
          </button>
        </div>
      </div>
    </section>
  );
}
