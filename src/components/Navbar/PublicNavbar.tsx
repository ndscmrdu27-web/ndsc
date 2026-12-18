import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { BrandLogo } from '../Shared/BrandLogo';
import { ThemeToggle } from '../Shared/ThemeToggle';
import { Button } from '../Buttons/Button';
import './Navbar.css';

const PUBLIC_NAV_ITEMS = [
  { label: 'HOME', to: '/' },
  { label: 'EVENTS', to: '/events' },
  { label: 'WORKSHOPS', to: '/workshops' },
  { label: 'ALBUM', to: '/album' },
  { label: 'TEAM', to: '/team' },
  { label: 'CONTACT', to: '/contact' },
  { label: 'ABOUT', to: '/about' },
];

export function PublicNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, isAuthenticated, signOut } = useAuth();
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileOpen]);

  return (
    <>
      <header className="ndsc-navbar">
      <div className="ndsc-container ndsc-navbar__inner">
        {/* Left Zone: NDSC Logo + Name */}
        <Link
          to="/"
          className="ndsc-navbar__brand"
          aria-label="Nova DataScience Community Home"
        >
          <BrandLogo size="sm" />
        </Link>

        {/* Center Zone: Navigation Links */}
        <nav className="ndsc-navbar__links" aria-label="Primary navigation">
          {PUBLIC_NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `ndsc-navbar__link ${isActive ? 'ndsc-navbar__link--active' : ''}`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Right Zone: Theme Switcher, Login / Portal Action & Mobile Toggle */}
        <div className="ndsc-navbar__right">
          <ThemeToggle />

          <div className="ndsc-navbar__actions">
            {isAuthenticated && user ? (
              <>
                <Button
                  to={user.role === 'admin' ? '/admin' : '/member/dashboard'}
                  variant="white"
                  size="sm"
                >
                  {user.role === 'admin' ? 'Admin Portal' : 'Member Portal'}
                </Button>
                <Button
                  variant="outline-light"
                  size="sm"
                  onClick={() => void signOut()}
                >
                  Logout
                </Button>
              </>
            ) : (
              <Button to="/login" variant="white" size="sm">
                Login
              </Button>
            )}
          </div>

          <button
            type="button"
            className="ndsc-navbar__menu-btn"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      </header>

      {mobileOpen && (
        <div className="ndsc-mobile-drawer" role="dialog" aria-modal="true" aria-label="Mobile navigation">
          {PUBLIC_NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `ndsc-mobile-drawer__link ${isActive ? 'ndsc-mobile-drawer__link--active' : ''
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}

          <div className="ndsc-mobile-drawer__divider" />

          {isAuthenticated && user ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              <Button
                to={user.role === 'admin' ? '/admin' : '/member/dashboard'}
                variant="white"
                fullWidth
                onClick={() => setMobileOpen(false)}
              >
                {user.role === 'admin' ? 'Admin Portal' : 'Member Portal'}
              </Button>
              <Button
                variant="outline-light"
                fullWidth
                onClick={() => {
                  setMobileOpen(false);
                  void signOut();
                }}
              >
                Logout
              </Button>
            </div>
          ) : (
            <Button
              to="/login"
              variant="white"
              fullWidth
              onClick={() => setMobileOpen(false)}
            >
              Login
            </Button>
          )}
        </div>
      )}
    </>
  );
}
