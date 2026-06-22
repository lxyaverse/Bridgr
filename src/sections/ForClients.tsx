import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { forClientsConfig } from '../config';
import ProjectBriefForm from '@/components/forms/ProjectBriefForm';
import { useAuth } from '@/lib/auth-context';
import { getDashboardPath } from '@/lib/auth-routes';

export default function ForClients() {
  const { session, profile } = useAuth();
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

        {/* Right: Live form (guests only — clients use their dashboard) */}
        <div className="reveal" style={{ display: 'flex', justifyContent: 'center' }}>
          <div style={{ width: '100%', maxWidth: '480px' }}>
            {session && profile?.role === 'freelancer' ? (
              <div className="rounded-[24px] border border-white/10 bg-[#11131a] p-6 text-sm text-[#8A8780]">
                <p className="font-medium text-[#F0EEE8]">Client accounts post project briefs</p>
                <p className="mt-2 leading-6">
                  You're signed in as a freelancer. Browse matched briefs from your dashboard instead.
                </p>
                <Link
                  to={getDashboardPath('freelancer')}
                  className="mt-4 inline-flex rounded-lg bg-[#E8A045] px-4 py-2 text-sm font-semibold text-[#0C0D11]"
                >
                  Go to freelancer dashboard →
                </Link>
              </div>
            ) : (
              <ProjectBriefForm />
            )}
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
