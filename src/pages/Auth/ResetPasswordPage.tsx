import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/Buttons/Button';
import { AuthShell } from './AuthShell';

export function ResetPasswordPage() {
  const {
    isBackendConfigured,
    missingConfigMessage,
    updatePassword,
  } = useAuth();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (password.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    const result = await updatePassword(password);
    setSubmitting(false);

    if (!result.ok) {
      setError(result.error ?? 'Failed to update password.');
      return;
    }

    setSuccess(result.message ?? 'Password updated.');
  };

  return (
    <AuthShell
      title="Reset Password"
      subtitle="Set a new password for your Nova DataScience Community account."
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

      {success && (
        <div className="ndsc-alert ndsc-alert--success" role="status">
          {success}
        </div>
      )}

      <form className="ndsc-auth-form" onSubmit={handleSubmit} noValidate>
        <div className="ndsc-field">
          <label htmlFor="reset-password" className="ndsc-field__label">
            New Password
          </label>
          <div className="ndsc-password-wrap">
            <input
              id="reset-password"
              type={showPassword ? 'text' : 'password'}
              className="ndsc-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min. 8 characters"
              autoComplete="new-password"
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

        <label className="ndsc-field">
          <span className="ndsc-field__label">Confirm New Password</span>
          <input
            type={showPassword ? 'text' : 'password'}
            className="ndsc-input"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter new password"
            autoComplete="new-password"
            required
          />
        </label>

        <Button type="submit" variant="primary" fullWidth disabled={submitting}>
          {submitting ? 'Updating password...' : 'Update Password'}
        </Button>
      </form>

      <div className="ndsc-auth-footer">
        <Link to="/login" className="ndsc-auth-link">
          Return to Login
        </Link>
      </div>
    </AuthShell>
  );
}
