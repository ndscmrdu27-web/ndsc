import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/Buttons/Button';
import { AuthShell } from './AuthShell';

export function LoginPage() {
  const {
    isAuthenticated,
    user,
    isBackendConfigured,
    missingConfigMessage,
    signInMember,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = (location.state as { from?: { pathname?: string } } | null)
    ?.from?.pathname;

  if (isAuthenticated && user) {
    const target =
      fromPath && !fromPath.startsWith('/admin') ? fromPath : '/member/dashboard';
    return <Navigate to={target} replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    const result = await signInMember(cleanEmail, password);
    setSubmitting(false);

    if (!result.ok) {
      setError(result.error ?? 'Sign in failed.');
      return;
    }

    const target =
      fromPath && !fromPath.startsWith('/admin') ? fromPath : '/member/dashboard';
    navigate(target, { replace: true });
  };

  return (
    <AuthShell
      title="Member Login"
      subtitle="Sign in to access your NDSC member portal, profile, and registrations."
    >
      {!isBackendConfigured && (
        <div className="ndsc-alert ndsc-alert--warning" role="status">
          {missingConfigMessage}
        </div>
      )}

      {error && (
        <div className="ndsc-alert ndsc-alert--error" role="alert">
          {error}
        </div>
      )}

      <form className="ndsc-auth-form" onSubmit={handleSubmit} noValidate>
        <label className="ndsc-field">
          <span className="ndsc-field__label">Email Address</span>
          <input
            type="email"
            className="ndsc-input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@university.edu"
            autoComplete="email"
            required
          />
        </label>

        <div className="ndsc-field">
          <div className="ndsc-auth-row">
            <label htmlFor="login-password" className="ndsc-field__label">
              Password
            </label>
            <Link to="/forgot-password" className="ndsc-auth-link">
              Forgot password?
            </Link>
          </div>
          <div className="ndsc-password-wrap">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              className="ndsc-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              className="ndsc-password-toggle"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </div>

        <Button type="submit" variant="primary" fullWidth disabled={submitting}>
          {submitting ? 'Signing in...' : 'Login'}
        </Button>
      </form>

      <div className="ndsc-auth-footer">
        <span>
          New to NDSC?{' '}
          <Link to="/register" className="ndsc-auth-link">
            Register
          </Link>
        </span>
        <Link to="/admin/login" className="ndsc-auth-link">
          Admin Login
        </Link>
      </div>
    </AuthShell>
  );
}
