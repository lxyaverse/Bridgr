import { useEffect, useRef } from 'react';
import { forFreelancersConfig } from '../config';

export default function ForFreelancers() {
  const sectionRef = useRef<HTMLElement>(null);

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
      id="for-freelancers"
      style={{
        position: 'relative',
        width: '100%',
        padding: '120px 6vw',
        zIndex: 2,
      }}
    >
      <div
        style={{
          maxWidth: '1200px',
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '64px',
          alignItems: 'center',
        }}
      >
        {/* Left: UI mockups */}
        <div className="reveal" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Token wallet card */}
          <div
            className="card-hover"
            style={{
              background: 'rgba(232,160,69,0.08)',
              border: '1px solid rgba(232,160,69,0.18)',
              borderRadius: '16px',
              padding: '28px',
              transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ color: '#E8A045', fontSize: '18px' }}>◆</span>
                <span className="font-display" style={{ fontSize: '16px', fontWeight: 600, color: '#F0EEE8' }}>
                  12 tokens
                </span>
              </div>
              <span className="font-mono" style={{ fontSize: '11px', color: '#E8A045', background: 'rgba(232,160,69,0.12)', padding: '4px 10px', borderRadius: '6px' }}>
                Wallet
              </span>
            </div>
            <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.05)', borderRadius: '3px', marginBottom: '10px', overflow: 'hidden' }}>
              <div style={{ width: '60%', height: '100%', background: '#E8A045', borderRadius: '3px' }} />
            </div>
            <p className="font-mono" style={{ fontSize: '11px', color: '#55534F' }}>
              1 token per proposal
            </p>
          </div>

          {/* Match card */}
          <div
            className="card-hover"
            style={{
              background: '#13141A',
              border: '1px solid rgba(255,255,255,0.07)',
              borderRadius: '16px',
              padding: '28px',
              transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <h4 className="font-display" style={{ fontSize: '16px', fontWeight: 600, color: '#F0EEE8' }}>
                SaaS Analytics Dashboard
              </h4>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <span style={{ color: '#E8A045', fontSize: '14px' }}>◎</span>
                <span className="font-mono" style={{ fontSize: '13px', color: '#E8A045', fontWeight: 500 }}>
                  94% match
                </span>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '6px', marginBottom: '20px', flexWrap: 'wrap' }}>
              {['React', 'D3.js', 'Node'].map((tag) => (
                <span
                  key={tag}
                  className="font-mono"
                  style={{
                    fontSize: '10px',
                    color: '#8A8780',
                    background: 'rgba(255,255,255,0.05)',
                    padding: '3px 8px',
                    borderRadius: '4px',
                  }}
                >
                  {tag}
                </span>
              ))}
            </div>
            <button
              className="font-body"
              style={{
                width: '100%',
                background: 'rgba(232,160,69,0.12)',
                border: '1px solid rgba(232,160,69,0.25)',
                borderRadius: '8px',
                padding: '10px',
                color: '#E8A045',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(232,160,69,0.2)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(232,160,69,0.12)';
              }}
            >
              Unlock & Apply →
            </button>
          </div>
        </div>

        {/* Right: Copy */}
        <div>
          <p
            className="reveal font-mono"
            style={{
              fontSize: '12px',
              fontWeight: 500,
              color: '#E8A045',
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
              marginBottom: '16px',
            }}
          >
            {forFreelancersConfig.sectionLabel}
          </p>

          <h2
            className="reveal font-display"
            style={{
              fontSize: 'clamp(28px, 3.5vw, 40px)',
              fontWeight: 700,
              color: '#F0EEE8',
              lineHeight: 1.2,
              letterSpacing: '-0.02em',
              marginBottom: '20px',
            }}
          >
            {forFreelancersConfig.title}
          </h2>

          <p
            className="reveal font-body"
            style={{
              fontSize: '16px',
              lineHeight: 1.7,
              color: '#8A8780',
              marginBottom: '32px',
            }}
          >
            {forFreelancersConfig.description}
          </p>

          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {forFreelancersConfig.bullets.map((bullet, i) => (
              <li
                key={i}
                className="reveal"
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '12px',
                  marginBottom: '14px',
                  fontSize: '15px',
                  color: '#F0EEE8',
                  lineHeight: 1.5,
                }}
              >
                <span style={{ color: '#E8A045', fontSize: '16px', lineHeight: 1.5, flexShrink: 0 }}>✓</span>
                {bullet.text}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <style>{`
        @media (max-width: 768px) {
          #for-freelancers > div {
            grid-template-columns: 1fr !important;
          }
          #for-freelancers > div > div:first-child {
            order: 2;
          }
          #for-freelancers > div > div:last-child {
            order: 1;
          }
        }
      `}</style>
    </section>
  );
}
