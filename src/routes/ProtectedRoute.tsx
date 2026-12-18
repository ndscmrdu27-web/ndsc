import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types/auth';
import { ErrorState, LoadingState } from '../components/Shared/StatusStates';
import { Button } from '../components/Buttons/Button';

interface ProtectedRouteProps {
  allowedRoles: UserRole[];
  redirectTo?: string;
}

/**
 * Enforces authentication and role-based access control at the route boundary.
 */
export function ProtectedRoute({
  allowedRoles,
  redirectTo = '/login',
}: ProtectedRouteProps) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="ndsc-container" style={{ paddingBlock: '4rem' }}>
        <LoadingState label="Checking authentication..." />
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to={redirectTo} replace state={{ from: location }} />;
  }

  if (!allowedRoles.includes(user.role)) {
    return (
      <div className="ndsc-container ndsc-container--narrow" style={{ paddingBlock: '5rem' }}>
        <ErrorState
          title="403 — Restricted Administrator Access"
          description="Your account does not hold administrator privileges for the Nova Admin Portal."
          action={
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center' }}>
              <Button
                to="/member/dashboard"
                variant="secondary"
                icon={<ShieldAlert size={16} />}
              >
                Member Dashboard
              </Button>
              <Button to="/" variant="primary">
                Back to Public Site
              </Button>
            </div>
          }
        />
      </div>
    );
  }

  return <Outlet />;
}
