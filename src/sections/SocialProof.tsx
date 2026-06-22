import { useEffect, useRef } from 'react';
import { socialProofConfig } from '../config';

export default function SocialProof() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.querySelectorAll('.reveal').forEach((el) => {
              el.classList.add('revealed');
            });
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.3 }
    );

    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  const companyStyles: Record<string, React.CSSProperties> = {
    Notion: { fontWeight: 700, letterSpacing: '-0.02em' },
    Linear: { fontWeight: 600, letterSpacing: '-0.04em', fontStyle: 'italic' },
    Vercel: { fontWeight: 800, letterSpacing: '0.05em' },
    Loom: { fontWeight: 500, letterSpacing: '0.08em' },
    Stripe: { fontWeight: 600, letterSpacing: '-0.01em' },
  };

  return (
    <section
      ref={sectionRef}
      style={{
        position: 'relative',
        width: '100%',
        maxWidth: '100%',
        padding: 'clamp(32px, 6vw, 56px) 6vw',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          maxWidth: '1200px',
          margin: '0 auto',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 'clamp(16px, 3vw, 24px)',
        }}
      >
        <span
          className="reveal font-body"
          style={{
            fontSize: '13px',
            color: '#55534F',
            textAlign: 'center',
          }}
        >
          {socialProofConfig.label}
        </span>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexWrap: 'wrap',
            gap: 'clamp(20px, 4vw, 56px)',
            width: '100%',
          }}
        >
          {socialProofConfig.companies.map((company, i) => (
            <span
              key={i}
              className="reveal"
              style={{
                transitionDelay: `${100 + i * 60}ms`,
              }}
            >
              <span
                className="font-display"
                style={{
                  fontSize: 'clamp(16px, 2vw, 22px)',
                  color: '#8A8780',
                  ...companyStyles[company],
                }}
              >
                {company}
              </span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
