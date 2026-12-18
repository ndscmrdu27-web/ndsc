import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, MailCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/Buttons/Button';
import { AuthShell } from './AuthShell';

export function RegisterPage() {
  const {
    isAuthenticated,
    user,
    isBackendConfigured,
    missingConfigMessage,
    registerMember,
    verifyEmailCode,
    resendVerificationCode,
  } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [studentId, setStudentId] = useState('');
  const [institution, setInstitution] = useState('');
  const [department, setDepartment] = useState('');
  const [academicYear, setAcademicYear] = useState('1st Year');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [awaitingCode, setAwaitingCode] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated && user) {
    return (
      <Navigate
        to={user.role === 'admin' ? '/admin' : '/member/dashboard'}
        replace
      />
    );
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!fullName.trim()) {
      setError('Full name is required.');
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!studentId.trim()) {
      setError('Student ID / Roll Number is required.');
      return;
    }
    if (!institution.trim()) {
      setError('Institution / College is required.');
      return;
    }
    if (!department.trim()) {
      setError('Department is required.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    const result = await registerMember({
      fullName,
      email,
      studentId,
      institution,
      department,
      academicYear,
      password,
    });
    setSubmitting(false);

    if (!result.ok) {
      setError(result.error ?? 'Registration failed.');
      return;
    }

    if (!result.hasSession) {
      setAwaitingCode(true);
    }
    setSuccess(result.message ?? 'Registration completed.');
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!otpCode.trim()) {
      setError('Please enter the verification code sent to your email.');
      return;
    }

    setVerifying(true);
    const res = await verifyEmailCode(email, otpCode, {
      fullName,
      studentId,
      institution,
      department,
      academicYear,
    });
    setVerifying(false);

    if (!res.ok) {
      setError(res.error ?? 'Verification failed.');
      return;
    }

    if (res.hasSession) {
      navigate('/member/dashboard', { replace: true });
    } else {
      setAwaitingCode(false);
      setSuccess('Email confirmed! You can now log in.');
    }
  };

  const handleResend = async () => {
    setError('');
    setSuccess('');
    setResending(true);
    const res = await resendVerificationCode(email);
    setResending(false);
    if (!res.ok) {
      setError(res.error ?? 'Could not resend verification code.');
      return;
    }
    setSuccess(res.message ?? 'Verification email re-sent.');
  };

  return (
    <AuthShell
      wide
      title="Member Registration"
      subtitle="Create a Nova DataScience Community member account. Public registration creates member accounts only."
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

      {success && !awaitingCode && (
        <div
          className="ndsc-alert ndsc-alert--success"
          role="status"
          style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}
        >
          <span>{success}</span>
          <div>
            <Button to="/login" variant="primary" size="sm">
              Go to Member Login
            </Button>
          </div>
        </div>
      )}

      {awaitingCode ? (
        <form className="ndsc-auth-form" onSubmit={handleVerifyOtp} noValidate>
          <div className="ndsc-alert ndsc-alert--info" role="status">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 600, marginBottom: '0.25rem' }}>
              <MailCheck size={16} />
              <span>Confirm Your Email ({email.trim()})</span>
            </div>
            <span>
              {success ||
                'Enter the verification code sent to your Gmail (check Inbox or Spam), or click the confirmation link in the email.'}
            </span>
          </div>

          <label className="ndsc-field">
            <span className="ndsc-field__label">Verification Code</span>
            <input
              type="text"
              inputMode="numeric"
              className="ndsc-input"
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
              placeholder="Enter 6-digit code from email"
              autoComplete="one-time-code"
              required
            />
          </label>

          <Button type="submit" variant="primary" fullWidth disabled={verifying}>
            {verifying ? 'Verifying...' : 'Verify Email & Continue'}
          </Button>

          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
            <Button
              size="sm"
              variant="secondary"
              disabled={resending}
              onClick={() => void handleResend()}
            >
              {resending ? 'Sending...' : 'Resend Code'}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setAwaitingCode(false);
                setOtpCode('');
                setError('');
              }}
            >
              Edit Registration Details
            </Button>
          </div>
        </form>
      ) : (
        <form className="ndsc-auth-form" onSubmit={handleSubmit} noValidate>
        <label className="ndsc-field">
          <span className="ndsc-field__label">Full Name</span>
          <input
            type="text"
            className="ndsc-input"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Enter your full name"
            required
          />
        </label>

        <div className="ndsc-grid ndsc-grid--2">
          <label className="ndsc-field">
            <span className="ndsc-field__label">Institution / College</span>
            <input
              type="text"
              className="ndsc-input"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              placeholder="Enter institution name"
              required
            />
          </label>

          <label className="ndsc-field">
            <span className="ndsc-field__label">Year of Study</span>
            <select
              className="ndsc-select"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
            >
              <option value="1st Year">1st Year</option>
              <option value="2nd Year">2nd Year</option>
              <option value="3rd Year">3rd Year</option>
              <option value="4th Year">4th Year</option>
              <option value="Other">Other</option>
            </select>
          </label>

          <label className="ndsc-field">
            <span className="ndsc-field__label">Student ID / Roll Number</span>
            <input
              type="text"
              className="ndsc-input"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              placeholder="e.g. 24DS001"
              required
            />
          </label>

          <label className="ndsc-field">
            <span className="ndsc-field__label">Department</span>
            <input
              type="text"
              className="ndsc-input"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="e.g. Data Science"
              required
            />
          </label>
        </div>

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

        <div className="ndsc-grid ndsc-grid--2">
          <div className="ndsc-field">
            <label htmlFor="reg-password" className="ndsc-field__label">
              Password
            </label>
            <div className="ndsc-password-wrap">
              <input
                id="reg-password"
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
            <span className="ndsc-field__label">Confirm Password</span>
            <input
              type={showPassword ? 'text' : 'password'}
              className="ndsc-input"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              autoComplete="new-password"
              required
            />
          </label>
        </div>

        <Button type="submit" variant="primary" fullWidth disabled={submitting}>
          {submitting ? 'Creating account...' : 'Create Member Account'}
        </Button>
        </form>
      )}

      <div className="ndsc-auth-footer">
        <span>
          Already have an account?{' '}
          <Link to="/login" className="ndsc-auth-link">
            Login
          </Link>
        </span>
      </div>
    </AuthShell>
  );
}
