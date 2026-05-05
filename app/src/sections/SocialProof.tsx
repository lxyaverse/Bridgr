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

  const content = (
    <>
      <span
        className="reveal font-body"
        style={{
          fontSize: '13px',
          color: '#55534F',
          whiteSpace: 'nowrap',
        }}
      >
        {socialProofConfig.label}
      </span>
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
    </>
  );

  return (
    <section
      ref={sectionRef}
      style={{
        width: '100%',
        background: '#13141A',
        borderTop: '1px solid rgba(255,255,255,0.07)',
        borderBottom: '1px solid rgba(255,255,255,0.07)',
        padding: '28px 0',
        overflow: 'hidden',
      }}
    >
      {/* Desktop */}
      <div
        className="social-desktop"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 'clamp(24px, 4vw, 56px)',
          padding: '0 6vw',
          flexWrap: 'wrap',
        }}
      >
        {content}
      </div>

      {/* Mobile marquee */}
      <div
        className="social-mobile"
        style={{
          display: 'none',
          overflow: 'hidden',
          width: '100%',
        }}
      >
        <div
          className="marquee-track"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '40px',
            width: 'max-content',
            padding: '0 20px',
          }}
        >
          {content}
          {content}
        </div>
      </div>

      <style>{`
        @media (max-width: 480px) {
          .social-desktop { display: none !important; }
          .social-mobile { display: block !important; }
        }
      `}</style>
    </section>
  );
}
