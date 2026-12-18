import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  ClipboardList,
  ExternalLink,
  FileText,
  GraduationCap,
  Images,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Settings,
  ShieldCheck,
  User,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from '../components/Shared/BrandLogo';
import { ThemeToggle } from '../components/Shared/ThemeToggle';
import { Button } from '../components/Buttons/Button';
import './Layouts.css';

const ADMIN_LINKS = [
  { label: 'Admin Overview', to: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Member Management', to: '/admin/members', icon: Users },
  { label: 'Team Management', to: '/admin/team', icon: UserCheck },
  { label: 'Faculty & Coordinator', to: '/admin/faculty', icon: GraduationCap },
  { label: 'Event Management', to: '/admin/events', icon: CalendarDays },
  { label: 'Workshop Management', to: '/admin/workshops', icon: BookOpen },
  { label: 'Album Management', to: '/admin/album', icon: Images },
  { label: 'Content Management', to: '/admin/content', icon: FileText },
  { label: 'Registration Management', to: '/admin/registrations', icon: ClipboardList },
  { label: 'Contact & Complaints', to: '/admin/contact', icon: MessageSquare },
  { label: 'Reports & Analytics', to: '/admin/reports', icon: BarChart3 },
  { label: 'Roles & Permissions', to: '/admin/roles', icon: ShieldCheck },
  { label: 'Settings', to: '/admin/settings', icon: Settings },
];

export function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    await signOut();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="ndsc-portal-shell ndsc-portal-shell--admin">
      {sidebarOpen && (
        <div
          className="ndsc-portal-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`ndsc-portal-sidebar ndsc-portal-sidebar--admin ${
          sidebarOpen ? 'ndsc-portal-sidebar--open' : ''
        }`}
        aria-label="Nova Admin navigation"
      >
        <div className="ndsc-portal-sidebar__brand">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <BrandLogo size="sm" title="NDSC" subtitle="Admin Console" />
            <button
              type="button"
              className="ndsc-portal-mobile-toggle"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close admin sidebar"
            >
              <X size={18} />
            </button>
          </div>
          <span className="ndsc-portal-role-pill ndsc-portal-role-pill--admin">
            Administrator Only
          </span>
        </div>

        <nav className="ndsc-portal-nav">
          {ADMIN_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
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
          <Button
            to="/member/dashboard"
            variant="outline-light"
            size="sm"
            fullWidth
            icon={<User size={15} />}
          >
            Member Portal
          </Button>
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
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-label="Toggle admin sidebar"
              aria-expanded={sidebarOpen}
            >
              <Menu size={18} />
            </button>
            <span className="ndsc-portal-topbar__title">Nova Admin Portal</span>
          </div>

          <div className="ndsc-portal-topbar__user">
            <ThemeToggle />
            <span>{user?.fullName || user?.email}</span>
            <span className="ndsc-badge">Admin</span>
          </div>
        </header>

        <main className="ndsc-portal-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
