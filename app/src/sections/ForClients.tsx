import { useEffect, useRef } from 'react';
import { forClientsConfig } from '../config';

export default function ForClients() {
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
      id="for-clients"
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
        {/* Left: Copy */}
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
            {forClientsConfig.sectionLabel}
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
            {forClientsConfig.title}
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
            {forClientsConfig.description}
          </p>

          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {forClientsConfig.bullets.map((bullet, i) => (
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

        {/* Right: Job post mockup card */}
        <div className="reveal" style={{ display: 'flex', justifyContent: 'center' }}>
          <div
            className="card-hover"
            style={{
              background: '#13141A',
              border: '1px solid rgba(255,255,255,0.07)',
              borderRadius: '20px',
              padding: '32px',
              width: '100%',
              maxWidth: '420px',
              boxShadow: '0 1px 3px rgba(0,0,0,0.4), 0 8px 24px rgba(0,0,0,0.3)',
              transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            {/* Project Title */}
            <h4
              className="font-display"
              style={{
                fontSize: '18px',
                fontWeight: 600,
                color: '#F0EEE8',
                marginBottom: '16px',
              }}
            >
              E-commerce Dashboard Refactor
            </h4>

            {/* Tags */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', flexWrap: 'wrap' }}>
              {['React', 'TypeScript', 'API'].map((tag) => (
                <span
                  key={tag}
                  className="font-mono"
                  style={{
                    fontSize: '11px',
                    fontWeight: 500,
                    color: '#8A8780',
                    background: 'rgba(255,255,255,0.05)',
                    padding: '4px 10px',
                    borderRadius: '6px',
                    border: '1px solid rgba(255,255,255,0.07)',
                  }}
                >
                  {tag}
                </span>
              ))}
            </div>

            {/* Meta row */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '16px',
                marginBottom: '20px',
              }}
            >
              <div>
                <p className="font-mono" style={{ fontSize: '10px', color: '#55534F', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '4px' }}>
                  Budget
                </p>
                <p className="font-display" style={{ fontSize: '16px', fontWeight: 600, color: '#F0EEE8' }}>
                  $2,400–$4,000
                </p>
              </div>
              <div>
                <p className="font-mono" style={{ fontSize: '10px', color: '#55534F', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '4px' }}>
                  Timeline
                </p>
                <p className="font-display" style={{ fontSize: '16px', fontWeight: 600, color: '#F0EEE8' }}>
                  3 weeks
                </p>
              </div>
            </div>

            {/* Status badge + avatars */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingTop: '16px',
                borderTop: '1px solid rgba(255,255,255,0.07)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 12px',
                  background: 'rgba(76,175,130,0.12)',
                  borderRadius: '999px',
                }}
              >
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#4CAF82', display: 'inline-block' }} />
                <span className="font-mono" style={{ fontSize: '11px', color: '#4CAF82', fontWeight: 500 }}>
                  Matched
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div style={{ display: 'flex', marginLeft: '8px' }}>
                  {[0, 1, 2].map((j) => (
                    <div
                      key={j}
                      style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '50%',
                        background: `hsl(${30 + j * 25}, 50%, ${45 + j * 8}%)`,
                        border: '2px solid #13141A',
                        marginLeft: j > 0 ? '-8px' : '0',
                        zIndex: 3 - j,
                      }}
                    />
                  ))}
                </div>
                <span className="font-mono" style={{ fontSize: '12px', color: '#55534F' }}>
                  +7 proposals
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 768px) {
          #for-clients > div {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </section>
  );
}
