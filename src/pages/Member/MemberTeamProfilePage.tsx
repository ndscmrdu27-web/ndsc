import { useCallback, useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import {
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Pencil,
  Save,
  Send,
  ShieldAlert,
  Upload,
  User,
  UserCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { subscribeSyncTopics } from '../../lib/syncBus';
import { communityCoreMembers } from '../../services/communityService';
import {
  OFFICIAL_ROLE_GROUP_MAP,
  OFFICIAL_TEAM_GROUPS,
  teamService,
} from '../../services/teamService';
import type {
  CommunityMemberProfile,
  TeamChangeRequest,
  TeamGroupName,
} from '../../types/community';
import { Button } from '../../components/Buttons/Button';
import { Card } from '../../components/Cards/Card';
import { ProfileCard } from '../../components/Cards/ProfileCard';
import { ErrorState, LoadingState } from '../../components/Shared/StatusStates';

function isValidUrl(val: string): boolean {
  if (!val.trim()) return true;
  try {
    const parsed = new URL(val.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function MemberTeamProfilePage() {
  const { user, updateProfile } = useAuth();

  const [teamRecord, setTeamRecord] = useState<CommunityMemberProfile | null>(null);
  const [requests, setRequests] = useState<TeamChangeRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [editing, setEditing] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');

  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [rollNumber, setRollNumber] = useState(user?.studentId ?? '');
  const [phoneNumber, setPhoneNumber] = useState(user?.phone ?? '');
  const [department, setDepartment] = useState(user?.department ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [careerInterests, setCareerInterests] = useState(user?.careerInterests ?? '');
  const [areasOfInterest, setAreasOfInterest] = useState(user?.areasOfInterest ?? '');
  const [linkedInUrl, setLinkedInUrl] = useState(user?.linkedInUrl ?? '');
  const [githubUrl, setGithubUrl] = useState(user?.githubUrl ?? '');
  const [portfolioUrl, setPortfolioUrl] = useState(user?.portfolioUrl ?? '');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarRemoved, setAvatarRemoved] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState(user?.avatarUrl ?? '');

  // Role change request state
  const officialRoleNames = communityCoreMembers.map((m) => m.position);
  const [requestedPosition, setRequestedPosition] = useState(
    officialRoleNames[0] ?? 'Technical Lead'
  );
  const [requestedGroup, setRequestedGroup] = useState<TeamGroupName>(
    OFFICIAL_ROLE_GROUP_MAP[officialRoleNames[0] ?? 'Technical Lead'] ?? 'Operations & Tech'
  );
  const [requestNote, setRequestNote] = useState('');
  const [submittingRequest, setSubmittingRequest] = useState(false);
  const [requestError, setRequestError] = useState('');
  const [requestSuccess, setRequestSuccess] = useState('');

  const syncFormFromUserAndTeam = useCallback(
    (team: CommunityMemberProfile | null) => {
      if (!user) return;
      setFullName(team?.fullName || user.fullName || '');
      setRollNumber(team?.rollNumber || user.studentId || '');
      setPhoneNumber(team?.phoneNumber || user.phone || '');
      setDepartment(team?.department || user.department || '');
      setBio(team?.bio || user.bio || '');
      setCareerInterests(user.careerInterests || '');
      setAreasOfInterest(user.areasOfInterest || '');
      setLinkedInUrl(team?.linkedInUrl || user.linkedInUrl || '');
      setGithubUrl(team?.githubUrl || user.githubUrl || '');
      setPortfolioUrl(team?.portfolioUrl || user.portfolioUrl || '');
      setAvatarPreview(team?.photoUrl || user.avatarUrl || '');
      setAvatarFile(null);
      setAvatarRemoved(false);
    },
    [user]
  );

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setLoadError('');
    const [teamRes, reqRes] = await Promise.all([
      teamService.getMemberTeamRecord(user.id),
      teamService.listMemberRequests(user.id),
    ]);

    if (!teamRes.ok) {
      setLoadError(teamRes.error ?? 'Failed to load linked team profile.');
    } else {
      setTeamRecord(teamRes.item);
      if (!editing) {
        syncFormFromUserAndTeam(teamRes.item);
      }
    }

    if (reqRes.ok) {
      setRequests(reqRes.items);
    }
    setLoading(false);
  }, [user, editing, syncFormFromUserAndTeam]);

  useEffect(() => {
    void loadData();
    return subscribeSyncTopics(
      ['team', 'requests', 'all'],
      () => {
        void loadData();
      },
      ['team_members', 'team_change_requests']
    );
  }, [loadData]);

  if (!user) return null;

  const handlePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setSaveError('Profile photo must be smaller than 2 MB.');
      return;
    }
    setSaveError('');
    setAvatarFile(file);
    setAvatarRemoved(false);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCancelEdit = () => {
    setEditing(false);
    setSaveError('');
    setSaveSuccess('');
    syncFormFromUserAndTeam(teamRecord);
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSaveError('');
    setSaveSuccess('');

    if (!fullName.trim()) {
      setSaveError('Display name is required.');
      return;
    }
    if (!isValidUrl(linkedInUrl)) {
      setSaveError('LinkedIn URL must start with http:// or https://.');
      return;
    }
    if (!isValidUrl(githubUrl)) {
      setSaveError('GitHub URL must start with http:// or https://.');
      return;
    }
    if (!isValidUrl(portfolioUrl)) {
      setSaveError('Portfolio URL must start with http:// or https://.');
      return;
    }

    setSaving(true);
    const result = await updateProfile({
      fullName: fullName.trim(),
      email: user.email,
      phone: phoneNumber.trim() || user.phone,
      dateOfBirth: user.dateOfBirth,
      location: user.location,
      institution: user.institution,
      studentId: rollNumber.trim() || user.studentId,
      department: department.trim() || user.department,
      degreeCourse: user.degreeCourse,
      academicYear: user.academicYear,
      graduationYear: user.graduationYear,
      section: user.section,
      linkedInUrl: linkedInUrl.trim(),
      githubUrl: githubUrl.trim(),
      portfolioUrl: portfolioUrl.trim(),
      careerInterests: careerInterests.trim(),
      areasOfInterest: areasOfInterest.trim(),
      bio: bio.trim(),
      avatarFile,
      avatarRemoved,
    });
    setSaving(false);

    if (!result.ok) {
      setSaveError(result.error ?? 'Unable to save public team profile.');
      return;
    }

    setEditing(false);
    setSaveSuccess(
      teamRecord
        ? 'Member profile saved and automatically synchronized with your public OUR TEAM card.'
        : 'Member profile saved. Once an admin links your account to an official NDSC role, these details will appear on OUR TEAM automatically.'
    );
    await loadData();
  };

  const handleRequestSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setRequestError('');
    setRequestSuccess('');

    if (!requestedPosition.trim()) {
      setRequestError('Please choose a requested designation.');
      return;
    }

    setSubmittingRequest(true);
    const res = await teamService.submitChangeRequest({
      requestType: 'role_change',
      memberId: user.id,
      teamRecordId: teamRecord?.id,
      submittedByName: user.fullName || fullName,
      submittedByEmail: user.email,
      currentInfo: {
        position: teamRecord?.position ?? user.communityRole ?? 'Unassigned',
        teamGroup: teamRecord?.teamGroup ?? 'Unassigned',
        fullName: teamRecord?.fullName ?? user.fullName,
      },
      requestedInfo: {
        position: requestedPosition.trim(),
        teamGroup: requestedGroup,
        reason: requestNote.trim(),
      },
    });
    setSubmittingRequest(false);

    if (!res.ok) {
      setRequestError(res.error ?? 'Failed to submit role change request.');
      return;
    }

    setRequestNote('');
    setRequestSuccess(
      res.message ?? 'Role change request submitted for administrator review.'
    );
    await loadData();
  };

  const previewPosition = teamRecord?.position ?? 'Official Role Pending Admin Assignment';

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
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>My Team Profile</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem', maxWidth: 680 }}>
            Manage your public-facing NDSC identity. Permitted changes automatically
            synchronize with your linked OUR TEAM card.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <Button
            type="button"
            variant="secondary"
            icon={showPreview ? <EyeOff size={15} /> : <Eye size={15} />}
            onClick={() => setShowPreview((prev) => !prev)}
          >
            {showPreview ? 'Hide Public Preview' : 'Preview Public Profile'}
          </Button>
          {!editing && (
            <Button
              type="button"
              variant="primary"
              icon={<Pencil size={15} />}
              onClick={() => {
                setSaveError('');
                setSaveSuccess('');
                setEditing(true);
              }}
            >
              Edit Profile
            </Button>
          )}
        </div>
      </div>

      {loadError && <ErrorState description={loadError} />}

      {loading ? (
        <LoadingState label="Loading linked team profile..." />
      ) : (
        <>
          {/* Linked Official Role Status */}
          <Card interactive={false}>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.85rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <UserCheck size={20} style={{ color: 'var(--text-strong-accent)' }} />
                <div>
                  <h2 className="ndsc-card__title" style={{ marginBottom: '0.15rem' }}>
                    {teamRecord
                      ? `Official Designation: ${teamRecord.position}`
                      : 'No Official Team Role Linked Yet'}
                  </h2>
                  <p className="ndsc-card__body" style={{ fontSize: '0.88rem' }}>
                    {teamRecord
                      ? `Team Group: ${teamRecord.teamGroup} • Status: ${teamRecord.status} • Linked Member ID: ${user.id}`
                      : `Your account ID (${user.id}) is not linked to an official team slot yet. An administrator can link your account or approve a role request below.`}
                  </p>
                </div>
              </div>
              <span
                className={`ndsc-badge ${
                  teamRecord?.status === 'published' ? '' : 'ndsc-badge--neutral'
                }`}
              >
                {teamRecord
                  ? teamRecord.status === 'published'
                    ? 'Synced to Public OUR TEAM'
                    : `Status: ${teamRecord.status}`
                  : 'Member Account Only'}
              </span>
            </div>
            <div
              style={{
                marginTop: '0.75rem',
                paddingTop: '0.75rem',
                borderTop: '1px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                color: 'var(--text-muted)',
                fontSize: '0.82rem',
              }}
            >
              <ShieldAlert size={14} />
              <span>
                Official designations, team group assignments, and publication status
                require administrator approval and cannot be modified directly.
              </span>
            </div>
          </Card>

          {saveError && (
            <div className="ndsc-alert ndsc-alert--error">{saveError}</div>
          )}
          {saveSuccess && (
            <div className="ndsc-alert ndsc-alert--success">
              <CheckCircle2 size={16} />
              <span>{saveSuccess}</span>
            </div>
          )}

          {/* Optional Live Preview Card */}
          {showPreview && (
            <Card interactive={false}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '1rem',
                }}
              >
                <h2 className="ndsc-card__title">Public OUR TEAM Card Preview</h2>
                <span className="ndsc-badge ndsc-badge--neutral">Live Preview</span>
              </div>
              <div style={{ maxWidth: 320, margin: '0 auto', width: '100%' }}>
                <ProfileCard
                  roleBadge={teamRecord?.teamGroup || 'NDSC Team'}
                  fullName={fullName.trim() || user.fullName || 'Member Name'}
                  position={previewPosition}
                  department={department.trim()}
                  phoneNumber={phoneNumber.trim()}
                  rollNumber={rollNumber.trim()}
                  bio={bio.trim()}
                  photoUrl={avatarPreview}
                  showRollNumberSlot
                />
              </div>
            </Card>
          )}

          {/* Profile Editor or Read-Only View */}
          <Card interactive={false}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '1rem',
              }}
            >
              <h2 className="ndsc-card__title">
                {editing ? 'Edit Public Profile Details' : 'Permitted Profile Details'}
              </h2>
              {teamRecord && (
                <span className="ndsc-badge">Auto-syncs on Save</span>
              )}
            </div>

            {editing ? (
              <form
                onSubmit={handleSaveProfile}
                style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                  <div
                    style={{
                      width: 72,
                      height: 72,
                      borderRadius: '50%',
                      overflow: 'hidden',
                      background: 'var(--gradient-profile-media)',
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
                        alt={fullName}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <User size={26} />
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                    <label
                      className="ndsc-btn ndsc-btn--secondary ndsc-btn--sm"
                      style={{ cursor: 'pointer' }}
                    >
                      <Upload size={14} /> Upload Photo
                      <input
                        type="file"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={handlePhotoChange}
                      />
                    </label>
                    {avatarPreview && (
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        icon={<X size={14} />}
                        onClick={() => {
                          setAvatarFile(null);
                          setAvatarPreview('');
                          setAvatarRemoved(true);
                        }}
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                </div>

                <div className="ndsc-grid ndsc-grid--2">
                  <label className="ndsc-field">
                    <span className="ndsc-field__label">Display Name *</span>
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
                      Department / Area of Responsibility
                    </span>
                    <input
                      type="text"
                      className="ndsc-input"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      placeholder="e.g. Data Science & ML Systems"
                    />
                  </label>

                  <label className="ndsc-field">
                    <span className="ndsc-field__label">Phone Number</span>
                    <input
                      type="tel"
                      className="ndsc-input"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="e.g. +91 9876543210"
                    />
                  </label>
                </div>

                <label className="ndsc-field">
                  <span className="ndsc-field__label">
                    Short Biography / About Me
                  </span>
                  <textarea
                    className="ndsc-input"
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Concise bio shown on your team profile card"
                  />
                </label>

                <div className="ndsc-grid ndsc-grid--2">
                  <label className="ndsc-field">
                    <span className="ndsc-field__label">
                      Skills &amp; Technical Interests
                    </span>
                    <input
                      type="text"
                      className="ndsc-input"
                      value={areasOfInterest}
                      onChange={(e) => setAreasOfInterest(e.target.value)}
                      placeholder="Python, NLP, Data Visualization"
                    />
                  </label>

                  <label className="ndsc-field">
                    <span className="ndsc-field__label">Career Interests</span>
                    <input
                      type="text"
                      className="ndsc-input"
                      value={careerInterests}
                      onChange={(e) => setCareerInterests(e.target.value)}
                      placeholder="Machine Learning Engineer, Data Analyst"
                    />
                  </label>
                </div>

                <div className="ndsc-grid ndsc-grid--3">
                  <label className="ndsc-field">
                    <span className="ndsc-field__label">LinkedIn Profile URL</span>
                    <input
                      type="url"
                      className="ndsc-input"
                      value={linkedInUrl}
                      onChange={(e) => setLinkedInUrl(e.target.value)}
                      placeholder="https://linkedin.com/in/..."
                    />
                  </label>

                  <label className="ndsc-field">
                    <span className="ndsc-field__label">GitHub Profile URL</span>
                    <input
                      type="url"
                      className="ndsc-input"
                      value={githubUrl}
                      onChange={(e) => setGithubUrl(e.target.value)}
                      placeholder="https://github.com/..."
                    />
                  </label>

                  <label className="ndsc-field">
                    <span className="ndsc-field__label">Portfolio / Website URL</span>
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
                    disabled={saving}
                    icon={<Save size={15} />}
                  >
                    {saving ? 'Saving...' : 'Save Changes'}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={handleCancelEdit}
                    disabled={saving}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div
                    style={{
                      width: 64,
                      height: 64,
                      borderRadius: '50%',
                      overflow: 'hidden',
                      background: 'var(--gradient-profile-media)',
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
                        alt={fullName}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <User size={24} />
                    )}
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>
                      {fullName || 'Not provided'}
                    </h3>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                      {department || 'Department / area not specified'}
                    </p>
                  </div>
                </div>

                {bio && (
                  <p className="ndsc-card__body" style={{ lineHeight: 1.55 }}>
                    {bio}
                  </p>
                )}

                <div className="ndsc-grid ndsc-grid--2">
                  <div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      Skills &amp; Technical Interests
                    </div>
                    <div style={{ fontWeight: 500, fontSize: '0.92rem' }}>
                      {areasOfInterest || 'Not specified'}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      Social Links
                    </div>
                    <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                      {[
                        linkedInUrl ? 'LinkedIn' : null,
                        githubUrl ? 'GitHub' : null,
                        portfolioUrl ? 'Portfolio' : null,
                      ]
                        .filter(Boolean)
                        .join(' • ') || 'No social links added'}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </Card>

          {/* Role / Designation Change Request */}
          <Card interactive={false}>
            <h2 className="ndsc-card__title">
              Request Official Designation or Team Group Change
            </h2>
            <p
              className="ndsc-card__body"
              style={{ marginBottom: '1rem', fontSize: '0.9rem' }}
            >
              Submit a formal request to NDSC Administrators to assign or update your
              official role or team group. Requests require admin approval before
              updating the public OUR TEAM page.
            </p>

            {requestError && (
              <div className="ndsc-alert ndsc-alert--error" style={{ marginBottom: '0.85rem' }}>
                {requestError}
              </div>
            )}
            {requestSuccess && (
              <div className="ndsc-alert ndsc-alert--success" style={{ marginBottom: '0.85rem' }}>
                <CheckCircle2 size={16} />
                <span>{requestSuccess}</span>
              </div>
            )}

            <form
              onSubmit={handleRequestSubmit}
              style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
            >
              <div className="ndsc-grid ndsc-grid--2">
                <label className="ndsc-field">
                  <span className="ndsc-field__label">Requested Official Role *</span>
                  <select
                    className="ndsc-select"
                    value={requestedPosition}
                    onChange={(e) => {
                      const nextRole = e.target.value;
                      setRequestedPosition(nextRole);
                      const mappedGroup = OFFICIAL_ROLE_GROUP_MAP[nextRole];
                      if (mappedGroup) {
                        setRequestedGroup(mappedGroup);
                      }
                    }}
                  >
                    {officialRoleNames.map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="ndsc-field">
                  <span className="ndsc-field__label">Requested Team Group *</span>
                  <select
                    className="ndsc-select"
                    value={requestedGroup}
                    onChange={(e) =>
                      setRequestedGroup(e.target.value as TeamGroupName)
                    }
                  >
                    {OFFICIAL_TEAM_GROUPS.map((grp) => (
                      <option key={grp} value={grp}>
                        {grp}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="ndsc-field">
                <span className="ndsc-field__label">
                  Reason / Contribution Summary (Optional)
                </span>
                <textarea
                  className="ndsc-input"
                  rows={2}
                  value={requestNote}
                  onChange={(e) => setRequestNote(e.target.value)}
                  placeholder="Briefly describe the role assignment or update being requested"
                />
              </label>

              <div>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={submittingRequest}
                  icon={<Send size={14} />}
                >
                  {submittingRequest ? 'Submitting...' : 'Submit Change Request'}
                </Button>
              </div>
            </form>

            {requests.length > 0 && (
              <div
                style={{
                  marginTop: '1.25rem',
                  paddingTop: '1.1rem',
                  borderTop: '1px solid var(--border-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.65rem',
                }}
              >
                <h3 style={{ fontSize: '0.98rem', fontWeight: 600 }}>
                  Your Submitted Requests ({requests.length})
                </h3>
                {requests.map((req) => (
                  <div
                    key={req.id}
                    style={{
                      padding: '0.75rem 0.9rem',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-subtle)',
                      background: 'var(--surface-badge-bg)',
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: '0.6rem',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                        {req.requestedInfo.position || 'Profile Update'}{' '}
                        {req.requestedInfo.teamGroup
                          ? `(${req.requestedInfo.teamGroup})`
                          : ''}
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                        From: {req.currentInfo.position || 'Member'} &bull;{' '}
                        {new Date(req.createdAt).toLocaleDateString()}
                      </div>
                      {req.adminRemarks && (
                        <div style={{ fontSize: '0.82rem', color: 'var(--text-strong-accent)', marginTop: '0.25rem' }}>
                          Admin Remarks: {req.adminRemarks}
                        </div>
                      )}
                    </div>
                    <span
                      className={`ndsc-badge ${
                        req.status === 'approved'
                          ? ''
                          : 'ndsc-badge--neutral'
                      }`}
                    >
                      <Clock size={12} />
                      {req.status.toUpperCase()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
