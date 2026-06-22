import { useEffect, useRef } from 'react';
import { escrowConfig } from '../config';

export default function EscrowSection() {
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
      id="escrow"
      style={{
        position: 'relative',
        width: '100%',
        padding: '120px 6vw',
        background: '#0C0D11',
        zIndex: 2,
      }}
    >
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        {/* Section label */}
        <p
          className="reveal font-mono"
          style={{
            fontSize: '12px',
            fontWeight: 500,
            color: '#E8A045',
            textTransform: 'uppercase',
            letterSpacing: '0.1em',
            marginBottom: '16px',
            textAlign: 'center',
          }}
        >
          {escrowConfig.sectionLabel}
        </p>

        {/* H2 */}
        <h2
          className="reveal font-display"
          style={{
            fontSize: 'clamp(32px, 4vw, 48px)',
            fontWeight: 700,
            color: '#F0EEE8',
            lineHeight: 1.2,
            letterSpacing: '-0.02em',
            marginBottom: '64px',
            textAlign: 'center',
          }}
        >
          {escrowConfig.title}
        </h2>

        {/* Milestone tracker */}
        <div
          className="reveal"
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'center',
            gap: '0',
            marginBottom: '80px',
            position: 'relative',
          }}
        >
          {/* Connecting line */}
          <div
            style={{
              position: 'absolute',
              top: '20px',
              left: '12.5%',
              right: '12.5%',
              height: '2px',
              background: 'rgba(255,255,255,0.07)',
              zIndex: 0,
            }}
          />
          <div
            style={{
              position: 'absolute',
              top: '20px',
              left: '12.5%',
              width: '50%',
              height: '2px',
              background: '#E8A045',
              zIndex: 0,
            }}
          />

          {escrowConfig.milestones.map((milestone, i) => {
            const isCompleted = milestone.status === 'completed';
            const isActive = milestone.status === 'active';

            return (
              <div
                key={i}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  flex: 1,
                  position: 'relative',
                  zIndex: 1,
                }}
              >
                {/* Circle node */}
                <div
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    background: isCompleted || isActive ? '#E8A045' : '#1C1E27',
                    border: isActive ? '2px solid #E8A045' : `2px solid ${isCompleted ? '#E8A045' : 'rgba(255,255,255,0.1)'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '16px',
                    boxShadow: isActive ? '0 0 20px rgba(232,160,69,0.4)' : 'none',
                    transition: 'all 0.3s ease',
                  }}
                >
                  {isCompleted && (
                    <span style={{ color: '#0C0D11', fontSize: '16px', fontWeight: 700 }}>✓</span>
                  )}
                  {isActive && (
                    <span style={{ color: '#0C0D11', fontSize: '14px', fontWeight: 700 }}>●</span>
                  )}
                  {!isCompleted && !isActive && (
                    <span style={{ color: '#55534F', fontSize: '12px' }}>{i + 1}</span>
                  )}
                </div>

                {/* Label */}
                <span
                  className="font-display"
                  style={{
                    fontSize: '15px',
                    fontWeight: 600,
                    color: isActive ? '#F0EEE8' : '#8A8780',
                    marginBottom: '8px',
                  }}
                >
                  {milestone.label}
                </span>

                {/* Funded badge */}
                {isCompleted && (
                  <span
                    className="font-mono"
                    style={{
                      fontSize: '10px',
                      color: '#4CAF82',
                      textTransform: 'uppercase',
                      letterSpacing: '0.08em',
                      padding: '3px 10px',
                      background: 'rgba(76,175,130,0.12)',
                      borderRadius: '999px',
                    }}
                  >
                    Funded ✓
                  </span>
                )}
                {isActive && (
                  <span
                    className="font-mono"
                    style={{
                      fontSize: '10px',
                      color: '#E8A045',
                      textTransform: 'uppercase',
                      letterSpacing: '0.08em',
                      padding: '3px 10px',
                      background: 'rgba(232,160,69,0.12)',
                      borderRadius: '999px',
                    }}
                  >
                    In Progress
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Trust points */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '32px',
          }}
        >
          {escrowConfig.trustPoints.map((point, i) => (
            <div
              key={i}
              className="reveal"
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '16px',
                padding: '24px',
                background: '#13141A',
                border: '1px solid rgba(255,255,255,0.07)',
                borderRadius: '16px',
              }}
            >
              <span style={{ fontSize: '20px', color: '#E8A045', lineHeight: 1 }}>
                {point.icon}
              </span>
              <p
                className="font-body"
                style={{
                  fontSize: '15px',
                  color: '#F0EEE8',
                  lineHeight: 1.5,
                  margin: 0,
                }}
              >
                {point.text}
              </p>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        @media (max-width: 768px) {
          #escrow .reveal:last-child > div {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </section>
  );
}
