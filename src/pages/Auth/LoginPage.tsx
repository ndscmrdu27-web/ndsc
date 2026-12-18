import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, MailCheck } from 'lucide-react';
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
    verifyEmailCode,
    resendVerificationCode,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [verifyingCode, setVerifyingCode] = useState(false);
  const [resendingCode, setResendingCode] = useState(false);
  const [infoMsg, setInfoMsg] = useState('');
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
    setInfoMsg('');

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
      const msg = result.error ?? 'Sign in failed.';
      setError(msg);
      if (/not confirmed/i.test(msg)) {
        setNeedsConfirmation(true);
      }
      return;
    }

    const target =
      fromPath && !fromPath.startsWith('/admin') ? fromPath : '/member/dashboard';
    navigate(target, { replace: true });
  };

  const handleVerifyCode = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMsg('');
    if (!otpCode.trim()) {
      setError('Enter the verification code sent to your email.');
      return;
    }
    setVerifyingCode(true);
    const res = await verifyEmailCode(email, otpCode);
    setVerifyingCode(false);
    if (!res.ok) {
      setError(res.error ?? 'Verification failed.');
      return;
    }
    const target =
      fromPath && !fromPath.startsWith('/admin') ? fromPath : '/member/dashboard';
    navigate(target, { replace: true });
  };

  const handleResendCode = async () => {
    setError('');
    setInfoMsg('');
    setResendingCode(true);
    const res = await resendVerificationCode(email);
    setResendingCode(false);
    if (!res.ok) {
      setError(res.error ?? 'Could not resend verification code.');
      return;
    }
    setInfoMsg(res.message ?? 'Verification code sent.');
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

      {infoMsg && (
        <div className="ndsc-alert ndsc-alert--success" role="status">
          {infoMsg}
        </div>
      )}

      {error && (
        <div className="ndsc-alert ndsc-alert--error" role="alert">
          {error}
        </div>
      )}

      {needsConfirmation && (
        <form
          onSubmit={handleVerifyCode}
          style={{
            padding: '0.9rem',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-medium)',
            background: '#eef2fa',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.7rem',
          }}
          noValidate
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600, fontSize: '0.9rem' }}>
            <MailCheck size={16} />
            <span>Confirm Your Email</span>
          </div>
          <label className="ndsc-field">
            <span className="ndsc-field__label">Verification Code</span>
            <input
              type="text"
              inputMode="numeric"
              className="ndsc-input"
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
              placeholder="Enter 6-digit code from Gmail"
              autoComplete="one-time-code"
              required
            />
          </label>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <Button type="submit" size="sm" variant="primary" disabled={verifyingCode}>
              {verifyingCode ? 'Verifying...' : 'Verify & Login'}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={resendingCode}
              onClick={() => void handleResendCode()}
            >
              {resendingCode ? 'Sending...' : 'Send / Resend Code'}
            </Button>
          </div>
        </form>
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
