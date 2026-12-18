import { Outlet, useMatch } from 'react-router-dom';
import { PublicNavbar } from '../components/Navbar/PublicNavbar';
import { Footer } from '../components/Footer/Footer';
import './Layouts.css';

export function PublicLayout() {
  const showFooter = useMatch('/about') !== null;

  return (
    <div className="ndsc-public-shell">
      <a href="#main-content" className="ndsc-skip-link">
        Skip to main content
      </a>
      <PublicNavbar />
      <main id="main-content" className="ndsc-public-shell__main">
        <Outlet />
      </main>
      {showFooter && <Footer />}
    </div>
  );
}
