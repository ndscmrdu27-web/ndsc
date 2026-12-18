import { useEffect, useState } from 'react';
import ndscLogo from '../../assets/ndsc-logo.png';
import { useAuth } from '../../context/AuthContext';
import './WelcomeOverlay.css';

const NEW_MEMBER_PARTICLES = [
  { left: '16%', bottom: '18%', delay: '0.2s', duration: '3.2s', size: 6 },
  { left: '24%', bottom: '32%', delay: '0.5s', duration: '3.6s', size: 4 },
  { left: '34%', bottom: '14%', delay: '0.8s', duration: '3.1s', size: 5 },
  { left: '44%', bottom: '22%', delay: '0.3s', duration: '3.4s', size: 4 },
  { left: '56%', bottom: '16%', delay: '0.6s', duration: '3.5s', size: 6 },
  { left: '66%', bottom: '28%', delay: '0.9s', duration: '3.2s', size: 4 },
  { left: '74%', bottom: '18%', delay: '0.4s', duration: '3.7s', size: 5 },
  { left: '82%', bottom: '30%', delay: '0.7s', duration: '3.3s', size: 4 },
];

export function WelcomeOverlay() {
  const { welcomeOverlay, dismissWelcomeOverlay } = useAuth();
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (!welcomeOverlay) {
      setExiting(false);
      return;
    }

    setExiting(false);

    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const fadeOutAt = reducedMotion ? 1050 : 3300;
    const finishAt = reducedMotion ? 1300 : 3800;

    const fadeTimer = window.setTimeout(() => {
      setExiting(true);
    }, fadeOutAt);

    const doneTimer = window.setTimeout(() => {
      dismissWelcomeOverlay();
    }, finishAt);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [welcomeOverlay, dismissWelcomeOverlay]);

  if (!welcomeOverlay) return null;

  const isNewMember = welcomeOverlay.mode === 'new';
  const prefixText = isNewMember
    ? 'Welcome to the Community'
    : 'Welcome Back';
  const supportingText = isNewMember
    ? 'Your journey with Nova DataScience Community starts here.'
    : 'Great to have you back with Nova DataScience Community.';

  return (
    <div
      key={welcomeOverlay.id}
      className={`ndsc-welcome-overlay ${
        isNewMember ? 'ndsc-welcome-overlay--new' : 'ndsc-welcome-overlay--returning'
      } ${exiting ? 'ndsc-welcome-overlay--exiting' : ''}`}
      role="status"
      aria-live="polite"
      aria-label={`${prefixText}, ${welcomeOverlay.memberName} !!`}
    >
      <div className="ndsc-welcome-ambient" aria-hidden="true" />

      {isNewMember && (
        <div className="ndsc-welcome-particles" aria-hidden="true">
          {NEW_MEMBER_PARTICLES.map((p, idx) => (
            <span
              key={idx}
              className="ndsc-welcome-particle"
              style={{
                left: p.left,
                bottom: p.bottom,
                width: p.size,
                height: p.size,
                animationDelay: p.delay,
                animationDuration: p.duration,
              }}
            />
          ))}
        </div>
      )}

      <div className="ndsc-welcome-stage">
        <div className="ndsc-welcome-logo-wrap" aria-hidden="true">
          <div className="ndsc-welcome-logo-glow" />
          <svg
            className="ndsc-welcome-orbit"
            viewBox="0 0 260 260"
            fill="none"
          >
            <circle
              cx="130"
              cy="130"
              r="116"
              stroke="var(--orbit-ring-outer)"
              strokeWidth="1.25"
              strokeDasharray="6 6"
            />
            <circle
              cx="130"
              cy="130"
              r="98"
              stroke="var(--orbit-ring-inner)"
              strokeWidth="1"
            />
            <circle cx="130" cy="14" r="4" fill="var(--orbit-dot-primary)" />
            <circle
              cx="228"
              cy="182"
              r="2.75"
              fill="var(--orbit-dot-secondary)"
              opacity="0.85"
            />
          </svg>

          <div className="ndsc-welcome-logo-frame">
            <img
              src={ndscLogo}
              alt="Nova DataScience Community (NDSC)"
              className="ndsc-welcome-logo-img"
            />
            <div
              className="ndsc-welcome-logo-shine"
              style={{
                WebkitMaskImage: `url(${ndscLogo})`,
                maskImage: `url(${ndscLogo})`,
              }}
            />
          </div>
        </div>

        <h1 className="ndsc-welcome-heading">
          <span className="ndsc-welcome-prefix">{prefixText}</span>
          <span className="ndsc-welcome-name">
            , {welcomeOverlay.memberName} !!
          </span>
        </h1>

        <p className="ndsc-welcome-support">{supportingText}</p>
      </div>
    </div>
  );
}
