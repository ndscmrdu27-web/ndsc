import { useEffect, useState } from 'react';
import ndscLogo from '../../assets/ndsc-logo.png';
import './InaugurationCountdown.css';

/**
 * Master toggle for the official website inauguration countdown.
 * Set to `false` after the ceremony and redeploy to open the website immediately.
 */
export const ENABLE_LAUNCH_COUNTDOWN: boolean = true;

type LaunchPhase = 'counting' | 'reveal' | 'exiting' | 'done';

const TOTAL_SECONDS = 10;
const REVEAL_HOLD_MS = 1750;
const EXIT_DURATION_MS = 650;
const RING_RADIUS = 122;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const AMBIENT_PARTICLES = [
  { left: '10%', top: '22%', delay: '0.2s', duration: '4.8s', size: 4 },
  { left: '18%', top: '72%', delay: '1.1s', duration: '5.4s', size: 3 },
  { left: '25%', top: '34%', delay: '0.6s', duration: '4.4s', size: 5 },
  { left: '33%', top: '82%', delay: '1.8s', duration: '5.1s', size: 3 },
  { left: '42%', top: '14%', delay: '0.9s', duration: '4.6s', size: 4 },
  { left: '58%', top: '16%', delay: '1.4s', duration: '5.0s', size: 4 },
  { left: '68%', top: '80%', delay: '0.4s', duration: '4.7s', size: 5 },
  { left: '76%', top: '28%', delay: '1.6s', duration: '5.3s', size: 3 },
  { left: '84%', top: '66%', delay: '0.7s', duration: '4.5s', size: 4 },
  { left: '90%', top: '38%', delay: '1.9s', duration: '5.2s', size: 3 },
];

function InaugurationCountdownOverlay() {
  const [count, setCount] = useState<number>(TOTAL_SECONDS);
  const [phase, setPhase] = useState<LaunchPhase>('counting');

  // Lock page scrolling and clear any underlying focus while countdown is active
  useEffect(() => {
    if (phase === 'done') return;

    const activeEl = document.activeElement;
    if (activeEl instanceof HTMLElement) {
      activeEl.blur();
    }

    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;

    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';

    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
    };
  }, [phase]);

  // Drift-free 1-second cadence: 10 -> 9 -> 8 -> 7 -> 6 -> 5 -> 4 -> 3 -> 2 -> 1 -> reveal
  useEffect(() => {
    let cancelled = false;
    let timerId = 0;
    const startedAt = performance.now();

    const scheduleStep = (step: number) => {
      if (cancelled) return;

      const targetTime = startedAt + step * 1000;
      const delay = Math.max(0, targetTime - performance.now());

      timerId = window.setTimeout(() => {
        if (cancelled) return;

        if (step < TOTAL_SECONDS) {
          setCount(TOTAL_SECONDS - step);
          scheduleStep(step + 1);
          return;
        }

        // Immediately after "1" completes its 1-second display -> Grand Website Reveal
        setPhase('reveal');

        const exitTimer = window.setTimeout(() => {
          if (cancelled) return;
          setPhase('exiting');

          const doneTimer = window.setTimeout(() => {
            if (!cancelled) {
              setPhase('done');
            }
          }, EXIT_DURATION_MS);

          timerId = doneTimer;
        }, REVEAL_HOLD_MS);

        timerId = exitTimer;
      }, delay);
    };

    scheduleStep(1);

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }, []);

  if (phase === 'done') return null;

  const isFinale = phase === 'counting' && count <= 3;
  const isReveal = phase === 'reveal' || phase === 'exiting';

  return (
    <div
      className={[
        'ndsc-launch',
        isFinale ? 'ndsc-launch--finale' : '',
        isReveal ? 'ndsc-launch--reveal' : '',
        phase === 'exiting' ? 'ndsc-launch--exiting' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      role="dialog"
      aria-modal="true"
      aria-label="Nova DataScience Community Website Inauguration Countdown"
    >
      {/* Full-screen dark NDSC cinematic ambient layers */}
      <div className="ndsc-launch__backdrop" aria-hidden="true" />
      <div className="ndsc-launch__spotlight" aria-hidden="true" />

      {/* Subtle NDSC constellation trajectory lines matching website design */}
      <svg
        className="ndsc-launch__constellation"
        viewBox="0 0 1440 820"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="ndsc-launch-arc" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="transparent" />
            <stop offset="30%" stopColor="rgba(183, 197, 238, 0.22)" />
            <stop offset="50%" stopColor="rgba(139, 219, 254, 0.72)" />
            <stop offset="70%" stopColor="rgba(183, 197, 238, 0.22)" />
            <stop offset="100%" stopColor="transparent" />
          </linearGradient>
        </defs>
        <path
          d="M -60 560 C 310 310, 1110 210, 1500 410"
          className="ndsc-launch__sweep"
          stroke="url(#ndsc-launch-arc)"
          strokeWidth="1.25"
        />
        <path
          d="M -40 270 C 380 490, 1040 530, 1480 260"
          className="ndsc-launch__sweep ndsc-launch__sweep--alt"
          stroke="url(#ndsc-launch-arc)"
          strokeWidth="1"
        />
      </svg>

      {/* Subtle GPU-friendly glowing particles */}
      <div className="ndsc-launch__particles" aria-hidden="true">
        {AMBIENT_PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className="ndsc-launch__particle"
            style={{
              left: p.left,
              top: p.top,
              width: p.size,
              height: p.size,
              animationDelay: p.delay,
              animationDuration: p.duration,
            }}
          />
        ))}
      </div>

      {/* Grand Launch Stage: Logo + "THE GRAND LAUNCH" + Centered Countdown Ring */}
      {!isReveal ? (
        <div className="ndsc-launch__stage">
          <div className="ndsc-launch__brand">
            <div className="ndsc-launch__logo-badge">
              <img
                src={ndscLogo}
                alt="Nova DataScience Community (NDSC)"
                className="ndsc-launch__logo-img"
              />
            </div>
            <p className="ndsc-launch__community-name">NOVA DATASCIENCE COMMUNITY</p>
            <h1 className="ndsc-launch__kicker">THE GRAND LAUNCH</h1>
          </div>

          <div className="ndsc-launch__timer-wrap">
            {/* Final 3-second pulse shockwave */}
            {isFinale && (
              <span
                key={`pulse-${count}`}
                className="ndsc-launch__finale-pulse"
                aria-hidden="true"
              />
            )}

            <div className="ndsc-launch__ring-aura" aria-hidden="true" />

            {/* Outer dashed NDSC orbit */}
            <svg
              className="ndsc-launch__orbit"
              viewBox="0 0 280 280"
              fill="none"
              aria-hidden="true"
            >
              <circle
                cx="140"
                cy="140"
                r="134"
                stroke="rgba(183, 197, 238, 0.2)"
                strokeWidth="1.2"
                strokeDasharray="6 7"
              />
            </svg>

            {/* Circular animated countdown progress ring */}
            <svg
              className="ndsc-launch__progress-svg"
              viewBox="0 0 280 280"
              fill="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient
                  id="ndsc-launch-ring-grad"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor="#8bdbfe" />
                  <stop offset="55%" stopColor="#b7c5ee" />
                  <stop offset="100%" stopColor="#fafeff" />
                </linearGradient>
              </defs>
              <circle
                cx="140"
                cy="140"
                r={RING_RADIUS}
                stroke="rgba(139, 219, 254, 0.14)"
                strokeWidth="5"
              />
              <circle
                cx="140"
                cy="140"
                r={RING_RADIUS}
                className="ndsc-launch__progress-arc"
                stroke="url(#ndsc-launch-ring-grad)"
                strokeWidth="5.5"
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                style={
                  {
                    '--ring-circumference': RING_CIRCUMFERENCE,
                  } as React.CSSProperties
                }
              />
            </svg>

            {/* Exact centered countdown number */}
            <div className="ndsc-launch__number-slot" aria-live="assertive">
              <span key={count} className="ndsc-launch__number">
                {count}
              </span>
            </div>
          </div>
        </div>
      ) : (
        /* Grand Website Reveal Stage */
        <div className="ndsc-launch__reveal-stage" role="status" aria-live="polite">
          <div className="ndsc-launch__burst" aria-hidden="true" />
          <div className="ndsc-launch__burst-ring" aria-hidden="true" />
          <div
            className="ndsc-launch__burst-ring ndsc-launch__burst-ring--secondary"
            aria-hidden="true"
          />

          <div className="ndsc-launch__reveal-logo-stage" aria-hidden="true">
            <div className="ndsc-launch__reveal-aura" />
            <svg
              className="ndsc-launch__reveal-orbit"
              viewBox="0 0 260 260"
              fill="none"
            >
              <circle
                cx="130"
                cy="130"
                r="118"
                stroke="rgba(183, 197, 238, 0.32)"
                strokeWidth="1.25"
                strokeDasharray="6 6"
              />
              <circle
                cx="130"
                cy="130"
                r="102"
                stroke="rgba(139, 219, 254, 0.24)"
                strokeWidth="1"
              />
              <circle cx="130" cy="12" r="4" fill="#8bdbfe" />
              <circle cx="232" cy="182" r="2.75" fill="#fafeff" opacity="0.9" />
            </svg>

            <div className="ndsc-launch__reveal-logo-frame">
              <img
                src={ndscLogo}
                alt="Nova DataScience Community (NDSC)"
                className="ndsc-launch__reveal-logo-img"
              />
              <div
                className="ndsc-launch__reveal-logo-shine"
                style={{
                  WebkitMaskImage: `url(${ndscLogo})`,
                  maskImage: `url(${ndscLogo})`,
                }}
              />
            </div>
          </div>

          <h2 className="ndsc-launch__live-title">WE ARE LIVE!</h2>
          <p className="ndsc-launch__live-subtitle">
            NOVA DATASCIENCE COMMUNITY
          </p>
        </div>
      )}
    </div>
  );
}

export function InaugurationCountdown() {
  if (!ENABLE_LAUNCH_COUNTDOWN) {
    return null;
  }

  return <InaugurationCountdownOverlay />;
}
