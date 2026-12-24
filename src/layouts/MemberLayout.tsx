import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Award,
  BookOpen,
  CalendarCheck,
  CalendarDays,
  Code2,
  ExternalLink,
  FolderGit2,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Trophy,
  User,
  UserCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from '../components/Shared/BrandLogo';
import { ThemeToggle } from '../components/Shared/ThemeToggle';
import { Button } from '../components/Buttons/Button';
import './Layouts.css';

const MEMBER_LINKS = [
  { label: 'Dashboard', to: '/member/dashboard', icon: LayoutDashboard },
  { label: 'My Profile', to: '/member/profile', icon: User },
  { label: 'My Team Profile', to: '/member/team-profile', icon: UserCheck },
  { label: 'My Achievements', to: '/member/achievements', icon: Trophy },
  { label: 'My Projects', to: '/member/projects', icon: FolderGit2 },
  { label: 'My Skills', to: '/member/skills', icon: Code2 },
  { label: 'Events', to: '/member/events', icon: CalendarDays },
  { label: 'Workshops', to: '/member/workshops', icon: BookOpen },
  { label: 'My Registrations', to: '/member/registrations', icon: CalendarCheck },
  { label: 'My Certificates', to: '/member/certificates', icon: Award },
];

export function MemberLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  return (
    <div className="ndsc-portal-shell">
      {sidebarOpen && (
        <div
          className="ndsc-portal-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`ndsc-portal-sidebar ${
          sidebarOpen ? 'ndsc-portal-sidebar--open' : ''
        }`}
        aria-label="Member portal navigation"
      >
        <div className="ndsc-portal-sidebar__brand">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <BrandLogo size="sm" title="NDSC" subtitle="Member Portal" />
            <button
              type="button"
              className="ndsc-portal-mobile-toggle"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
            >
              <X size={18} />
            </button>
          </div>
          <span className="ndsc-portal-role-pill">
            {user?.communityRole || 'Member'}
          </span>
        </div>

        <nav className="ndsc-portal-nav">
          {MEMBER_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `ndsc-portal-nav__link ${
                    isActive ? 'ndsc-portal-nav__link--active' : ''
                  }`
                }
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="ndsc-portal-sidebar__footer">
          {user?.role === 'admin' && (
            <Button
              to="/admin"
              variant="outline-light"
              size="sm"
              fullWidth
              icon={<ShieldCheck size={15} />}
            >
              Admin Portal
            </Button>
          )}
          <Button
            to="/"
            variant="outline-light"
            size="sm"
            fullWidth
            icon={<ExternalLink size={15} />}
          >
            Public Website
          </Button>
          <Button
            variant="white"
            size="sm"
            fullWidth
            icon={<LogOut size={15} />}
            onClick={() => void handleLogout()}
          >
            Logout
          </Button>
        </div>
      </aside>

      <div className="ndsc-portal-workspace">
        <header className="ndsc-portal-topbar">
          <div className="ndsc-portal-topbar__left">
            <button
              type="button"
              className="ndsc-portal-mobile-toggle"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open member navigation"
            >
              <Menu size={18} />
            </button>
            <span className="ndsc-portal-topbar__title">Member Portal</span>
          </div>

          <div className="ndsc-portal-topbar__user">
            {user?.role === 'admin' && (
              <Button
                to="/admin"
                variant="secondary"
                size="sm"
                icon={<ShieldCheck size={14} />}
              >
                Admin Portal
              </Button>
            )}
            <ThemeToggle />
            <span>{user?.fullName || user?.email}</span>
            <span className="ndsc-badge">{user?.role === 'admin' ? 'Admin' : 'Member'}</span>
          </div>
        </header>

        <main className="ndsc-portal-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
