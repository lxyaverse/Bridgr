import { useEffect, useRef } from 'react';
import { pricingConfig } from '../config';

export default function Pricing() {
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
      id="pricing"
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
            textAlign: 'center',
          }}
        >
          {pricingConfig.sectionLabel}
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
          {pricingConfig.title}
        </h2>

        {/* Cards grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '24px',
            alignItems: 'stretch',
          }}
        >
          {pricingConfig.tiers.map((tier, i) => {
            const isPro = tier.popular;

            return (
              <div
                key={i}
                className="reveal card-hover"
                style={{
                  background: '#13141A',
                  border: isPro ? '2px solid #E8A045' : '1px solid rgba(255,255,255,0.07)',
                  borderRadius: '20px',
                  padding: '36px 32px',
                  position: 'relative',
                  display: 'flex',
              flexDirection: 'column',
                  transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                  boxShadow: isPro ? '0 0 40px rgba(232,160,69,0.15)' : '0 1px 3px rgba(0,0,0,0.4), 0 8px 24px rgba(0,0,0,0.3)',
                }}
              >
                {/* Popular badge */}
                {isPro && (
                  <span
                    className="font-mono"
                    style={{
                      position: 'absolute',
                      top: '-12px',
                      right: '24px',
                      fontSize: '11px',
                      fontWeight: 500,
                      color: '#0C0D11',
                      background: '#E8A045',
                      padding: '6px 14px',
                      borderRadius: '999px',
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                    }}
                  >
                    Most Popular
                  </span>
                )}

                {/* Tier name */}
                <p
                  className="font-display"
                  style={{
                    fontSize: '18px',
                    fontWeight: 600,
                    color: '#F0EEE8',
                    marginBottom: '8px',
                  }}
                >
                  {tier.name}
                </p>

                {/* Token count */}
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginBottom: '4px' }}>
                  <span
                    className="font-display"
                    style={{
                      fontSize: '48px',
                      fontWeight: 700,
                      color: '#F0EEE8',
                      lineHeight: 1,
                    }}
                  >
                    {tier.tokens}
                  </span>
                  <span
                    className="font-body"
                    style={{
                      fontSize: '14px',
                      color: '#8A8780',
                    }}
                  >
                    tokens
                  </span>
                </div>

                {/* Price */}
                <p
                  className="font-display"
                  style={{
                    fontSize: '28px',
                    fontWeight: 700,
                    color: '#E8A045',
                    marginBottom: '24px',
                  }}
                >
                  {tier.price}
                </p>

                {/* Features */}
                <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 32px', flex: 1 }}>
                  {tier.features.map((feature, j) => (
                    <li
                      key={j}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '10px',
                        marginBottom: '10px',
                        fontSize: '14px',
                        color: '#8A8780',
                        lineHeight: 1.5,
                      }}
                    >
                      <span style={{ color: '#4CAF82', fontSize: '14px', flexShrink: 0, marginTop: '1px' }}>✓</span>
                      {feature}
                    </li>
                  ))}
                </ul>

                {/* CTA */}
                <button
                  className="font-body"
                  style={{
                    width: '100%',
                    background: isPro ? '#E8A045' : 'transparent',
                    border: isPro ? 'none' : '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '10px',
                    padding: '14px',
                    color: isPro ? '#0C0D11' : '#F0EEE8',
                    fontSize: '14px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                  onMouseEnter={(e) => {
                    if (isPro) {
                      e.currentTarget.style.filter = 'brightness(1.1)';
                      e.currentTarget.style.transform = 'translateX(2px)';
                    } else {
                      e.currentTarget.style.background = 'rgba(232,160,69,0.12)';
                      e.currentTarget.style.borderColor = 'rgba(232,160,69,0.3)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (isPro) {
                      e.currentTarget.style.filter = 'brightness(1)';
                      e.currentTarget.style.transform = 'translateX(0)';
                    } else {
                      e.currentTarget.style.background = 'transparent';
                      e.currentTarget.style.borderColor = 'rgba(255,255,255,0.12)';
                    }
                  }}
                >
                  {tier.cta}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <style>{`
        @media (max-width: 768px) {
          #pricing > div > div:last-child {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </section>
  );
}
