import { ArrowRight } from 'lucide-react';
import ndscLogo from '../../assets/ndsc-logo.png';
import { Button } from '../../components/Buttons/Button';
import './HomePage.css';

export function HomePage() {
  return (
    <section className="ndsc-hero">
      <div className="ndsc-container">
        <div className="ndsc-hero__grid">
          <div className="ndsc-hero__inner">
            <h1 className="ndsc-hero__title"> NDSC</h1>
            <h3 className="ndsc-hero__title"> NOVA DATASCIENCE COMMUNITY</h3>
            <p className="ndsc-hero__subtitle">
              Connecting Students and Developers to learn , collaborate and grow together.
            </p>
            <div className="ndsc-hero__actions">
              <Button
                to="/events"
                variant="white"
                size="lg"
                iconRight={<ArrowRight size={17} />}
              >
                Explore Events
              </Button>
              <Button to="/team" variant="outline-light" size="lg">
                Meet Our Team
              </Button>
            </div>
          </div>

          <div className="ndsc-hero__visual">
            <div className="ndsc-logo-stage">
              <svg
                className="ndsc-logo-orbit"
                viewBox="0 0 260 260"
                fill="none"
                aria-hidden="true"
              >
                <circle
                  cx="130"
                  cy="130"
                  r="118"
                  stroke="var(--orbit-ring-outer)"
                  strokeWidth="1.25"
                  strokeDasharray="6 6"
                />
                <circle
                  cx="130"
                  cy="130"
                  r="102"
                  stroke="var(--orbit-ring-inner)"
                  strokeWidth="1"
                />
                <circle cx="130" cy="12" r="4" fill="var(--orbit-dot-primary)" />
                <circle cx="232" cy="182" r="2.75" fill="var(--orbit-dot-secondary)" opacity="0.85" />
              </svg>

              <div className="ndsc-logo-frame">
                <img
                  src={ndscLogo}
                  alt="Nova DataScience Community (NDSC) official emblem"
                  className="ndsc-logo-frame__img"
                />
                <div
                  className="ndsc-logo-frame__shine"
                  aria-hidden="true"
                  style={{
                    WebkitMaskImage: `url(${ndscLogo})`,
                    maskImage: `url(${ndscLogo})`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
