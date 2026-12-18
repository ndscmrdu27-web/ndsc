import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { ArrowLeft, Save, Upload, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Card } from '../../components/Cards/Card';
import { Button } from '../../components/Buttons/Button';

function isValidUrl(val: string): boolean {
  if (!val.trim()) return true;
  try {
    const parsed = new URL(val.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function EditProfilePage() {
  const {
    user,
    isBackendConfigured,
    missingConfigMessage,
    updateProfile,
  } = useAuth();

  const canEditEmail = false;

  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [dateOfBirth, setDateOfBirth] = useState(user?.dateOfBirth ?? '');
  const [location, setLocation] = useState(user?.location ?? '');

  const [institution, setInstitution] = useState(user?.institution ?? '');
  const [department, setDepartment] = useState(user?.department ?? '');
  const [degreeCourse, setDegreeCourse] = useState(user?.degreeCourse ?? '');
  const [academicYear, setAcademicYear] = useState(user?.academicYear ?? '');
  const [graduationYear, setGraduationYear] = useState(user?.graduationYear ?? '');
  const [studentId, setStudentId] = useState(user?.studentId ?? '');
  const [section, setSection] = useState(user?.section ?? '');

  const [bio, setBio] = useState(user?.bio ?? '');
  const [careerInterests, setCareerInterests] = useState(user?.careerInterests ?? '');
  const [areasOfInterest, setAreasOfInterest] = useState(user?.areasOfInterest ?? '');
  const [linkedInUrl, setLinkedInUrl] = useState(user?.linkedInUrl ?? '');
  const [githubUrl, setGithubUrl] = useState(user?.githubUrl ?? '');
  const [portfolioUrl, setPortfolioUrl] = useState(user?.portfolioUrl ?? '');

  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarRemoved, setAvatarRemoved] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState(user?.avatarUrl ?? '');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!user) return;
    setFullName(user.fullName);
    setEmail(user.email);
    setPhone(user.phone);
    setDateOfBirth(user.dateOfBirth ?? '');
    setLocation(user.location ?? '');
    setInstitution(user.institution ?? '');
    setDepartment(user.department);
    setDegreeCourse(user.degreeCourse ?? '');
    setAcademicYear(user.academicYear);
    setGraduationYear(user.graduationYear ?? '');
    setStudentId(user.studentId);
    setSection(user.section);
    setBio(user.bio);
    setCareerInterests(user.careerInterests ?? '');
    setAreasOfInterest(user.areasOfInterest ?? '');
    setLinkedInUrl(user.linkedInUrl);
    setGithubUrl(user.githubUrl ?? '');
    setPortfolioUrl(user.portfolioUrl ?? '');
    setAvatarPreview(user.avatarUrl);
    setAvatarRemoved(false);
  }, [user]);

  const handlePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    setError('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (PNG, JPG, or WebP).');
      return;
    }
    if (file.size > 1.5 * 1024 * 1024) {
      setError('Profile photo must be 1.5 MB or smaller.');
      return;
    }

    setAvatarFile(file);
    setAvatarRemoved(false);
    setAvatarPreview(URL.createObjectURL(file));
  };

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
    if (phone.trim() && !/^[0-9+\-\s()]{7,20}$/.test(phone.trim())) {
      setError('Please enter a valid phone number.');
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
    if (!studentId.trim()) {
      setError('Roll Number is required to link your profile with Our Team.');
      return;
    }
    if (!isValidUrl(linkedInUrl)) {
      setError('LinkedIn URL must start with http:// or https://.');
      return;
    }
    if (!isValidUrl(githubUrl)) {
      setError('GitHub URL must start with http:// or https://.');
      return;
    }
    if (!isValidUrl(portfolioUrl)) {
      setError('Portfolio URL must start with http:// or https://.');
      return;
    }

    setSaving(true);
    const result = await updateProfile({
      fullName,
      email: canEditEmail ? email : user?.email,
      phone,
      dateOfBirth,
      location,
      institution,
      studentId: studentId.trim().toUpperCase(),
      department,
      degreeCourse,
      academicYear,
      graduationYear,
      section,
      linkedInUrl,
      githubUrl,
      portfolioUrl,
      careerInterests,
      areasOfInterest,
      bio,
      avatarFile,
      avatarRemoved,
    });
    setSaving(false);

    if (!result.ok) {
      setError(result.error ?? 'Unable to save profile changes.');
      return;
    }

    setAvatarFile(null);
    setSuccess(result.message ?? 'Profile updated successfully.');
  };

  if (!user) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
        }}
      >
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Edit Profile</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Update your personal, academic, and professional details. Account
            role and verification status are read-only.
          </p>
        </div>

        <Button
          to="/member/profile"
          variant="secondary"
          size="sm"
          icon={<ArrowLeft size={15} />}
        >
          Back to My Profile
        </Button>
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

      {success && (
        <div className="ndsc-alert ndsc-alert--success" role="status">
          {success}
        </div>
      )}

      <Card interactive={false}>
        <form
          onSubmit={handleSubmit}
          noValidate
          style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }}
        >
          {/* Profile Photo Picker */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: '1.15rem',
              paddingBottom: '1rem',
              borderBottom: '1px solid var(--border-subtle)',
            }}
          >
            <div
              style={{
                width: 80,
                height: 80,
                borderRadius: '50%',
                overflow: 'hidden',
                background: 'var(--surface-badge-strong)',
                border: '1px solid var(--border-default)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {avatarPreview ? (
                <img
                  src={avatarPreview}
                  alt="Profile preview"
                  style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top center' }}
                />
              ) : (
                <User size={28} color="var(--text-accent)" />
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <label
                  htmlFor="avatar-upload"
                  className="ndsc-btn ndsc-btn--secondary ndsc-btn--sm"
                  style={{ cursor: 'pointer' }}
                >
                  <Upload size={14} />
                  <span>Change Profile Photo</span>
                </label>
                {avatarPreview && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setAvatarFile(null);
                      setAvatarPreview('');
                      setAvatarRemoved(true);
                    }}
                  >
                    Remove Photo
                  </Button>
                )}
              </div>
              <input
                id="avatar-upload"
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                style={{ display: 'none' }}
              />
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                PNG, JPG, or WebP up to 1.5 MB.
              </span>
            </div>
          </div>

          {/* Read-only permissions / status */}
          <div className="ndsc-grid ndsc-grid--2">
            <label className="ndsc-field">
              <span className="ndsc-field__label">Account Role (Read-Only)</span>
              <input
                type="text"
                className="ndsc-input"
                value={user.role}
                readOnly
                disabled
              />
            </label>

            <label className="ndsc-field">
              <span className="ndsc-field__label">Membership Status (Read-Only)</span>
              <input
                type="text"
                className="ndsc-input"
                value={user.membershipStatus || 'Active Member'}
                readOnly
                disabled
              />
            </label>
          </div>

          {/* Personal Information */}
          <h2 className="ndsc-card__title">Personal Information</h2>
          <div className="ndsc-grid ndsc-grid--2">
            <label className="ndsc-field">
              <span className="ndsc-field__label">Full Name *</span>
              <input
                type="text"
                className="ndsc-input"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </label>

            <label className="ndsc-field">
              <span className="ndsc-field__label">
                Email Address {canEditEmail ? '*' : '(Read-Only)'}
              </span>
              <input
                type="email"
                className="ndsc-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                readOnly={!canEditEmail}
                disabled={!canEditEmail}
                required
              />
            </label>

            <label className="ndsc-field">
              <span className="ndsc-field__label">Phone Number</span>
              <input
                type="tel"
                className="ndsc-input"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
              />
            </label>

            <label className="ndsc-field">
              <span className="ndsc-field__label">Date of Birth (Optional)</span>
              <input
                type="date"
                className="ndsc-input"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
              />
            </label>

            <label className="ndsc-field">
              <span className="ndsc-field__label">Location (Optional)</span>
              <input
                type="text"
                className="ndsc-input"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="City, Country"
              />
            </label>
          </div>

          {/* Academic Information */}
          <h2 className="ndsc-card__title">Academic Information</h2>
          <div className="ndsc-grid ndsc-grid--2">
            <label className="ndsc-field">
              <span className="ndsc-field__label">Institution / College *</span>
              <input
                type="text"
                className="ndsc-input"
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                required
              />
            </label>

            <label className="ndsc-field">
              <span className="ndsc-field__label">Department *</span>
              <input
                type="text"
                className="ndsc-input"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                required
              />
            </label>

            <label className="ndsc-field">
              <span className="ndsc-field__label">Degree / Course</span>
              <input
                type="text"
                className="ndsc-input"
                value={degreeCourse}
                onChange={(e) => setDegreeCourse(e.target.value)}
                placeholder="e.g. B.Tech CSE (Data Science)"
              />
            </label>

            <label className="ndsc-field">
              <span className="ndsc-field__label">Current Year of Study</span>
              <select
                className="ndsc-select"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
              >
                <option value="">Select year</option>
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year">3rd Year</option>
                <option value="4th Year">4th Year</option>
                <option value="Other">Other</option>
              </select>
            </label>

            <label className="ndsc-field">
              <span className="ndsc-field__label">Graduation Year</span>
              <input
                type="text"
                className="ndsc-input"
                value={graduationYear}
                onChange={(e) => setGraduationYear(e.target.value)}
                placeholder="e.g. 2027"
              />
            </label>

            <label className="ndsc-field">
              <span className="ndsc-field__label">Roll Number *</span>
              <input
                type="text"
                className="ndsc-input"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                placeholder="e.g. 25EU08R0132"
                required
              />
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Important: connects your profile, achievements, projects &amp; skills to your Our Team card.
              </span>
            </label>

            <label className="ndsc-field">
              <span className="ndsc-field__label">Section</span>
              <input
                type="text"
                className="ndsc-input"
                value={section}
                onChange={(e) => setSection(e.target.value)}
                placeholder="e.g. Section A"
              />
            </label>
          </div>

          {/* Professional Information */}
          <h2 className="ndsc-card__title">Professional Information</h2>
          <label className="ndsc-field">
            <span className="ndsc-field__label">About Me / Short Bio</span>
            <textarea
              rows={3}
              className="ndsc-textarea"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Briefly describe your background and technical interests"
            />
          </label>

          <div className="ndsc-grid ndsc-grid--2">
            <label className="ndsc-field">
              <span className="ndsc-field__label">Career Interests</span>
              <input
                type="text"
                className="ndsc-input"
                value={careerInterests}
                onChange={(e) => setCareerInterests(e.target.value)}
                placeholder="e.g. ML Engineer, Data Scientist"
              />
            </label>

            <label className="ndsc-field">
              <span className="ndsc-field__label">Areas of Interest</span>
              <input
                type="text"
                className="ndsc-input"
                value={areasOfInterest}
                onChange={(e) => setAreasOfInterest(e.target.value)}
                placeholder="e.g. NLP, Computer Vision, MLOps"
              />
            </label>

            <label className="ndsc-field">
              <span className="ndsc-field__label">LinkedIn Profile</span>
              <input
                type="url"
                className="ndsc-input"
                value={linkedInUrl}
                onChange={(e) => setLinkedInUrl(e.target.value)}
                placeholder="https://www.linkedin.com/in/..."
              />
            </label>

            <label className="ndsc-field">
              <span className="ndsc-field__label">GitHub Profile</span>
              <input
                type="url"
                className="ndsc-input"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/..."
              />
            </label>

            <label className="ndsc-field">
              <span className="ndsc-field__label">Portfolio Website</span>
              <input
                type="url"
                className="ndsc-input"
                value={portfolioUrl}
                onChange={(e) => setPortfolioUrl(e.target.value)}
                placeholder="https://..."
              />
            </label>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <Button
              type="submit"
              variant="primary"
              icon={<Save size={15} />}
              disabled={saving}
            >
              {saving ? 'Saving Changes...' : 'Save Profile'}
            </Button>
            <Button to="/member/profile" variant="secondary">
              Cancel
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
