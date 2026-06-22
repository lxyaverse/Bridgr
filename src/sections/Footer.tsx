import { useEffect, useRef } from 'react';
import { footerConfig } from '../config';

export default function Footer() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.querySelectorAll('.reveal').forEach((el, i) => {
              (el as HTMLElement).style.transitionDelay = `${i * 60}ms`;
              el.classList.add('revealed');
            });
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );

    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <footer
      ref={sectionRef}
      id="footer"
      style={{
        position: 'relative',
        width: '100%',
        background: '#13141A',
        borderTop: '1px solid rgba(255,255,255,0.07)',
        zIndex: 2,
      }}
    >
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '72px 6vw 40px' }}>
        {/* 4-column layout */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1.5fr repeat(3, 1fr)',
            gap: '48px',
            marginBottom: '56px',
          }}
        >
          {/* Brand column */}
          <div className="reveal">
            <div
              style={{
                fontFamily: "'Sora', sans-serif",
                fontSize: '20px',
                fontWeight: 700,
                letterSpacing: '-0.02em',
                color: '#F0EEE8',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '12px',
              }}
            >
              <span style={{ color: '#E8A045', fontSize: '16px' }}>◆</span>
              {footerConfig.brandName}
            </div>
            <p
              className="font-body"
              style={{
                fontSize: '14px',
                lineHeight: 1.6,
                color: '#55534F',
                marginBottom: '20px',
              }}
            >
              {footerConfig.tagline}
            </p>
            {/* Social icons as text glyphs */}
            <div style={{ display: 'flex', gap: '12px' }}>
              {['𝕏', 'in', '▶'].map((icon, i) => (
                <a
                  key={i}
                  href="#"
                  aria-label={`Social link ${i + 1}`}
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '8px',
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.07)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#8A8780',
                    fontSize: '14px',
                    textDecoration: 'none',
                    transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.color = '#F0EEE8';
                    e.currentTarget.style.borderColor = 'rgba(255,255,255,0.14)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.color = '#8A8780';
                    e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)';
                  }}
                >
                  {icon}
                </a>
              ))}
            </div>
          </div>

          {/* Link columns */}
          {footerConfig.columns.map((col, i) => (
            <div key={i} className="reveal">
              <p
                className="font-mono"
                style={{
                  fontSize: '11px',
                  fontWeight: 500,
                  color: '#55534F',
                  textTransform: 'uppercase',
                  letterSpacing: '0.15em',
                  marginBottom: '20px',
                }}
              >
                {col.heading}
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {col.entries.map((entry, j) =>
                  entry.href ? (
                    <a
                      key={j}
                      href={entry.href}
                      className="font-body"
                      style={{
                        fontSize: '14px',
                        color: '#8A8780',
                        textDecoration: 'none',
                        transition: 'color 0.2s ease',
                        lineHeight: 1.5,
                      }}
                      onMouseEnter={(e) => {
                        (e.target as HTMLElement).style.color = '#F0EEE8';
                      }}
                      onMouseLeave={(e) => {
                        (e.target as HTMLElement).style.color = '#8A8780';
                      }}
                    >
                      {entry.text}
                    </a>
                  ) : (
                    <span
                      key={j}
                      className="font-body"
                      style={{
                        fontSize: '14px',
                        color: '#8A8780',
                        lineHeight: 1.5,
                        whiteSpace: 'pre-line',
                      }}
                    >
                      {entry.text}
                    </span>
                  )
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingTop: '24px',
            borderTop: '1px solid rgba(255,255,255,0.07)',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <p
            className="font-body"
            style={{
              fontSize: '13px',
              color: '#55534F',
              margin: 0,
            }}
          >
            {footerConfig.copyright}
          </p>
          <p
            className="font-mono"
            style={{
              fontSize: '12px',
              color: '#E8A045',
              letterSpacing: '0.08em',
              margin: 0,
            }}
          >
            Fair. Fast. Freelance.
          </p>
        </div>
      </div>

      <style>{`
        @media (max-width: 768px) {
          footer > div > div:first-child {
            grid-template-columns: 1fr 1fr !important;
          }
        }
        @media (max-width: 480px) {
          footer > div > div:first-child {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </footer>
  );
}
