import { Link } from 'react-router-dom';
import { BrandLogo } from '../Shared/BrandLogo';
import './Footer.css';

export function Footer() {
  return (
    <footer className="ndsc-footer">
      <div className="ndsc-container">
        <div className="ndsc-footer__grid">
          {/* Left: Community */}
          <div className="ndsc-footer__col">
            <BrandLogo size="sm" />
            <p className="ndsc-footer__desc">
              Student-driven DataScience  community.
            </p>
          </div>

          {/* Center: Navigation */}
          <div className="ndsc-footer__col">
            <h2 className="ndsc-footer__heading">Navigation</h2>
            <ul className="ndsc-footer__list">
              <li>
                <Link to="/" className="ndsc-footer__link">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/about" className="ndsc-footer__link">
                  About
                </Link>
              </li>
              <li>
                <Link to="/events" className="ndsc-footer__link">
                  Events
                </Link>
              </li>
              <li>
                <Link to="/workshops" className="ndsc-footer__link">
                  Workshops
                </Link>
              </li>
              <li>
                <Link to="/album" className="ndsc-footer__link">
                  Album
                </Link>
              </li>
              <li>
                <Link to="/team" className="ndsc-footer__link">
                  Our Team
                </Link>
              </li>
            </ul>
          </div>

          {/* Right: Portals & Contact */}
          <div className="ndsc-footer__col">
            <h2 className="ndsc-footer__heading">Portals &amp; Contact</h2>
            <ul className="ndsc-footer__list">
              <li>
                <Link to="/login" className="ndsc-footer__link">
                  Member Login
                </Link>
              </li>
              <li>
                <Link to="/register" className="ndsc-footer__link">
                  Register
                </Link>
              </li>
              <li>
                <Link to="/admin/login" className="ndsc-footer__link">
                  Admin Login
                </Link>
              </li>
              <li>
                <Link to="/contact" className="ndsc-footer__link">
                  Contact Page
                </Link>
              </li>
            </ul>
            <p className="ndsc-footer__meta">
              <a href="mailto:ndscmrdu27@gmail.com" className="ndsc-footer__link">
                ndscmrdu27@gmail.com
              </a>{' '}
              &bull; Department of CSE - Data Science
            </p>
          </div>
        </div>

        <div className="ndsc-footer__bottom">
          <span>
            &copy; {new Date().getFullYear()} Nova DataScience Community (NDSC)
          </span>
          <span>Applied Data Science &amp; Collaborative Learning</span>
        </div>
      </div>
    </footer>
  );
}
