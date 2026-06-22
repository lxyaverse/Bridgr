import { useEffect, useRef } from 'react';
import { howItWorksConfig } from '../config';

export default function HowItWorks() {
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
      id="how-it-works"
      style={{
        position: 'relative',
        width: '100%',
        padding: '120px 6vw',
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
          }}
        >
          {howItWorksConfig.sectionLabel}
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
          }}
        >
          {howItWorksConfig.title}
        </h2>

        {/* Cards grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '24px',
            position: 'relative',
          }}
        >
          {/* Dotted connecting line on desktop */}
          <div
            className="how-connect-line"
            style={{
              position: 'absolute',
              top: '48px',
              left: '16.66%',
              right: '16.66%',
              height: '1px',
              borderTop: '1px dashed rgba(232,160,69,0.25)',
              zIndex: 0,
            }}
          />

          {howItWorksConfig.steps.map((step, i) => (
            <div
              key={i}
              className="reveal card-hover"
              style={{
                background: '#13141A',
                border: '1px solid rgba(255,255,255,0.07)',
                borderRadius: '20px',
                padding: '36px 32px',
                position: 'relative',
                zIndex: 1,
                transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                cursor: 'default',
              }}
            >
              {/* Number */}
              <span
                className="font-mono"
                style={{
                  fontSize: '36px',
                  fontWeight: 500,
                  color: '#E8A045',
                  display: 'block',
                  marginBottom: '20px',
                  lineHeight: 1,
                }}
              >
                {step.number}
              </span>

              {/* Glyph */}
              <span
                style={{
                  fontSize: '24px',
                  color: 'rgba(232,160,69,0.4)',
                  display: 'block',
                  marginBottom: '16px',
                }}
              >
                {step.glyph}
              </span>

              {/* Title */}
              <h3
                className="font-display"
                style={{
                  fontSize: '20px',
                  fontWeight: 600,
                  color: '#F0EEE8',
                  marginBottom: '12px',
                  lineHeight: 1.3,
                }}
              >
                {step.title}
              </h3>

              {/* Description */}
              <p
                className="font-body"
                style={{
                  fontSize: '15px',
                  lineHeight: 1.7,
                  color: '#8A8780',
                }}
              >
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        @media (max-width: 768px) {
          .how-connect-line { display: none !important; }
        }
      `}</style>
    </section>
  );
}
