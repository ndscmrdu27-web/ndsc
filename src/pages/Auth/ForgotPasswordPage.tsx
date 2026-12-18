import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/Buttons/Button';
import { AuthShell } from './AuthShell';

export function ForgotPasswordPage() {
  const {
    isBackendConfigured,
    missingConfigMessage,
    requestPasswordReset,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    const result = await requestPasswordReset(email.trim());
    setSubmitting(false);

    if (!result.ok) {
      setError(result.error ?? 'Could not send reset email.');
      return;
    }

    setSuccess(result.message ?? 'Password reset link sent.');
  };

  return (
    <AuthShell
      title="Forgot Password"
      subtitle="Enter your registered email address to receive a password reset link."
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

        <Button type="submit" variant="primary" fullWidth disabled={submitting}>
          {submitting ? 'Sending link...' : 'Send Reset Link'}
        </Button>
      </form>

      <div className="ndsc-auth-footer">
        <Link to="/login" className="ndsc-auth-link">
          Back to Login
        </Link>
        <Link to="/reset-password" className="ndsc-auth-link">
          Have a recovery session? Reset Password
        </Link>
      </div>
    </AuthShell>
  );
}
