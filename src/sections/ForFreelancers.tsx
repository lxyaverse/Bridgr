import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { forFreelancersConfig } from '../config';
import FreelancerProfileForm from '@/components/forms/FreelancerProfileForm';
import { useAuth } from '@/lib/auth-context';
import { getDashboardPath } from '@/lib/auth-routes';

export default function ForFreelancers() {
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
        {/* Left: Live form (guests only — freelancers use their dashboard) */}
        <div className="reveal" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {session && profile?.role === 'client' ? (
            <div className="rounded-[24px] border border-white/10 bg-[#11131a] p-6 text-sm text-[#8A8780]">
              <p className="font-medium text-[#F0EEE8]">Freelancer profiles are for freelancers</p>
              <p className="mt-2 leading-6">
                You're signed in as a client. Post briefs and review matches from your dashboard instead.
              </p>
              <Link
                to={getDashboardPath('client')}
                className="mt-4 inline-flex rounded-lg bg-[#E8A045] px-4 py-2 text-sm font-semibold text-[#0C0D11]"
              >
                Go to client dashboard →
              </Link>
            </div>
          ) : (
            <FreelancerProfileForm />
          )}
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
