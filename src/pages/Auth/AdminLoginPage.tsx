import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/Buttons/Button';
import { AuthShell } from './AuthShell';

export function AdminLoginPage() {
  const {
    isAuthenticated,
    user,
    isBackendConfigured,
    missingConfigMessage,
    signInAdmin,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const navigate = useNavigate();

  if (isAuthenticated && user?.role === 'admin') {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid administrator email address.');
      return;
    }
    if (!password) {
      setError('Please enter your administrator password.');
      return;
    }

    setSubmitting(true);
    const result = await signInAdmin(cleanEmail, password);
    setSubmitting(false);

    if (!result.ok) {
      setError(result.error ?? 'Administrator sign in failed.');
      return;
    }

    navigate('/admin', { replace: true });
  };

  return (
    <AuthShell
      title="Administrator Login"
      subtitle="Restricted portal authentication for authorized NDSC administrators only."
    >
      <div
        className="ndsc-alert ndsc-alert--info"
        style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}
      >
        <Shield size={16} />
        <span>Separate from Member Login. Admin role is verified server-side.</span>
      </div>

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
          <span className="ndsc-field__label">Administrator Email</span>
          <input
            type="email"
            className="ndsc-input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@university.edu"
            autoComplete="email"
            required
          />
        </label>

        <div className="ndsc-field">
          <label htmlFor="admin-password" className="ndsc-field__label">
            Password
          </label>
          <div className="ndsc-password-wrap">
            <input
              id="admin-password"
              type={showPassword ? 'text' : 'password'}
              className="ndsc-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter administrator password"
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
          {submitting ? 'Verifying...' : 'Sign In to Admin Portal'}
        </Button>
      </form>

      <div className="ndsc-auth-footer">
        <Link to="/login" className="ndsc-auth-link">
          Member Login
        </Link>
        <Link to="/forgot-password" className="ndsc-auth-link">
          Forgot password?
        </Link>
      </div>
    </AuthShell>
  );
}
