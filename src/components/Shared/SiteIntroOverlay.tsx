import { useCallback, useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import ndscLogo from '../../assets/ndsc-logo.png';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../Buttons/Button';
import { ENABLE_LAUNCH_COUNTDOWN } from './InaugurationCountdown';
import './SiteIntroOverlay.css';

const INTRO_SEEN_KEY = 'ndsc_site_intro_seen_v1';

function hasSeenSiteIntro(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(INTRO_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

function markSiteIntroSeen(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(INTRO_SEEN_KEY, '1');
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

const INTRO_STARS = [
  { left: '12%', top: '24%', delay: '0.15s', duration: '1.5s', size: 4 },
  { left: '19%', top: '68%', delay: '0.25s', duration: '1.6s', size: 3 },
  { left: '28%', top: '18%', delay: '0.35s', duration: '1.4s', size: 5 },
  { left: '34%', top: '76%', delay: '0.2s', duration: '1.5s', size: 3 },
  { left: '66%', top: '20%', delay: '0.3s', duration: '1.5s', size: 4 },
  { left: '74%', top: '78%', delay: '0.18s', duration: '1.6s', size: 5 },
  { left: '83%', top: '30%', delay: '0.28s', duration: '1.4s', size: 3 },
  { left: '88%', top: '64%', delay: '0.38s', duration: '1.5s', size: 4 },
];

const CONSTELLATION_NODES = [
  // Left data constellation cluster
  { cx: 140, cy: 260, r: 4 },
  { cx: 245, cy: 190, r: 5.5 },
  { cx: 315, cy: 330, r: 4.5 },
  { cx: 195, cy: 445, r: 4 },
  { cx: 365, cy: 485, r: 5 },
  { cx: 280, cy: 615, r: 4 },
  // Right data constellation cluster
  { cx: 1260, cy: 220, r: 4.5 },
  { cx: 1145, cy: 310, r: 5.5 },
  { cx: 1295, cy: 410, r: 4 },
  { cx: 1090, cy: 480, r: 4.5 },
  { cx: 1220, cy: 595, r: 5 },
  { cx: 1035, cy: 645, r: 3.5 },
];

export function SiteIntroOverlay() {
  const { welcomeOverlay } = useAuth();
  const [visible, setVisible] = useState(() => !hasSeenSiteIntro());
  const [exiting, setExiting] = useState(false);

  const handleEnter = useCallback(() => {
    markSiteIntroSeen();
    setExiting((prev) => {
      if (prev) return prev;
      window.setTimeout(() => setVisible(false), 520);
      return true;
    });
  }, []);

  useEffect(() => {
    if (!visible || welcomeOverlay) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const target = e.target as HTMLElement | null;
        if (target?.tagName === 'BUTTON') return;
        e.preventDefault();
        handleEnter();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [visible, welcomeOverlay, handleEnter]);

  if (!visible || welcomeOverlay || ENABLE_LAUNCH_COUNTDOWN) return null;

  return (
    <div
      className={`ndsc-intro ${exiting ? 'ndsc-intro--exiting' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Nova DataScience Community Intro"
    >
      <div className="ndsc-intro__backdrop" aria-hidden="true" />

      {/* Concentric Nova Pulse Waves (settle at final frame) */}
      <div className="ndsc-intro__waves" aria-hidden="true">
        <span className="ndsc-intro__wave ndsc-intro__wave--1" />
        <span className="ndsc-intro__wave ndsc-intro__wave--2" />
      </div>

      {/* Data-Constellation & Trajectory Arcs */}
      <svg
        className="ndsc-intro__constellation"
        viewBox="0 0 1440 820"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="ndsc-arc-grad" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="transparent" />
            <stop offset="28%" stopColor="var(--orbit-ring-outer)" />
            <stop offset="50%" stopColor="var(--orbit-dot-primary)" />
            <stop offset="72%" stopColor="var(--orbit-ring-outer)" />
            <stop offset="100%" stopColor="transparent" />
          </linearGradient>
        </defs>

        <path
          d="M -60 560 C 310 310, 1110 210, 1500 410"
          className="ndsc-intro__sweep ndsc-intro__sweep--1"
          stroke="url(#ndsc-arc-grad)"
          strokeWidth="1.4"
        />
        <path
          d="M -40 280 C 380 490, 1040 530, 1480 260"
          className="ndsc-intro__sweep ndsc-intro__sweep--2"
          stroke="url(#ndsc-arc-grad)"
          strokeWidth="1.1"
        />

        <path
          d="M 140 260 L 245 190 L 315 330 L 195 445 L 140 260 M 315 330 L 365 485 L 195 445 M 365 485 L 280 615"
          className="ndsc-intro__edges"
          stroke="var(--orbit-ring-inner)"
          strokeWidth="1.15"
        />

        <path
          d="M 1260 220 L 1145 310 L 1295 410 L 1220 595 L 1090 480 L 1145 310 M 1090 480 L 1035 645 L 1220 595"
          className="ndsc-intro__edges"
          stroke="var(--orbit-ring-inner)"
          strokeWidth="1.15"
        />

        {CONSTELLATION_NODES.map((node, idx) => (
          <g
            key={idx}
            className="ndsc-intro__node"
            style={{ animationDelay: `${220 + idx * 55}ms` }}
          >
            <circle
              cx={node.cx}
              cy={node.cy}
              r={node.r * 2.4}
              fill="var(--orbit-dot-primary)"
              opacity="0.18"
            />
            <circle
              cx={node.cx}
              cy={node.cy}
              r={node.r}
              fill="var(--orbit-dot-primary)"
              opacity="0.78"
            />
          </g>
        ))}
      </svg>

      <div className="ndsc-intro__particles" aria-hidden="true">
        {INTRO_STARS.map((p, idx) => (
          <span
            key={idx}
            className="ndsc-intro__particle"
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

      <div className="ndsc-intro__stage">
        <div className="ndsc-intro__logo-stage" aria-hidden="true">
          <div className="ndsc-intro__aura" />
          <svg
            className="ndsc-intro__orbit ndsc-intro__orbit--outer"
            viewBox="0 0 260 260"
            fill="none"
          >
            <circle
              cx="130"
              cy="130"
              r="118"
              stroke="var(--orbit-ring-outer)"
              strokeWidth="1.25"
              strokeDasharray="6 6"
            />
            <circle cx="130" cy="12" r="4" fill="var(--orbit-dot-primary)" />
            <circle cx="232" cy="182" r="2.75" fill="var(--orbit-dot-secondary)" opacity="0.85" />
          </svg>

          <svg
            className="ndsc-intro__orbit ndsc-intro__orbit--inner"
            viewBox="0 0 260 260"
            fill="none"
          >
            <circle
              cx="130"
              cy="130"
              r="102"
              stroke="var(--orbit-ring-inner)"
              strokeWidth="1"
            />
          </svg>

          <div className="ndsc-intro__logo-frame">
            <img
              src={ndscLogo}
              alt="Nova DataScience Community (NDSC)"
              className="ndsc-intro__logo-img"
            />
            <div
              className="ndsc-intro__logo-shine"
              style={{
                WebkitMaskImage: `url(${ndscLogo})`,
                maskImage: `url(${ndscLogo})`,
              }}
            />
          </div>
        </div>

        <div className="ndsc-intro__copy">
          <h1 className="ndsc-intro__title">NOVA DATASCIENCE COMMUNITY</h1>
          <p className="ndsc-intro__tagline">
            Learn &middot; Collaborate &middot; Build
          </p>

          <div className="ndsc-intro__enter-wrap">
            <Button
              variant="white"
              size="lg"
              className="ndsc-intro__enter-btn"
              iconRight={<ArrowRight size={17} />}
              onClick={handleEnter}
            >
              ENTER
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
