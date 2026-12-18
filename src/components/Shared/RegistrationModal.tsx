import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { CheckCircle2, QrCode, Upload, X } from 'lucide-react';
import { readImageFileAsDataUrl } from '../../lib/storageUpload';
import type { RegistrationFormValues, RegistrationSource, YearOfStudy } from '../../types/community';
import { Modal } from './Modal';
import { Button } from '../Buttons/Button';

export interface RegistrationOption {
  id: string;
  title: string;
  dateLabel?: string;
  registrationFee?: string;
  paymentQrUrl?: string;
}

export interface RegistrationSubmitPayload {
  targetId: string;
  targetTitle: string;
  values: RegistrationFormValues;
}

export interface RegistrationConfirmData {
  participantName: string;
  targetTitle: string;
  email: string;
  domain: string;
  paymentAmount?: string;
  hasPaymentScreenshot?: boolean;
  registrationType: 'Event Registration' | 'Workshop Registration';
  source: RegistrationSource;
}

interface RegistrationModalProps {
  open: boolean;
  onClose: () => void;
  kind: 'event' | 'workshop';
  options: RegistrationOption[];
  initialTargetId?: string;
  defaultValues?: Partial<RegistrationFormValues>;
  onSubmitRegistration: (
    payload: RegistrationSubmitPayload
  ) => Promise<{ ok: boolean; source?: RegistrationSource; error?: string }>;
}

const YEAR_OPTIONS: YearOfStudy[] = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  'Other',
];

const DOMAIN_OPTIONS: string[] = [
  'Data Science & Analytics',
  'Machine Learning & AI',
  'Deep Learning & Computer Vision',
  'Natural Language Processing (NLP) & LLMs',
  'Data Engineering & Big Data',
  'Web & Full-Stack Development',
  'Cloud & DevOps',
  'Cybersecurity',
  'UI/UX & Product Design',
  'Other',
];

function isValidPhone(raw: string): boolean {
  const cleaned = raw.trim().replace(/[\s\-()]/g, '');
  // 10-digit Indian mobile (6-9xxxxxxxxx), or with +91 / 91 / 0 prefix
  if (/^[6-9]\d{9}$/.test(cleaned)) return true;
  if (/^(\+91|91|0)[6-9]\d{9}$/.test(cleaned)) return true;
  // General international E.164 format (+country + 7..14 digits)
  return /^\+[1-9]\d{6,14}$/.test(cleaned);
}

export function RegistrationModal({
  open,
  onClose,
  kind,
  options,
  initialTargetId,
  defaultValues,
  onSubmitRegistration,
}: RegistrationModalProps) {
  const typeLabel =
    kind === 'event' ? 'Event Registration' : 'Workshop Registration';
  const fallbackTargetId =
    kind === 'event' ? 'general-event' : 'general-workshop';
  const fallbackTargetTitle =
    kind === 'event'
      ? 'NDSC Community Event'
      : 'NDSC Technical Workshop';

  const [selectedId, setSelectedId] = useState(
    initialTargetId || options[0]?.id || fallbackTargetId
  );
  const [fullName, setFullName] = useState(defaultValues?.fullName ?? '');
  const [phoneNumber, setPhoneNumber] = useState(
    defaultValues?.phoneNumber ?? ''
  );
  const [email, setEmail] = useState(defaultValues?.email ?? '');
  const [institution, setInstitution] = useState(
    defaultValues?.institution ?? ''
  );
  const [yearOfStudy, setYearOfStudy] = useState<YearOfStudy>(
    defaultValues?.yearOfStudy ?? '1st Year'
  );
  const [rollNumber, setRollNumber] = useState(defaultValues?.rollNumber ?? '');
  const [selectedDomain, setSelectedDomain] = useState(
    defaultValues?.domain || DOMAIN_OPTIONS[0]
  );
  const [customDomain, setCustomDomain] = useState('');
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [screenshotPreview, setScreenshotPreview] = useState('');

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] =
    useState<RegistrationConfirmData | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    const justOpened = open && !wasOpenRef.current;
    wasOpenRef.current = open;
    if (!justOpened) return;

    setSelectedId(initialTargetId || options[0]?.id || fallbackTargetId);
    setFullName(defaultValues?.fullName ?? '');
    setPhoneNumber(defaultValues?.phoneNumber ?? '');
    setEmail(defaultValues?.email ?? '');
    setInstitution(defaultValues?.institution ?? '');
    setYearOfStudy(defaultValues?.yearOfStudy ?? '1st Year');
    setRollNumber(defaultValues?.rollNumber ?? '');
    const initialDomain = defaultValues?.domain?.trim() ?? '';
    if (!initialDomain) {
      setSelectedDomain(DOMAIN_OPTIONS[0]);
      setCustomDomain('');
    } else if (DOMAIN_OPTIONS.includes(initialDomain)) {
      setSelectedDomain(initialDomain);
      setCustomDomain('');
    } else {
      setSelectedDomain('Other');
      setCustomDomain(initialDomain);
    }
    setFieldErrors({});
    setScreenshotFile(null);
    setScreenshotPreview('');
    setSubmitError('');
    setConfirmation(null);
  }, [open, initialTargetId, options, fallbackTargetId, defaultValues]);

  const activeOption = options.find((o) => o.id === selectedId);
  const activeTitle = activeOption?.title ?? fallbackTargetTitle;
  const activeFee = activeOption?.registrationFee?.trim() ?? '';
  const activeQrUrl = activeOption?.paymentQrUrl?.trim() ?? '';
  const isPaidRegistration =
    Boolean(activeQrUrl) ||
    (Boolean(activeFee) && !/^(free|0|₹\s*0|rs\.?\s*0)$/i.test(activeFee));

  const handleScreenshotChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.paymentScreenshot;
      return next;
    });
    const res = await readImageFileAsDataUrl(file);
    if (!res.ok) {
      setFieldErrors((prev) => ({ ...prev, paymentScreenshot: res.error }));
      e.target.value = '';
      return;
    }
    setScreenshotFile(file);
    setScreenshotPreview(res.dataUrl);
  };

  const validate = (): boolean => {
    const errors: Record<string, string> = {};

    if (!fullName.trim()) {
      errors.fullName = 'Full Name is required.';
    }
    if (!phoneNumber.trim()) {
      errors.phoneNumber = 'Phone Number is required.';
    } else if (!isValidPhone(phoneNumber)) {
      errors.phoneNumber =
        'Enter a valid 10-digit Indian mobile number (or +country code).';
    }
    if (!email.trim()) {
      errors.email = 'Email ID is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = 'Enter a valid email address.';
    }
    if (!institution.trim()) {
      errors.institution = 'Name of the Institution is required.';
    }
    if (!YEAR_OPTIONS.includes(yearOfStudy)) {
      errors.yearOfStudy = 'Please select your Year of Study.';
    }
    if (!rollNumber.trim()) {
      errors.rollNumber = 'Roll Number is required.';
    }
    if (!selectedDomain) {
      errors.domain = 'Please select your desired domain.';
    } else if (selectedDomain === 'Other' && !customDomain.trim()) {
      errors.domain = 'Please enter your desired domain.';
    }
    if (isPaidRegistration && !screenshotFile) {
      errors.paymentScreenshot =
        'Please upload a screenshot of your fee payment.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    if (!validate()) return;

    const resolvedDomain =
      selectedDomain === 'Other' ? customDomain.trim() : selectedDomain;

    setSubmitting(true);
    const result = await onSubmitRegistration({
      targetId: selectedId,
      targetTitle: activeTitle,
      values: {
        fullName,
        phoneNumber,
        email,
        institution,
        yearOfStudy,
        rollNumber,
        domain: resolvedDomain,
        paymentAmount: activeFee || 'Free',
        paymentScreenshotFile: screenshotFile,
      },
    });
    setSubmitting(false);

    if (!result.ok) {
      setSubmitError(result.error ?? 'Unable to submit registration.');
      return;
    }

    setConfirmation({
      participantName: fullName.trim(),
      targetTitle: activeTitle,
      email: email.trim(),
      domain: resolvedDomain,
      paymentAmount: activeFee || 'Free',
      hasPaymentScreenshot: Boolean(screenshotFile),
      registrationType: typeLabel,
      source: result.source ?? 'live',
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={confirmation ? 'Registered !!' : typeLabel}
    >
      {confirmation ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: 'var(--text-accent)' }}>
            <CheckCircle2 size={22} />
            <h4 style={{ fontSize: '1.15rem', color: 'var(--text-primary)' }}>
              Registration Successful !!
            </h4>
          </div>

          <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, fontSize: '1rem', fontWeight: 500 }}>
            Meet you in the {kind === 'event' ? 'event' : 'workshop'}! Your registration details have been saved.
          </p>

          <div
            style={{
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-default)',
              background: 'var(--surface-panel-inset)',
              padding: '1rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.6rem',
              fontSize: '0.92rem',
            }}
          >
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Participant Name: </span>
              <strong style={{ color: 'var(--text-primary)' }}>
                {confirmation.participantName}
              </strong>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>
                {kind === 'event' ? 'Event Title: ' : 'Workshop Title: '}
              </span>
              <strong style={{ color: 'var(--text-primary)' }}>
                {confirmation.targetTitle}
              </strong>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Email ID: </span>
              <strong style={{ color: 'var(--text-primary)' }}>
                {confirmation.email}
              </strong>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Registration Type: </span>
              <strong style={{ color: 'var(--text-primary)' }}>
                {confirmation.registrationType}
              </strong>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Domain: </span>
              <strong style={{ color: 'var(--text-primary)' }}>
                {confirmation.domain}
              </strong>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Registration Fee: </span>
              <strong style={{ color: 'var(--text-primary)' }}>
                {confirmation.paymentAmount || 'Free'}
              </strong>
            </div>
            {confirmation.hasPaymentScreenshot && (
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Payment Screenshot: </span>
                <strong style={{ color: 'var(--text-accent)' }}>Uploaded</strong>
              </div>
            )}
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Status: </span>
              <strong style={{ color: 'var(--text-accent)' }}>
                Confirmed
              </strong>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button variant="white" onClick={onClose}>
              Done
            </Button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          noValidate
          style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}
        >
          <div
            style={{
              padding: '0.75rem 0.9rem',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-default)',
              background: 'var(--surface-tint-box)',
            }}
          >
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {kind === 'event' ? 'Event' : 'Workshop'}
            </div>
            <div style={{ fontSize: '1.02rem', fontWeight: 600, color: 'var(--text-primary)' }}>
              {activeTitle}
            </div>
          </div>

          {options.length > 1 && (
            <label className="ndsc-field">
              <span className="ndsc-field__label">
                Select {kind === 'event' ? 'Event' : 'Workshop'}
              </span>
              <select
                className="ndsc-select"
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
              >
                {options.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.title}
                    {opt.dateLabel ? ` (${opt.dateLabel})` : ''}
                  </option>
                ))}
              </select>
            </label>
          )}

          {submitError && (
            <div className="ndsc-alert ndsc-alert--error" role="alert">
              {submitError}
            </div>
          )}

          <label className="ndsc-field">
            <span className="ndsc-field__label">Full Name *</span>
            <input
              type="text"
              className="ndsc-input"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter your full name"
              required
            />
            {fieldErrors.fullName && (
              <span style={{ fontSize: '0.8rem', color: 'var(--status-error-text)' }}>
                {fieldErrors.fullName}
              </span>
            )}
          </label>

          <div className="ndsc-grid ndsc-grid--2">
            <label className="ndsc-field">
              <span className="ndsc-field__label">Phone Number *</span>
              <input
                type="tel"
                className="ndsc-input"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="+91 98765 43210"
                required
              />
              {fieldErrors.phoneNumber && (
                <span style={{ fontSize: '0.8rem', color: 'var(--status-error-text)' }}>
                  {fieldErrors.phoneNumber}
                </span>
              )}
            </label>

            <label className="ndsc-field">
              <span className="ndsc-field__label">Email ID *</span>
              <input
                type="email"
                className="ndsc-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@institution.edu"
                required
              />
              {fieldErrors.email && (
                <span style={{ fontSize: '0.8rem', color: 'var(--status-error-text)' }}>
                  {fieldErrors.email}
                </span>
              )}
            </label>
          </div>

          <label className="ndsc-field">
            <span className="ndsc-field__label">Name of the Institution *</span>
            <input
              type="text"
              className="ndsc-input"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              placeholder="Enter your college or institution name"
              required
            />
            {fieldErrors.institution && (
              <span style={{ fontSize: '0.8rem', color: 'var(--status-error-text)' }}>
                {fieldErrors.institution}
              </span>
            )}
          </label>

          <div className="ndsc-grid ndsc-grid--2">
            <label className="ndsc-field">
              <span className="ndsc-field__label">Year of Study *</span>
              <select
                className="ndsc-select"
                value={yearOfStudy}
                onChange={(e) => setYearOfStudy(e.target.value as YearOfStudy)}
                required
              >
                {YEAR_OPTIONS.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
              {fieldErrors.yearOfStudy && (
                <span style={{ fontSize: '0.8rem', color: 'var(--status-error-text)' }}>
                  {fieldErrors.yearOfStudy}
                </span>
              )}
            </label>

            <label className="ndsc-field">
              <span className="ndsc-field__label">Roll Number *</span>
              <input
                type="text"
                className="ndsc-input"
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                placeholder="e.g. 24DS001"
                required
              />
              {fieldErrors.rollNumber && (
                <span style={{ fontSize: '0.8rem', color: 'var(--status-error-text)' }}>
                  {fieldErrors.rollNumber}
                </span>
              )}
            </label>
          </div>

          <div
            style={{
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-default)',
              background: 'var(--surface-panel-inset)',
              padding: '0.85rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.65rem',
            }}
          >
            <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-accent)' }}>
              Domain Preference
            </div>

            <label className="ndsc-field">
              <span className="ndsc-field__label">Desired Domain *</span>
              <select
                className="ndsc-select"
                value={selectedDomain}
                onChange={(e) => setSelectedDomain(e.target.value)}
                required
              >
                {DOMAIN_OPTIONS.map((domainOption) => (
                  <option key={domainOption} value={domainOption}>
                    {domainOption === 'Other' ? 'Other (Specify)' : domainOption}
                  </option>
                ))}
              </select>
            </label>

            {selectedDomain === 'Other' && (
              <label className="ndsc-field">
                <span className="ndsc-field__label">Specify Your Domain *</span>
                <input
                  type="text"
                  className="ndsc-input"
                  value={customDomain}
                  onChange={(e) => setCustomDomain(e.target.value)}
                  placeholder="Enter your preferred domain"
                  required
                />
              </label>
            )}

            {fieldErrors.domain && (
              <span style={{ fontSize: '0.8rem', color: 'var(--status-error-text)' }}>
                {fieldErrors.domain}
              </span>
            )}
          </div>

          <div
            style={{
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-default)',
              background: 'var(--surface-panel-inset)',
              padding: '0.85rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.5rem',
                flexWrap: 'wrap',
              }}
            >
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  color: 'var(--text-accent)',
                }}
              >
                <QrCode size={15} />
                Registration Fee &amp; Payment QR
              </span>
              <span className="ndsc-badge">
                Fee: {activeFee || 'Free'}
              </span>
            </div>

            {activeQrUrl ? (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                <div
                  style={{
                    background: '#ffffff',
                    padding: '0.65rem',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-default)',
                  }}
                >
                  <img
                    src={activeQrUrl}
                    alt={`${activeTitle} Payment QR Code`}
                    style={{
                      width: 190,
                      height: 190,
                      objectFit: 'contain',
                      display: 'block',
                    }}
                  />
                </div>
                <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
                  Scan the QR code to pay {activeFee ? `(${activeFee}) ` : ''}and upload your payment screenshot below.
                </span>
              </div>
            ) : (
              <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                {isPaidRegistration
                  ? `Registration fee is ${activeFee}. No QR image has been uploaded yet by the organizer.`
                  : 'No registration fee or payment QR is set for this program.'}
              </p>
            )}
          </div>

          <div
            style={{
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-default)',
              background: 'var(--surface-panel-inset)',
              padding: '0.85rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.65rem',
            }}
          >
            <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-accent)' }}>
              Payment Screenshot {isPaidRegistration ? '*' : '(Optional)'}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
              <label
                htmlFor="reg-payment-screenshot"
                className="ndsc-btn ndsc-btn--secondary ndsc-btn--sm"
                style={{ cursor: 'pointer' }}
              >
                <Upload size={14} />
                <span>{screenshotFile ? 'Change Screenshot' : 'Upload Payment Screenshot'}</span>
              </label>
              <input
                id="reg-payment-screenshot"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => void handleScreenshotChange(e)}
                style={{ display: 'none' }}
              />
              {screenshotFile && (
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<X size={14} />}
                  onClick={() => {
                    setScreenshotFile(null);
                    setScreenshotPreview('');
                  }}
                >
                  Remove
                </Button>
              )}
            </div>

            {screenshotFile && (
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Selected: {screenshotFile.name}
              </span>
            )}

            {screenshotPreview && (
              <img
                src={screenshotPreview}
                alt="Payment screenshot preview"
                style={{
                  width: '100%',
                  maxWidth: 240,
                  maxHeight: 170,
                  objectFit: 'contain',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-default)',
                  background: '#050b2d',
                }}
              />
            )}

            {fieldErrors.paymentScreenshot && (
              <span style={{ fontSize: '0.8rem', color: 'var(--status-error-text)' }}>
                {fieldErrors.paymentScreenshot}
              </span>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '0.65rem',
              marginTop: '0.25rem',
            }}
          >
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="white" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Registration'}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
